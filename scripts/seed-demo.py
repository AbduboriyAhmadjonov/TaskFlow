#!/usr/bin/env python3
"""
Rebuild the public demo account.

The demo credentials are in the README, so anyone can log in and change or
delete things. Re-running this restores a known state - it wipes only the demo
account's own boards, never anyone else's.

    python3 scripts/seed-demo.py
    TASKFLOW_API=http://localhost:8000 python3 scripts/seed-demo.py

Doubles as a smoke test: it exercises register, login, board and task creation
against a running deployment and fails loudly if any of them break.
"""
import json
import os
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone

API = os.environ.get("TASKFLOW_API", "https://api.taskflow.abduboriy.me").rstrip("/")
EMAIL = os.environ.get("TASKFLOW_DEMO_EMAIL", "demo@taskflow.app")
PASSWORD = os.environ.get("TASKFLOW_DEMO_PASSWORD", "demo1234")

# The API is rate limited to 30 requests/minute, so pace the writes.
PAUSE = float(os.environ.get("TASKFLOW_SEED_PAUSE", "2.2"))


def call(method, path, body=None, token=None):
    data = json.dumps(body).encode() if body is not None else None
    request = urllib.request.Request(API + path, data=data, method=method)
    request.add_header("Content-Type", "application/json")
    if token:
        request.add_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            raw = response.read().decode()
            return json.loads(raw) if raw else None
    except urllib.error.HTTPError as error:
        detail = error.read().decode()
        # Re-running against an existing demo account is expected.
        if error.code == 400 and "exist" in detail.lower():
            return None
        print(f"  ! {method} {path} -> {error.code} {detail[:160]}", file=sys.stderr)
        raise
    finally:
        time.sleep(PAUSE)


def day(offset):
    return (datetime.now(timezone.utc) + timedelta(days=offset)).isoformat()


# (title, description, priority, status, days_from_today or None)
BOARDS = [
    ("Product", [
        ("Ship the pricing page copy", "Final review with marketing before it goes live", "highest", "todo", -3),
        ("Design the onboarding flow", "Wireframes for the first-run experience", "high", "todo", 0),
        ("Audit dependency advisories", None, "medium", "todo", 2),
        ("Write the release notes", None, "low", "todo", 12),
        ("Migrate the tasks index", "Compound index on boardId + status", "highest", "in_progress", 1),
        ("Refresh token rotation", "Queue concurrent requests behind a single refresh", "high", "in_progress", None),
        ("Containerise the stack", "Multi-stage builds and health-gated startup", "medium", "done", -8),
        ("Set up CI on pull requests", None, "low", "done", None),
    ]),
    ("Infrastructure", [
        ("Rotate the JWT signing secrets", "Move off the values generated at first deploy", "highest", "todo", -1),
        ("Add nightly database backups", "mongodump to disk with 7-day retention", "high", "todo", 1),
        ("Per-route rate limits", "30/min globally is too blunt for task updates", "medium", "in_progress", 5),
        ("Terminate TLS with Let's Encrypt", "Separate certificate per subdomain", "medium", "done", -2),
    ]),
    ("Personal", [
        ("Update the resume", None, "high", "todo", 3),
        ("Read the MCP stateless spec", "SEP-2575 and SEP-2567", "medium", "todo", 6),
        ("Write up the deploy as a case study", None, "low", "todo", None),
    ]),
]


def main():
    print(f"seeding {API} as {EMAIL}")

    call("POST", "/auth/register", {"email": EMAIL, "password": PASSWORD})
    login = call("POST", "/auth/login", {"email": EMAIL, "password": PASSWORD})
    if not login:
        print("could not log in - wrong password for an existing account?", file=sys.stderr)
        return 1
    token = login["access_token"]

    existing = call("GET", "/boards", token=token) or []
    if existing:
        print(f"removing {len(existing)} existing demo board(s)")
        for board in existing:
            call("DELETE", f"/boards/{board['_id']}", token=token)

    for title, tasks in BOARDS:
        print(f"board: {title}")
        board = call("POST", "/boards", {"title": title}, token=token)
        for task_title, description, priority, status, due in tasks:
            payload = {"title": task_title, "priority": priority, "status": status}
            if description:
                payload["description"] = description
            if due is not None:
                payload["dueDate"] = day(due)
            call("POST", f"/boards/{board['_id']}/tasks", payload, token=token)
            print(f"  + {task_title}")

    print()
    for board in call("GET", "/boards", token=token):
        page = call("GET", f"/boards/{board['_id']}/tasks", token=token)
        print(f"{board['title']}: {page['total']} tasks")

    return 0


if __name__ == "__main__":
    sys.exit(main())

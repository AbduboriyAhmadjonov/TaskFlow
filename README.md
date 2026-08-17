# TaskFlow

A full-stack Kanban task manager built with React and NestJS. Multiple boards
per account, drag-and-drop across columns, JWT auth with silent token refresh,
and a containerised stack that comes up with one command.

**Live: [taskflow.abduboriy.me](https://taskflow.abduboriy.me)** ·
**API docs: [api.taskflow.abduboriy.me/api](https://api.taskflow.abduboriy.me/api)**

Try it without signing up — `demo@taskflow.app` / `demo1234`. The demo account
has three boards with a mix of overdue, due-today and completed work, so the
date colouring and filtering have something to act on.

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-61DAFB?logo=react&logoColor=black)
![NestJS](https://img.shields.io/badge/NestJS-E0234E?logo=nestjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?logo=mongodb&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)

![TaskFlow board](docs/screenshot.png)

<details>
<summary>Dark mode</summary>

![TaskFlow board in dark mode](docs/screenshot-dark.png)

</details>

## Features

- **Multiple boards** — create, switch between and delete boards; deleting one
  removes its tasks with it
- **Drag-and-drop** — move tasks between TODO, In Progress and Done; the board
  updates immediately and rolls back if the request fails
- **Task management** — titles, descriptions, four priority levels, due dates
- **Due dates that read at a glance** — overdue, due today and due soon are
  colour-coded rather than printed as inert text; finished work stops nagging
- **Search and filter** across titles, descriptions and priority
- **JWT auth with refresh** — short-lived access tokens; expired requests are
  retried transparently after a single refresh, with concurrent requests queued
  behind it rather than each firing their own
- **Per-account isolation** — every board and task operation verifies ownership
  server-side, covered by an end-to-end test suite
- **Dark mode** and responsive layout

## Tech Stack

| Layer     | Technology                          |
|-----------|-------------------------------------|
| Frontend  | React 19, TypeScript, Tailwind CSS  |
| Backend   | NestJS 11, TypeScript, Mongoose     |
| Database  | MongoDB                             |
| Auth      | JWT + Passport                      |
| API docs  | OpenAPI via `@nestjs/swagger`       |
| Testing   | Jest, Supertest, mongodb-memory-server |
| Build     | Vite, Docker                        |
| CI/CD     | GitHub Actions                      |

## Getting Started

### Docker (recommended)

```bash
git clone https://github.com/AbduboriyAhmadjonov/TaskFlow.git
cd TaskFlow
docker compose up --build
```

MongoDB, the API and the frontend come up in order, each waiting on the
previous one's health check. Open **http://localhost:3000**.

The compose file ships dev-only JWT secrets so it runs out of the box. Override
them with a `.env` file next to `docker-compose.yml` for anything beyond local
use.

### Running locally

**Prerequisites:** Node.js 20+, and MongoDB (local or
[Atlas](https://www.mongodb.com/atlas)).

```bash
# backend
cd backend
cp .env.example .env    # set MONGO_URI and the JWT secrets
npm install
npm run dev

# frontend, in a second shell
cd frontend
cp .env.example .env    # point VITE_API_URL at the backend
npm install
npm run dev
```

Open **http://localhost:5173**.

## API

Interactive OpenAPI docs are served at **`/api`** when the backend is running
(`http://localhost:8000/api`), generated from the same DTO definitions the
request validator enforces.

![TaskFlow API docs](docs/api-docs.png)

| Method | Endpoint                  | Description             | Auth |
|--------|---------------------------|-------------------------|------|
| POST   | `/auth/register`          | Register a user         | No   |
| POST   | `/auth/login`             | Log in                  | No   |
| POST   | `/auth/refresh`           | Exchange a refresh token| No   |
| GET    | `/auth/me`                | Current user info       | Yes  |
| POST   | `/boards`                 | Create a board          | Yes  |
| GET    | `/boards`                 | List the user's boards  | Yes  |
| GET    | `/boards/:id`             | Get a board             | Yes  |
| PATCH  | `/boards/:id`             | Update a board          | Yes  |
| DELETE | `/boards/:id`             | Delete a board          | Yes  |
| POST   | `/boards/:boardId/tasks`  | Create a task           | Yes  |
| GET    | `/boards/:boardId/tasks`  | List a board's tasks    | Yes  |
| PUT    | `/tasks/:id`              | Update a task           | Yes  |
| DELETE | `/tasks/:id`              | Delete a task           | Yes  |
| GET    | `/health`                 | Liveness + DB ping      | No   |

Task listing is paginated (`?page=1&limit=50`) and responds with
`{ data, total, page, limit }`.

## Testing

```bash
cd backend
npm test         # unit tests against mocked models
npm run test:e2e # boots the app on an in-memory MongoDB and drives it over HTTP
```

The e2e suite registers two accounts and asserts the second cannot read, list,
create, update or delete anything belonging to the first — the ownership rules
are the only thing separating one account's data from another's, so they get
tested through the real guard and database rather than only against mocks.

CI runs lint, unit tests and e2e for the backend, and lint plus a production
build for the frontend, on every push and pull request.

## Deployment

Runs on a VPS behind nginx, with Let's Encrypt terminating TLS. The frontend and
the API sit on separate subdomains, which lets the API keep its route layout
unchanged while the site stays on a single hostname.

```
                       ┌──────────────────────────────┐
  browser ──── 443 ──▶ │ nginx  (TLS, reverse proxy)  │
                       └────┬────────────────────┬────┘
         taskflow.abduboriy.me      api.taskflow.abduboriy.me
                            │                    │
                    127.0.0.1:3001       127.0.0.1:8001
                            │                    │
                  ┌─────────▼──────┐   ┌─────────▼──────┐
                  │ frontend nginx │   │ backend (Nest) │
                  └────────────────┘   └────────┬───────┘
                                                │  private network
                                       ┌────────▼───────┐
                                       │    MongoDB     │
                                       └────────────────┘
```

Only nginx is exposed. Both application containers bind to loopback, and MongoDB
publishes no port at all — it is reachable only by the backend, over the compose
network, with authentication enabled.

**Pipeline.** On a green push to `main`, CI builds both images, publishes them to
GitHub Container Registry, then connects to the server, pulls and restarts. The
deploy job runs only after lint, unit tests and e2e all pass, so a broken commit
cannot reach the live site. Afterwards it polls `/health` until the API reports
the database is up and the frontend returns 200, and fails the run if it doesn't.

Images are built in CI rather than on the server: the box has limited memory, and
pulling a finished image turns a multi-minute deploy into a few seconds.

Manual deploy, if ever needed:

```bash
cd ~/taskflow && git pull
docker compose --env-file .env.prod -f docker-compose.prod.yml pull
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d
```

**Backups.** `scripts/backup-mongo.sh` dumps the database out of the running
container to a dated gzip archive and prunes anything older than seven days. It
runs nightly from cron. Restore with:

```bash
docker compose --env-file .env.prod -f docker-compose.prod.yml exec -T mongodb \
  mongorestore --username "$MONGO_USER" --password "$MONGO_PASSWORD" \
  --authenticationDatabase admin --archive --gzip --drop < backup.archive.gz
```

Those archives live on the same disk as the database, so they cover mistakes and
accidental deletion, not loss of the machine.

**Demo data.** `scripts/seed-demo.py` rebuilds the public demo account from
scratch. It is idempotent — it clears only that account's boards and recreates a
fixed set with a realistic spread of due dates — so the demo can be restored in
under a minute after anyone changes it. It also doubles as a smoke test against a
running deployment.

## Project Structure

```
TaskFlow/
├── backend/                      # NestJS API
│   ├── src/
│   │   ├── auth/                 # JWT strategy, global guard, DTOs
│   │   ├── boards/               # Board CRUD + ownership checks
│   │   ├── tasks/                # Task CRUD + pagination
│   │   ├── users/                # User schema
│   │   ├── common/               # Logging interceptor, Mongo exception filter
│   │   └── health/               # Terminus health check
│   └── test/                     # End-to-end suite
├── scripts/
│   ├── backup-mongo.sh           # Nightly dump, 7-day retention
│   └── seed-demo.py              # Rebuild the public demo account
├── docker-compose.prod.yml       # Production stack (pulls published images)
├── frontend/                     # React SPA
│   └── src/
│       ├── api/                  # Axios client + refresh interceptor
│       ├── components/           # BoardBar, Column, TaskCard, dialogs
│       ├── pages/                # Home, Login, Register, Dashboard
│       └── types/                # Shared interfaces
├── docker-compose.yml
└── .github/workflows/ci.yml
```

## Design notes and trade-offs

**Tokens live in `localStorage`.** That keeps the SPA stateless and the API
free of cookie/CSRF handling, at the cost of being readable by any script that
achieves XSS. For a deployment holding real data I'd move the refresh token to
an `httpOnly`, `SameSite=Strict` cookie and keep only the short-lived access
token in memory.

**MongoDB with string foreign keys.** `Task.boardId` and `Board.userId` are
stored as strings rather than `ObjectId` refs, so there's no `populate()` and
no referential integrity — the application enforces the relationship instead.
It's the simpler choice for a document store with a shallow graph, but a
relational schema would be a better fit if boards gained sharing or membership.

**Ownership is checked in the service layer, not in a query filter.** Each
mutation loads the board and compares `userId` before acting, which costs an
extra round-trip but keeps the authorisation rule in one readable place. A
scoped query (`findOne({ _id, userId })`) would be faster and is the change I'd
make first under load.

**Rate limiting is global at 30 requests/minute.** Enough to demonstrate the
guard, low enough that a burst of drag-and-drop could hit it. Per-route limits —
strict on `/auth/login`, generous on task updates — would be the real design.

## License

MIT

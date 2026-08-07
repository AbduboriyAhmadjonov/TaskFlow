import { useCallback, useEffect, useRef, useState } from "react";
import { AxiosError } from "axios";
import { useNavigate } from "react-router-dom";
import { DndContext, type DragEndEvent, PointerSensor, useSensor, useSensors, closestCenter } from "@dnd-kit/core";
import { api, clearAuthToken } from "../api/axios";
import BoardBar from "../components/BoardBar";
import Column from "../components/Column";
import ConfirmDialog from "../components/ConfirmDialog";
import DashboardSkeleton from "../components/Skeleton";
import { TaskPriority, TaskStatus } from "../types/task";
import { useDarkMode } from "../hooks/useDarkMode";
import type { Board, Task, TaskPage } from "../types/task";
import toast from "react-hot-toast";

const getErrorMessage = (error: unknown, fallback: string) => {
  if (error instanceof AxiosError) {
    const message = error.response?.data?.message;
    if (typeof message === "string") return message;
    if (Array.isArray(message) && message.every((item) => typeof item === "string")) return message.join(", ");
  }
  if (error instanceof Error) return error.message;
  return fallback;
};

const statusForColumn: Record<string, TaskStatus> = {
  todo: TaskStatus.TODO,
  "in-progress": TaskStatus.IN_PROGRESS,
  done: TaskStatus.DONE,
};

const PAGE_SIZE = 100;

/**
 * The API pages tasks, so one request only ever returns the first page. Walk
 * the pages until we hold `total` of them, otherwise a board with more tasks
 * than the page size silently loses the rest.
 */
const fetchAllTasks = async (boardId: string) => {
  const collected: Task[] = [];
  let page = 1;

  for (;;) {
    const { data } = await api.get<TaskPage>(`/boards/${boardId}/tasks`, {
      params: { page: String(page), limit: String(PAGE_SIZE) },
    });

    collected.push(...data.data);

    if (data.data.length === 0 || collected.length >= data.total) break;
    page += 1;
  }

  return collected;
};

const SunIcon = () => (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <circle cx="12" cy="12" r="5" />
    <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
  </svg>
);

const SearchIcon = () => (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <circle cx="11" cy="11" r="7" />
    <path d="M21 21l-4.3-4.3" strokeLinecap="round" />
  </svg>
);

const MoonIcon = () => (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
  </svg>
);

const Dashboard = () => {
  const navigate = useNavigate();
  const [dark, toggleDark] = useDarkMode();
  const [boards, setBoards] = useState<Board[]>([]);
  const [activeBoardId, setActiveBoardId] = useState("");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [switchingBoard, setSwitchingBoard] = useState(false);
  const [error, setError] = useState("");
  const [boardPendingDelete, setBoardPendingDelete] = useState<Board | null>(null);
  const [query, setQuery] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<"all" | TaskPriority>("all");

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  );

  const userEmail = localStorage.getItem("userEmail") ?? "";
  const userInitial = (userEmail[0] ?? "U").toUpperCase();

  const activeBoard = boards.find((board) => board._id === activeBoardId) ?? null;

  /**
   * Which board the view is meant to be showing. Task loads are async, so a
   * slow response for a board the user has already navigated away from would
   * otherwise overwrite the board they are looking at now.
   */
  const intendedBoardId = useRef("");

  const loadTasksFor = useCallback(async (boardId: string) => {
    intendedBoardId.current = boardId;

    try {
      const loaded = await fetchAllTasks(boardId);
      if (intendedBoardId.current !== boardId) return; // superseded
      setTasks(loaded);
      setError("");
    } catch (loadError) {
      if (intendedBoardId.current !== boardId) return;
      setTasks([]);
      setError(getErrorMessage(loadError, "Unable to load that board."));
    }
  }, []);

  useEffect(() => {
    const initializeDashboard = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        navigate("/login", { replace: true });
        return;
      }

      try {
        setError("");
        const boardsResponse = await api.get<Board[]>("/boards");
        let available = boardsResponse.data;

        // First visit: give the account something to land on.
        if (available.length === 0) {
          const created = await api.post<Board>("/boards", {
            title: "My Board",
            description: "",
          });
          available = [created.data];
        }

        setBoards(available);
        setActiveBoardId(available[0]._id);
        await loadTasksFor(available[0]._id);
      } catch (dashboardError) {
        setError(getErrorMessage(dashboardError, "Unable to load your boards."));
      } finally {
        setLoading(false);
      }
    };

    void initializeDashboard();
  }, [navigate, loadTasksFor]);

  const selectBoard = useCallback(
    async (boardId: string) => {
      if (boardId === activeBoardId) return;

      setActiveBoardId(boardId);
      setSwitchingBoard(true);
      await loadTasksFor(boardId);
      // Only the most recent selection clears the indicator.
      if (intendedBoardId.current === boardId) setSwitchingBoard(false);
    },
    [activeBoardId, loadTasksFor],
  );

  const createBoard = async (title: string) => {
    const { data } = await api.post<Board>("/boards", { title });
    setBoards((current) => [...current, data]);
    setActiveBoardId(data._id);
    // Claim the slot so an in-flight load for the previous board is discarded.
    intendedBoardId.current = data._id;
    setTasks([]);
    toast.success("Board created");
  };

  const deleteBoard = async (board: Board) => {
    setBoardPendingDelete(null);
    try {
      await api.delete(`/boards/${board._id}`);
      const remaining = boards.filter((item) => item._id !== board._id);
      setBoards(remaining);
      toast.success("Board deleted");

      if (board._id === activeBoardId && remaining.length > 0) {
        setActiveBoardId(remaining[0]._id);
        await loadTasksFor(remaining[0]._id);
      }
    } catch (deleteError) {
      toast.error(getErrorMessage(deleteError, "Could not delete that board."));
    }
  };

  // Column renders the failure inline next to the form, so let it reject.
  const createTask = async (title: string, description: string, priority: TaskPriority, dueDate?: string) => {
    if (!activeBoard) return;

    const boardId = activeBoard._id;
    const response = await api.post<Task>(`/boards/${boardId}/tasks`, {
      title,
      description: description || undefined,
      priority,
      status: TaskStatus.TODO,
      dueDate: dueDate || undefined,
    });

    // The board may have changed while this was in flight; the task was still
    // created, it just does not belong in what is on screen now.
    if (intendedBoardId.current !== boardId) return;
    setTasks((current) => [...current, response.data]);
  };

  const deleteTask = async (id: string) => {
    const index = tasks.findIndex((task) => task._id === id);
    const removed = tasks[index];
    setTasks((current) => current.filter((task) => task._id !== id));

    try {
      await api.delete(`/tasks/${id}`);
    } catch (deleteError) {
      // Put back only this card. Restoring a whole-list snapshot would also
      // resurrect anything deleted while this request was in flight.
      if (removed) {
        setTasks((current) => {
          if (current.some((task) => task._id === id)) return current;
          const next = [...current];
          next.splice(Math.min(index, next.length), 0, removed);
          return next;
        });
      }
      toast.error(getErrorMessage(deleteError, "Failed to delete task"));
    }
  };

  const updateStatus = async (id: string, status: TaskStatus) => {
    const previousStatus = tasks.find((task) => task._id === id)?.status;
    setTasks((current) =>
      current.map((task) => (task._id === id ? { ...task, status } : task)),
    );

    try {
      const response = await api.put<Task>(`/tasks/${id}`, { status });
      setTasks((current) =>
        current.map((task) => (task._id === id ? response.data : task)),
      );
    } catch (statusError) {
      // Revert this card only, for the same reason as above.
      if (previousStatus) {
        setTasks((current) =>
          current.map((task) =>
            task._id === id ? { ...task, status: previousStatus } : task,
          ),
        );
      }
      toast.error(getErrorMessage(statusError, "Failed to update task"));
    }
  };

  const editTask = async (id: string, data: Partial<Task>) => {
    const response = await api.put<Task>(`/tasks/${id}`, {
      title: data.title,
      description: data.description,
      status: data.status,
      priority: data.priority,
      dueDate: data.dueDate,
    });
    setTasks((currentTasks) =>
      currentTasks.map((task) => (task._id === id ? response.data : task)),
    );
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;

    const taskId = active.id as string;
    const targetColumn = over.id as string;
    const newStatus = statusForColumn[targetColumn];

    if (!newStatus) return;

    const task = tasks.find((t) => t._id === taskId);
    if (!task || task.status === newStatus) return;

    // Optimistic update
    setTasks((prev) =>
      prev.map((t) => (t._id === taskId ? { ...t, status: newStatus } : t)),
    );

    try {
      await api.put(`/tasks/${taskId}`, { status: newStatus });
    } catch {
      // Revert on failure
      setTasks((prev) =>
        prev.map((t) => (t._id === taskId ? { ...t, status: task.status } : t)),
      );
      toast.error("Failed to move task");
    }
  };

  const handleLogout = () => {
    clearAuthToken();
    navigate("/login", { replace: true });
  };

  const search = query.trim().toLowerCase();
  const visibleTasks = tasks.filter((task) => {
    if (priorityFilter !== "all" && task.priority !== priorityFilter) return false;
    if (!search) return true;
    return (
      task.title.toLowerCase().includes(search) ||
      (task.description ?? "").toLowerCase().includes(search)
    );
  });
  const isFiltered = visibleTasks.length !== tasks.length;

  const todo = visibleTasks.filter((task) => task.status === TaskStatus.TODO);
  const inProgress = visibleTasks.filter((task) => task.status === TaskStatus.IN_PROGRESS);
  const done = visibleTasks.filter((task) => task.status === TaskStatus.DONE);

  if (loading) return <DashboardSkeleton />;

  if (!activeBoard) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-sky-700 p-6 dark:bg-slate-900">
        <div className="rounded-2xl bg-white p-6 text-center shadow-lg dark:bg-slate-800">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            {error || "No board is available right now."}
          </p>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 p-4 dark:bg-slate-950 sm:p-6">
      <div className="mx-auto max-w-7xl">
        <div className="mb-5 rounded-3xl bg-gradient-to-br from-sky-700 to-sky-800 p-5 text-white shadow-lg dark:from-slate-800 dark:to-slate-900 dark:ring-1 dark:ring-slate-700">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-sky-100/80">
              Board
            </p>
            <h1 className="mt-2 text-3xl font-semibold">{activeBoard.title}</h1>
            <p className="mt-1 text-xs text-sky-100/70">
              {isFiltered
                ? `${visibleTasks.length} of ${tasks.length} tasks shown`
                : `${tasks.length} ${tasks.length === 1 ? "task" : "tasks"}`}
            </p>
          </div>
          <div className="flex items-center gap-3 self-start">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-sm font-bold text-white"
              title={userEmail}
            >
              {userInitial}
            </div>
            <button
              type="button"
              onClick={toggleDark}
              className="rounded-lg border border-white/20 bg-white/10 p-2 text-white transition hover:bg-white/20"
              title={dark ? "Switch to light mode" : "Switch to dark mode"}
            >
              {dark ? <SunIcon /> : <MoonIcon />}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/20"
            >
              Logout
            </button>
          </div>
          </div>

          <div className="mt-5 border-t border-white/15 pt-4">
            <BoardBar
              boards={boards}
              activeBoardId={activeBoardId}
              onSelect={(id) => void selectBoard(id)}
              onCreate={createBoard}
              onDelete={setBoardPendingDelete}
            />
          </div>
        </div>

        <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
              <SearchIcon />
            </span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => { if (event.key === "Escape") setQuery(""); }}
              placeholder="Search tasks..."
              aria-label="Search tasks"
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-700 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:focus:ring-sky-950"
            />
          </div>

          <select
            value={priorityFilter}
            onChange={(event) => setPriorityFilter(event.target.value as "all" | TaskPriority)}
            aria-label="Filter by priority"
            className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600 shadow-sm outline-none transition focus:border-sky-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
          >
            <option value="all">All priorities</option>
            <option value={TaskPriority.HIGHEST}>Highest</option>
            <option value={TaskPriority.HIGH}>High</option>
            <option value={TaskPriority.MEDIUM}>Medium</option>
            <option value={TaskPriority.LOW}>Low</option>
          </select>

          {isFiltered ? (
            <button
              type="button"
              onClick={() => { setQuery(""); setPriorityFilter("all"); }}
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-500 transition hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
            >
              Clear
            </button>
          ) : null}
        </div>

        {error ? (
          <div className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 shadow-sm dark:bg-rose-900/20 dark:text-rose-400">
            {error}
          </div>
        ) : null}

        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <div
            className={`grid grid-cols-1 gap-4 transition-opacity md:grid-cols-3 ${
              switchingBoard ? "opacity-50" : ""
            }`}
          >
            <Column
              id="todo"
              title="TODO"
              tasks={todo}
              onDelete={deleteTask}
              onStatusChange={updateStatus}
              onEdit={editTask}
              onCreate={createTask}
            />

            <Column
              id="in-progress"
              title="IN PROGRESS"
              tasks={inProgress}
              onDelete={deleteTask}
              onStatusChange={updateStatus}
              onEdit={editTask}
            />

            <Column
              id="done"
              title="DONE"
              tasks={done}
              onDelete={deleteTask}
              onStatusChange={updateStatus}
              onEdit={editTask}
            />
          </div>
        </DndContext>
      </div>

      <ConfirmDialog
        open={boardPendingDelete !== null}
        title="Delete board"
        message={`“${boardPendingDelete?.title ?? ""}” and all of its tasks will be removed. This cannot be undone.`}
        onConfirm={() => {
          if (boardPendingDelete) void deleteBoard(boardPendingDelete);
        }}
        onCancel={() => setBoardPendingDelete(null)}
      />
    </div>
  );
};

export default Dashboard;

import { useEffect, useState } from "react";
import { AxiosError } from "axios";
import { useNavigate } from "react-router-dom";
import { DndContext, type DragEndEvent, PointerSensor, useSensor, useSensors, closestCenter } from "@dnd-kit/core";
import { api, clearAuthToken } from "../api/axios";
import Column from "../components/Column";
import DashboardSkeleton from "../components/Skeleton";
import { TaskStatus } from "../types/task";
import { useDarkMode } from "../hooks/useDarkMode";
import type { Board, Task, TaskPriority } from "../types/task";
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

const SunIcon = () => (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <circle cx="12" cy="12" r="5" />
    <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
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
  const [board, setBoard] = useState<Board | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  );

  const userEmail = localStorage.getItem("userEmail") ?? "";
  const userInitial = (userEmail[0] ?? "U").toUpperCase();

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
        const existingBoard = boardsResponse.data[0];
        const activeBoard =
          existingBoard ??
          (
            await api.post<Board>("/boards", {
              title: "My Board",
              description: "",
            })
          ).data;

        const tasksResponse = await api.get<{ data: Task[]; total: number }>(
          `/boards/${activeBoard._id}/tasks`,
        );

        setBoard(activeBoard);
        setTasks(tasksResponse.data.data);
      } catch (dashboardError) {
        setError(getErrorMessage(dashboardError, "Unable to load your board."));
      } finally {
        setLoading(false);
      }
    };

    void initializeDashboard();
  }, [navigate]);

  const createTask = async (title: string, description: string, priority: TaskPriority, dueDate?: string) => {
    if (!board) return;

    const response = await api.post<Task>(`/boards/${board._id}/tasks`, {
      title,
      description: description || undefined,
      priority,
      status: TaskStatus.TODO,
      dueDate: dueDate || undefined,
    });

    setTasks((current) => [...current, response.data]);
  };

  const deleteTask = async (id: string) => {
    await api.delete(`/tasks/${id}`);
    setTasks((currentTasks) => currentTasks.filter((task) => task._id !== id));
  };

  const updateStatus = async (id: string, status: TaskStatus) => {
    const response = await api.put<Task>(`/tasks/${id}`, { status });
    setTasks((currentTasks) =>
      currentTasks.map((task) => (task._id === id ? response.data : task)),
    );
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

  const todo = tasks.filter((task) => task.status === TaskStatus.TODO);
  const inProgress = tasks.filter((task) => task.status === TaskStatus.IN_PROGRESS);
  const done = tasks.filter((task) => task.status === TaskStatus.DONE);

  if (loading) return <DashboardSkeleton />;

  if (!board) {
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
    <div className="min-h-screen bg-sky-700 p-4 dark:bg-slate-900 sm:p-6">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-col gap-4 rounded-3xl bg-white/12 p-5 text-white shadow-lg backdrop-blur-sm sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-sky-100/80">
              Board
            </p>
            <h1 className="mt-2 text-3xl font-semibold">{board.title}</h1>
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

        {error ? (
          <div className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 shadow-sm dark:bg-rose-900/20 dark:text-rose-400">
            {error}
          </div>
        ) : null}

        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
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
    </div>
  );
};

export default Dashboard;

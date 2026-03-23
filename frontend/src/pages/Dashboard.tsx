import { useEffect, useState } from "react";
import { AxiosError } from "axios";
import { useNavigate } from "react-router-dom";
import { api, clearAuthToken } from "../api/axios";
import Column from "../components/Column";
import { TaskStatus } from "../types/task";
import type { Board, Task, TaskPriority } from "../types/task";

const getErrorMessage = (error: unknown, fallback: string) => {
  if (error instanceof AxiosError) {
    const message = error.response?.data?.message;

    if (typeof message === "string") {
      return message;
    }

    if (Array.isArray(message) && message.every((item) => typeof item === "string")) {
      return message.join(", ");
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
};

const Dashboard = () => {
  const navigate = useNavigate();
  const [board, setBoard] = useState<Board | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const initializeDashboard = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        navigate("/", { replace: true });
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
        const tasksResponse = await api.get<Task[]>(`/boards/${activeBoard._id}/tasks`);

        setBoard(activeBoard);
        setTasks(tasksResponse.data);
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
      dueDate: data.dueDate,
    });

    setTasks((currentTasks) =>
      currentTasks.map((task) => (task._id === id ? response.data : task)),
    );
  };

  const handleLogout = () => {
    clearAuthToken();
    navigate("/", { replace: true });
  };

  const todo = tasks.filter((task) => task.status === TaskStatus.TODO);
  const inProgress = tasks.filter((task) => task.status === TaskStatus.IN_PROGRESS);
  const done = tasks.filter((task) => task.status === TaskStatus.DONE);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-sky-700 text-white">
        Loading...
      </div>
    );
  }

  if (!board) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-sky-700 p-6">
        <div className="rounded-2xl bg-white p-6 text-center shadow-lg">
          <p className="text-sm font-medium text-slate-700">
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
    <div className="min-h-screen bg-sky-700 p-4 sm:p-6">
      <div className="mx-auto max-w-7xl">
        <div className="mb-6 flex flex-col gap-4 rounded-3xl bg-white/12 p-5 text-white shadow-lg backdrop-blur-sm sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-sky-100/80">
              Board
            </p>
            <h1 className="mt-2 text-3xl font-semibold">{board.title}</h1>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="self-start rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/20"
          >
            Logout
          </button>
        </div>

        {error ? (
          <div className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 shadow-sm">
            {error}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Column
            title="TODO"
            tasks={todo}
            onDelete={deleteTask}
            onStatusChange={updateStatus}
            onEdit={editTask}
            onCreate={createTask}
          />

          <Column
            title="IN PROGRESS"
            tasks={inProgress}
            onDelete={deleteTask}
            onStatusChange={updateStatus}
            onEdit={editTask}
          />

          <Column
            title="DONE"
            tasks={done}
            onDelete={deleteTask}
            onStatusChange={updateStatus}
            onEdit={editTask}
          />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

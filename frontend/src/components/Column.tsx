import { useState } from "react";
import { AxiosError } from "axios";
import TaskCard from "./TaskCard";
import { TaskStatus, TaskPriority } from "../types/task";
import type { Task } from "../types/task";

type ColumnProps = {
  title: string;
  tasks: Task[];
  onDelete: (id: string) => Promise<void>;
  onStatusChange: (id: string, status: TaskStatus) => Promise<void>;
  onEdit: (id: string, data: Partial<Task>) => Promise<void>;
  onCreate?: (title: string, description: string, priority: TaskPriority, dueDate?: string) => Promise<void>;
};

const getErrorMessage = (error: unknown, fallback: string) => {
  if (error instanceof AxiosError) {
    return (
      (typeof error.response?.data?.message === "string" &&
        error.response.data.message) ||
      fallback
    );
  }
  if (error instanceof Error) return error.message;
  return fallback;
};

const Column = ({ title, tasks, onDelete, onStatusChange, onEdit, onCreate }: ColumnProps) => {
  const [isCreating, setIsCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newPriority, setNewPriority] = useState<TaskPriority>(TaskPriority.LOW);
  const [newDueDate, setNewDueDate] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCreate = async () => {
    if (!onCreate) return;
    const trimmedTitle = newTitle.trim();
    if (trimmedTitle.length < 3) {
      setError("Title must be at least 3 characters.");
      return;
    }
    try {
      setIsSubmitting(true);
      setError("");
      await onCreate(trimmedTitle, newDescription.trim(), newPriority, newDueDate || undefined);
      setNewTitle("");
      setNewDescription("");
      setNewPriority(TaskPriority.LOW);
      setNewDueDate("");
      setIsCreating(false);
    } catch (createError) {
      setError(getErrorMessage(createError, "Unable to create task."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    setIsCreating(false);
    setNewTitle("");
    setNewDescription("");
    setNewPriority(TaskPriority.LOW);
    setNewDueDate("");
    setError("");
  };

  return (
    <div className="rounded-2xl bg-slate-100 p-4 shadow-sm ring-1 ring-slate-200">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-widest text-slate-500">
          {title}
        </h2>
        <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-600">
          {tasks.length}
        </span>
      </div>

      {tasks.map((task) => (
        <TaskCard
          key={task._id}
          task={task}
          onDelete={onDelete}
          onStatusChange={onStatusChange}
          onEdit={onEdit}
        />
      ))}

      {onCreate && (
        <div className="mt-2">
          <button
            type="button"
            onClick={() => { setIsCreating(true); setError(""); }}
            className="flex w-full items-center gap-1 rounded-xl px-2 py-2 text-sm font-medium text-slate-400 transition hover:bg-slate-200 hover:text-slate-600"
          >
            <span className="text-lg leading-none">+</span> Add Task
          </button>
        </div>
      )}

      {isCreating && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={(e) => { if (e.target === e.currentTarget) handleCancel(); }}
        >
          <div className="w-full max-w-md space-y-3 rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-sm font-semibold text-slate-700">New Task</h3>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">Task title</label>
              <input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-sky-500"
                placeholder="Task title"
                autoFocus
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">Task Description</label>
              <textarea
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                className="min-h-24 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-sky-500"
                placeholder="Task description"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">Priority</label>
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-sky-500"
              >
                <option value={TaskPriority.LOW}>Low priority</option>
                <option value={TaskPriority.MEDIUM}>Medium priority</option>
                <option value={TaskPriority.HIGH}>High priority</option>
                <option value={TaskPriority.HIGHEST}>Highest priority</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500">Due to</label>
              <input
                type="date"
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-sky-500"
              />
            </div>

            {error ? <p className="text-xs text-rose-600">{error}</p> : null}

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={handleCreate}
                disabled={isSubmitting}
                className="rounded-lg bg-emerald-500 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-60"
              >
                {isSubmitting ? "Adding..." : "Create"}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                disabled={isSubmitting}
                className="rounded-lg border border-slate-300 px-5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Column;
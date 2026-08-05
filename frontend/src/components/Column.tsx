import { useState } from "react";
import { AxiosError } from "axios";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { motion, AnimatePresence } from "motion/react";
import TaskCard from "./TaskCard";
import { TaskStatus, TaskPriority } from "../types/task";
import type { Task } from "../types/task";
import toast from "react-hot-toast";

type ColumnProps = {
  id: string;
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

const EmptyState = ({ title }: { title: string }) => {
  const messages: Record<string, string> = {
    "TODO": "No tasks yet. Add one to get started!",
    "IN PROGRESS": "Nothing in progress. Drag a task here.",
    "DONE": "No completed tasks yet. Keep going!",
  };
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 py-8 dark:border-slate-700">
      <svg className="mb-2 h-8 w-8 text-slate-300 dark:text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
      <p className="text-xs text-slate-400 dark:text-slate-500">
        {messages[title] ?? "Drop tasks here"}
      </p>
    </div>
  );
};

const Column = ({ id, title, tasks, onDelete, onStatusChange, onEdit, onCreate }: ColumnProps) => {
  const [isCreating, setIsCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newPriority, setNewPriority] = useState<TaskPriority>(TaskPriority.LOW);
  const [newDueDate, setNewDueDate] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { setNodeRef, isOver } = useDroppable({ id });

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
      toast.success("Task created");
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

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") handleCancel();
  };

  return (
    <div
      ref={setNodeRef}
      className={`rounded-2xl p-4 shadow-sm ring-1 transition-colors ${
        isOver
          ? "bg-sky-50 ring-sky-300 dark:bg-sky-900/20 dark:ring-sky-700"
          : "bg-slate-100 ring-slate-200 dark:bg-slate-800/50 dark:ring-slate-700"
      }`}
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
          {title}
        </h2>
        <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
          {tasks.length}
        </span>
      </div>

      <SortableContext items={tasks.map((t) => t._id)} strategy={verticalListSortingStrategy}>
        <AnimatePresence mode="popLayout">
          {tasks.map((task) => (
            <motion.div
              key={task._id}
              layout
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
            >
              <TaskCard
                task={task}
                onDelete={onDelete}
                onStatusChange={onStatusChange}
                onEdit={onEdit}
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </SortableContext>

      {tasks.length === 0 && <EmptyState title={title} />}

      {onCreate && (
        <div className="mt-2">
          <button
            type="button"
            onClick={() => { setIsCreating(true); setError(""); }}
            className="flex w-full items-center gap-1 rounded-xl px-2 py-2 text-sm font-medium text-slate-400 transition hover:bg-slate-200 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-300"
          >
            <span className="text-lg leading-none">+</span> Add Task
          </button>
        </div>
      )}

      {isCreating && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={(e) => { if (e.target === e.currentTarget) handleCancel(); }}
          onKeyDown={handleKeyDown}
        >
          <motion.div
            className="w-full max-w-md space-y-3 rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-800"
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
          >
            <h3 className="text-sm font-semibold text-slate-700 dark:text-white">New Task</h3>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">Task title</label>
              <input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-sky-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
                placeholder="Task title"
                autoFocus
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">Task Description</label>
              <textarea
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                className="min-h-24 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-sky-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
                placeholder="Task description"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">Priority</label>
              <select
                value={newPriority}
                onChange={(e) => setNewPriority(e.target.value as TaskPriority)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-sky-500 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300"
              >
                <option value={TaskPriority.LOW}>Low priority</option>
                <option value={TaskPriority.MEDIUM}>Medium priority</option>
                <option value={TaskPriority.HIGH}>High priority</option>
                <option value={TaskPriority.HIGHEST}>Highest priority</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">Due to</label>
              <input
                type="date"
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-sky-500 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300"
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
                className="rounded-lg border border-slate-300 px-5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default Column;

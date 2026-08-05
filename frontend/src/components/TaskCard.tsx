import { useEffect, useState } from "react";
import { AxiosError } from "axios";
import { motion } from "motion/react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { TaskStatus, TaskPriority } from "../types/task";
import type { Task } from "../types/task";
import ConfirmDialog from "./ConfirmDialog";
import toast from "react-hot-toast";

type TaskCardProps = {
  task: Task;
  onDelete: (id: string) => Promise<void>;
  onStatusChange: (id: string, status: TaskStatus) => Promise<void>;
  onEdit: (id: string, data: Partial<Task>) => Promise<void>;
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

const statusOptions = [
  { value: TaskStatus.TODO, label: "TODO" },
  { value: TaskStatus.IN_PROGRESS, label: "IN PROGRESS" },
  { value: TaskStatus.DONE, label: "DONE" },
] as const;

const priorityStyles: Record<TaskPriority, string> = {
  [TaskPriority.LOW]: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400",
  [TaskPriority.MEDIUM]: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-400",
  [TaskPriority.HIGH]: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400",
  [TaskPriority.HIGHEST]: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400",
};

const formatDate = (date?: string) => {
  if (!date) return null;
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const CalendarIcon = () => (
  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);

const TrashIcon = () => (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
    <path d="M10 11v6M14 11v6" />
    <path d="M9 6V4h6v2" />
  </svg>
);

const GripIcon = () => (
  <svg className="h-4 w-4 text-slate-300 dark:text-slate-600" fill="currentColor" viewBox="0 0 24 24">
    <circle cx="9" cy="6" r="1.5" />
    <circle cx="15" cy="6" r="1.5" />
    <circle cx="9" cy="12" r="1.5" />
    <circle cx="15" cy="12" r="1.5" />
    <circle cx="9" cy="18" r="1.5" />
    <circle cx="15" cy="18" r="1.5" />
  </svg>
);

const TaskCard = ({ task, onDelete, onStatusChange, onEdit }: TaskCardProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? "");
  const [priority, setPriority] = useState<TaskPriority>(task.priority);
  const [dueDate, setDueDate] = useState(task.dueDate ?? "");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task._id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  useEffect(() => {
    if (!isEditing) {
      setTitle(task.title);
      setDescription(task.description ?? "");
      setPriority(task.priority);
      setDueDate(task.dueDate ?? "");
    }
  }, [isEditing, task.title, task.description, task.priority, task.dueDate]);

  const handleSave = async () => {
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 3) {
      setError("Title must be at least 3 characters.");
      return;
    }
    try {
      setIsSaving(true);
      setError("");
      await onEdit(task._id, {
        title: trimmedTitle,
        description: description.trim() || undefined,
        status: task.status,
        priority,
        dueDate: dueDate || undefined,
      });
      setIsEditing(false);
      toast.success("Task updated");
    } catch (saveError) {
      setError(getErrorMessage(saveError, "Unable to save task."));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      setIsDeleting(true);
      setError("");
      setShowConfirm(false);
      await onDelete(task._id);
      toast.success("Task deleted");
    } catch (deleteError) {
      setError(getErrorMessage(deleteError, "Unable to delete task."));
      setIsDeleting(false);
    }
  };

  const handleStatusChange = async (status: TaskStatus) => {
    try {
      setIsUpdatingStatus(true);
      setError("");
      await onStatusChange(task._id, status);
    } catch (statusError) {
      setError(getErrorMessage(statusError, "Unable to update status."));
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleClose = () => {
    setIsEditing(false);
    setError("");
  };

  const handleEditKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") handleClose();
  };

  return (
    <>
      <div
        ref={setNodeRef}
        style={style}
        className="mb-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700"
      >
        <div className="flex items-start gap-2">
          <button
            type="button"
            className="mt-0.5 shrink-0 cursor-grab touch-none active:cursor-grabbing"
            {...attributes}
            {...listeners}
          >
            <GripIcon />
          </button>
          <div className="min-w-0 flex-1">
            <span className={`mb-2 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${priorityStyles[task.priority]}`}>
              {task.priority} priority
            </span>

            <p className="mb-2 text-sm font-medium leading-snug text-slate-800 dark:text-slate-100">
              {task.title}
            </p>

            {task.description ? (
              <p className="mb-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {task.description}
              </p>
            ) : null}

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1 text-xs text-slate-400">
                <CalendarIcon />
                {formatDate(task.dueDate) ?? "No due date"}
              </div>

              <select
                value={task.status}
                onChange={(e) => handleStatusChange(e.target.value as TaskStatus)}
                disabled={isUpdatingStatus || isDeleting}
                className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-medium text-slate-600 outline-none focus:border-sky-400 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300"
              >
                {statusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-3 flex gap-2 border-t border-slate-100 pt-3 dark:border-slate-700">
              <button
                type="button"
                onClick={() => { setIsEditing(true); setError(""); }}
                disabled={isDeleting}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 disabled:opacity-60 dark:text-slate-400 dark:hover:text-white"
              >
                Edit
              </button>
              <span className="text-slate-200 dark:text-slate-600">|</span>
              <button
                type="button"
                onClick={() => setShowConfirm(true)}
                disabled={isDeleting || isUpdatingStatus}
                className="text-xs font-medium text-rose-500 hover:text-rose-700 disabled:opacity-60"
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
            </div>

            {error ? <p className="mt-2 text-xs text-rose-600">{error}</p> : null}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={showConfirm}
        title="Delete task"
        message={`Are you sure you want to delete "${task.title}"? This cannot be undone.`}
        onConfirm={handleDelete}
        onCancel={() => setShowConfirm(false)}
      />

      {isEditing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={(e) => { if (e.target === e.currentTarget) handleClose(); }}
          onKeyDown={handleEditKeyDown}
        >
          <motion.div
            className="flex w-full max-w-2xl gap-4 rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-800"
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
          >
            <div className="flex-1 space-y-3">
              <h3 className="text-sm font-semibold text-slate-700 dark:text-white">Edit Task</h3>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">Task title</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-sky-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
                  placeholder="Task title"
                  autoFocus
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">Task Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="min-h-24 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-sky-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
                  placeholder="Task description"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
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
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-sky-500 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300"
                />
              </div>

              {error ? <p className="text-xs text-rose-600">{error}</p> : null}

              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={isSaving}
                  className="rounded-lg bg-emerald-500 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-600 disabled:opacity-60"
                >
                  {isSaving ? "Saving..." : "Save"}
                </button>
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={isSaving}
                  className="rounded-lg border border-slate-300 px-5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
              </div>
            </div>

            <div className="w-64 shrink-0 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
              <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-white">Task details</h3>

              <p className="mb-1 text-xs font-medium text-slate-400">Task title</p>
              <p className="mb-3 text-sm text-slate-800 dark:text-slate-200">{task.title}</p>

              <p className="mb-1 text-xs font-medium text-slate-400">Task Description</p>
              <p className="mb-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {task.description || "No description"}
              </p>

              <div className="flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-700">
                <div className="flex items-center gap-1 text-xs text-slate-400">
                  <CalendarIcon />
                  {formatDate(task.dueDate) ?? "No due date"}
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={task.status}
                    onChange={(e) => handleStatusChange(e.target.value as TaskStatus)}
                    disabled={isUpdatingStatus || isDeleting}
                    className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 outline-none focus:border-sky-400 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300"
                  >
                    {statusOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => setShowConfirm(true)}
                    disabled={isDeleting || isSaving}
                    className="text-rose-500 hover:text-rose-700 disabled:opacity-60"
                  >
                    <TrashIcon />
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </>
  );
};

export default TaskCard;

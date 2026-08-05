export const TaskStatus = {
  TODO: "todo",
  IN_PROGRESS: "in_progress",
  DONE: "done",
} as const;

export type TaskStatus = (typeof TaskStatus)[keyof typeof TaskStatus];

export const TaskPriority = {
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  HIGHEST: "highest",
} as const;

export type TaskPriority = (typeof TaskPriority)[keyof typeof TaskPriority];

export interface Task {
  _id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  dueDate?: string;
  boardId: string;
  priority: TaskPriority;
}

/** Shape returned by GET /boards/:boardId/tasks. */
export interface TaskPage {
  data: Task[];
  total: number;
  page: number;
  limit: number;
}

export interface Board {
  _id: string;
  title: string;
  description?: string;
  dueDate?: string;
  userId: string;
}
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type TaskDocument = Task & Document;

export enum TaskStatus {
  TODO = 'todo',
  IN_PROGRESS = 'in_progress',
  DONE = 'done',
}

export enum TaskPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  HIGHEST = 'highest',
}

@Schema()
export class Task {
  @Prop({ required: true })
  title: string;

  @Prop()
  description: string;

  @Prop({ enum: TaskStatus, default: TaskStatus.TODO })
  status: TaskStatus;

  @Prop({ enum: TaskPriority, default: TaskPriority.LOW })
  priority: TaskPriority;

  @Prop()
  dueDate: Date;

  @Prop({ required: true })
  boardId: string;
}

export const TaskSchema = SchemaFactory.createForClass(Task);

TaskSchema.index({ boardId: 1 });
TaskSchema.index({ boardId: 1, status: 1 });

import {
  Injectable,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

import { Task, TaskDocument } from './task.schema';
import { Board, BoardDocument } from '../boards/board.schema';
import { CreateTaskDto } from './dto/create-task-dto.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

@Injectable()
export class TasksService {
  constructor(
    @InjectModel(Task.name)
    private readonly taskModel: Model<TaskDocument>,
    @InjectModel(Board.name)
    private readonly boardModel: Model<BoardDocument>,
  ) {}

  async create(boardId: string, dto: CreateTaskDto, userId: string) {
    const board = await this.boardModel.findById(boardId);

    if (!board) {
      throw new NotFoundException('Board not found');
    }

    if (board.userId.toString() !== userId.toString()) {
      throw new ForbiddenException('Access denied');
    }

    return this.taskModel.create({
      ...dto,
      boardId,
    });
  }

  async findByBoard(boardId: string, userId: string, page = 1, limit = 50) {
    const board = await this.boardModel.findById(boardId);

    if (!board) {
      throw new NotFoundException('Board not found');
    }

    if (board.userId.toString() !== userId.toString()) {
      throw new ForbiddenException('Access denied');
    }

    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.taskModel.find({ boardId }).skip(skip).limit(limit),
      this.taskModel.countDocuments({ boardId }),
    ]);

    return { data, total, page, limit };
  }

  async update(taskId: string, dto: UpdateTaskDto, userId: string) {
    const task = await this.taskModel.findById(taskId);

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    const board = await this.boardModel.findById(task.boardId);

    if (!board) {
      throw new NotFoundException('Board not found');
    }

    if (board.userId.toString() !== userId.toString()) {
      throw new ForbiddenException('Access denied');
    }

    return this.taskModel.findByIdAndUpdate(taskId, dto, { new: true });
  }

  async remove(taskId: string, userId: string) {
    const task = await this.taskModel.findById(taskId);

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    const board = await this.boardModel.findById(task.boardId);

    if (!board) {
      throw new NotFoundException('Board not found');
    }

    if (board.userId.toString() !== userId.toString()) {
      throw new ForbiddenException('Access denied');
    }

    return this.taskModel.findByIdAndDelete(taskId);
  }
}

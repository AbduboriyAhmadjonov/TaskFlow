import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Board, BoardDocument } from './board.schema';
import { CreateBoardDto } from './dto/create-board.dto';
import { UpdateBoardDto } from './dto/update-board.dto';
import { Task, TaskDocument } from '../tasks/task.schema';

@Injectable()
export class BoardsService {
  constructor(
    @InjectModel(Board.name) private readonly boardModel: Model<BoardDocument>,
    @InjectModel(Task.name) private readonly taskModel: Model<TaskDocument>,
  ) {}

  async create(userId: string, dto: CreateBoardDto) {
    return this.boardModel.create({
      title: dto.title,
      description: dto.description,
      dueDate: dto.dueDate,
      userId,
    });
  }

  async findAll(userId: string) {
    return this.boardModel.find({ userId });
  }

  async findOne(id: string, userId: string) {
    const board = await this.boardModel.findById(id);

    if (!board) {
      throw new NotFoundException('Board not found');
    }

    if (board.userId.toString() !== userId.toString()) {
      throw new ForbiddenException('Access denied');
    }

    return board;
  }

  async update(id: string, dto: UpdateBoardDto, userId: string) {
    await this.findOne(id, userId);

    const updatedBoard = await this.boardModel.findByIdAndUpdate(id, dto, {
      new: true,
    });

    if (!updatedBoard) {
      throw new NotFoundException('Board not found');
    }

    return updatedBoard;
  }

  async remove(id: string, userId: string) {
    await this.findOne(id, userId);

    await this.taskModel.deleteMany({ boardId: id });

    return this.boardModel.findByIdAndDelete(id);
  }
}

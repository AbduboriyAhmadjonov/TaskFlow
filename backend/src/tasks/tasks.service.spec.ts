import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { ForbiddenException, NotFoundException } from '@nestjs/common';

import { TasksService } from './tasks.service';
import { Task, TaskStatus } from './task.schema';
import { Board } from '../boards/board.schema';

const mockTaskModel = {
  create: jest.fn(),
  find: jest.fn().mockReturnThis(),
  skip: jest.fn().mockReturnThis(),
  limit: jest.fn(),
  findById: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  findByIdAndDelete: jest.fn(),
  countDocuments: jest.fn(),
};

const mockBoardModel = {
  findById: jest.fn(),
};

describe('TasksService', () => {
  let service: TasksService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TasksService,
        { provide: getModelToken(Task.name), useValue: mockTaskModel },
        { provide: getModelToken(Board.name), useValue: mockBoardModel },
      ],
    }).compile();

    service = module.get<TasksService>(TasksService);
    jest.clearAllMocks();
    // Reset chainable methods
    mockTaskModel.find.mockReturnThis();
    mockTaskModel.skip.mockReturnThis();
  });

  describe('create', () => {
    it('should create a task on a board owned by user', async () => {
      mockBoardModel.findById.mockResolvedValue({
        _id: 'board-id',
        userId: { toString: () => 'user-1' },
      });
      const task = { _id: 'task-id', title: 'New Task', boardId: 'board-id' };
      mockTaskModel.create.mockResolvedValue(task);

      const dto = { title: 'New Task', status: TaskStatus.TODO };
      const result = await service.create('board-id', dto, 'user-1');

      expect(result).toEqual(task);
      expect(mockTaskModel.create).toHaveBeenCalledWith({
        ...dto,
        boardId: 'board-id',
      });
    });

    it('should throw NotFoundException if board does not exist', async () => {
      mockBoardModel.findById.mockResolvedValue(null);

      await expect(
        service.create(
          'bad-id',
          { title: 'Task', status: TaskStatus.TODO },
          'user-1',
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException if user does not own the board', async () => {
      mockBoardModel.findById.mockResolvedValue({
        _id: 'board-id',
        userId: { toString: () => 'other-user' },
      });

      await expect(
        service.create(
          'board-id',
          { title: 'Task', status: TaskStatus.TODO },
          'user-1',
        ),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('findByBoard', () => {
    it('should return paginated tasks for a board', async () => {
      mockBoardModel.findById.mockResolvedValue({
        _id: 'board-id',
        userId: { toString: () => 'user-1' },
      });
      const tasks = [{ _id: 't1', title: 'Task 1' }];
      mockTaskModel.limit.mockResolvedValue(tasks);
      mockTaskModel.countDocuments.mockResolvedValue(1);

      const result = await service.findByBoard('board-id', 'user-1', 1, 50);

      expect(result.data).toEqual(tasks);
      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
    });
  });

  describe('update', () => {
    it('should update a task', async () => {
      mockTaskModel.findById.mockResolvedValue({
        _id: 'task-id',
        boardId: 'board-id',
      });
      mockBoardModel.findById.mockResolvedValue({
        _id: 'board-id',
        userId: { toString: () => 'user-1' },
      });
      const updated = {
        _id: 'task-id',
        title: 'Updated',
        status: TaskStatus.DONE,
      };
      mockTaskModel.findByIdAndUpdate.mockResolvedValue(updated);

      const result = await service.update(
        'task-id',
        { status: TaskStatus.DONE },
        'user-1',
      );

      expect(result).toEqual(updated);
    });

    it('should throw NotFoundException if task does not exist', async () => {
      mockTaskModel.findById.mockResolvedValue(null);

      await expect(
        service.update('bad-id', { status: TaskStatus.DONE }, 'user-1'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('should delete a task', async () => {
      mockTaskModel.findById.mockResolvedValue({
        _id: 'task-id',
        boardId: 'board-id',
      });
      mockBoardModel.findById.mockResolvedValue({
        _id: 'board-id',
        userId: { toString: () => 'user-1' },
      });
      mockTaskModel.findByIdAndDelete.mockResolvedValue({ _id: 'task-id' });

      const result = await service.remove('task-id', 'user-1');

      expect(result).toEqual({ _id: 'task-id' });
    });
  });
});

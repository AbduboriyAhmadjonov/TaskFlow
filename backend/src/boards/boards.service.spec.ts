import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { ForbiddenException, NotFoundException } from '@nestjs/common';

import { BoardsService } from './boards.service';
import { Board } from './board.schema';
import { Task } from '../tasks/task.schema';

const mockBoardModel = {
  create: jest.fn(),
  find: jest.fn(),
  findById: jest.fn(),
  findByIdAndUpdate: jest.fn(),
  findByIdAndDelete: jest.fn(),
};

const mockTaskModel = {
  deleteMany: jest.fn(),
};

describe('BoardsService', () => {
  let service: BoardsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BoardsService,
        { provide: getModelToken(Board.name), useValue: mockBoardModel },
        { provide: getModelToken(Task.name), useValue: mockTaskModel },
      ],
    }).compile();

    service = module.get<BoardsService>(BoardsService);
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a board', async () => {
      const board = { _id: 'board-id', title: 'Test Board', userId: 'user-1' };
      mockBoardModel.create.mockResolvedValue(board);

      const result = await service.create('user-1', { title: 'Test Board' });

      expect(result).toEqual(board);
      expect(mockBoardModel.create).toHaveBeenCalledWith({
        title: 'Test Board',
        description: undefined,
        dueDate: undefined,
        userId: 'user-1',
      });
    });
  });

  describe('findAll', () => {
    it('should return boards for a user', async () => {
      const boards = [{ _id: 'b1', title: 'Board 1', userId: 'user-1' }];
      mockBoardModel.find.mockResolvedValue(boards);

      const result = await service.findAll('user-1');

      expect(result).toEqual(boards);
      expect(mockBoardModel.find).toHaveBeenCalledWith({ userId: 'user-1' });
    });
  });

  describe('findOne', () => {
    it('should return a board by id', async () => {
      const board = { _id: 'board-id', title: 'Test', userId: 'user-1' };
      mockBoardModel.findById.mockResolvedValue(board);

      const result = await service.findOne('board-id', 'user-1');

      expect(result).toEqual(board);
    });

    it('should throw NotFoundException if board does not exist', async () => {
      mockBoardModel.findById.mockResolvedValue(null);

      await expect(service.findOne('bad-id', 'user-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException if user does not own the board', async () => {
      mockBoardModel.findById.mockResolvedValue({
        _id: 'board-id',
        userId: { toString: () => 'other-user' },
      });

      await expect(service.findOne('board-id', 'user-1')).rejects.toThrow(
        ForbiddenException,
      );
    });
  });

  describe('remove', () => {
    it('should delete board and its tasks', async () => {
      const board = {
        _id: 'board-id',
        userId: { toString: () => 'user-1' },
      };
      mockBoardModel.findById.mockResolvedValue(board);
      mockBoardModel.findByIdAndDelete.mockResolvedValue(board);
      mockTaskModel.deleteMany.mockResolvedValue({ deletedCount: 2 });

      await service.remove('board-id', 'user-1');

      expect(mockTaskModel.deleteMany).toHaveBeenCalledWith({
        boardId: 'board-id',
      });
      expect(mockBoardModel.findByIdAndDelete).toHaveBeenCalledWith('board-id');
    });
  });
});

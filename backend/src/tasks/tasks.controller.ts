import { Body, Controller, Delete, Get, Param, Post, Put, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { TasksService } from './tasks.service';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { CreateTaskDto } from './dto/create-task-dto.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

type AuthenticatedRequest = Request & {
  user: {
    sub: string;
  };
};

@UseGuards(JwtAuthGuard)
@Controller()
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post('boards/:boardId/tasks')
  create(
    @Param('boardId') boardId: string,
    @Body() dto: CreateTaskDto,
    @Req() req: AuthenticatedRequest,
  ) {
    console.log('body:', dto);
    console.log('userId:', req.user);
    return this.tasksService.create(boardId, dto, req.user.sub);
  }

  @Get('boards/:boardId/tasks')
  find(@Param('boardId') boardId: string, @Req() req: AuthenticatedRequest) {
    return this.tasksService.findByBoard(boardId, req.user.sub);
  }

  @Put('tasks/:id')
  update(@Param('id') id: string, @Body() dto: UpdateTaskDto, @Req() req: AuthenticatedRequest) {
    return this.tasksService.update(id, dto, req.user.sub);
  }

  @Delete('tasks/:id')
  remove(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return this.tasksService.remove(id, req.user.sub);
  }
}

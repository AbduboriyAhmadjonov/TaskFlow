import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';

/**
 * The ownership checks in BoardsService and TasksService are the only thing
 * standing between one account and another's data. The unit tests cover them
 * against mocked models; this exercises the same rules through the real HTTP
 * stack, guards and database.
 */
interface LoginBody {
  access_token: string;
  refresh_token: string;
}

interface BoardBody {
  _id: string;
  title: string;
}

interface TaskBody {
  _id: string;
  title: string;
}

interface TaskListBody {
  data: TaskBody[];
  total: number;
}

describe('Board and task ownership (e2e)', () => {
  let app: INestApplication<App>;
  let mongo: MongoMemoryServer;

  // Owner of the board, and a second account that should never reach it.
  let ownerToken: string;
  let intruderToken: string;
  let boardId: string;
  let taskId: string;

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();

    process.env.MONGO_URI = mongo.getUri();
    process.env.JWT_ACCESS_SECRET = 'test-access-secret';
    process.env.JWT_ACCESS_EXPIRATION = '900s';
    process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
    process.env.JWT_REFRESH_EXPIRATION = '7d';

    // Env is read when the module factories run during compile(), so setting
    // it above is enough even though AppModule is imported at the top.
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();

    const server = app.getHttpServer();

    const signUp = async (email: string) => {
      await request(server)
        .post('/auth/register')
        .send({ email, password: 'secret123' })
        .expect(201);

      const login = await request(server)
        .post('/auth/login')
        .send({ email, password: 'secret123' })
        .expect(201);

      return (login.body as LoginBody).access_token;
    };

    ownerToken = await signUp('owner@test.com');
    intruderToken = await signUp('intruder@test.com');

    const board = await request(server)
      .post('/boards')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ title: 'Owner board' })
      .expect(201);
    boardId = (board.body as BoardBody)._id;

    const task = await request(server)
      .post(`/boards/${boardId}/tasks`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ title: 'Owner task' })
      .expect(201);
    taskId = (task.body as TaskBody)._id;
  });

  afterAll(async () => {
    await app?.close();
    await mongoose.disconnect();
    await mongo?.stop();
  });

  const asIntruder = (req: request.Test) =>
    req.set('Authorization', `Bearer ${intruderToken}`);

  it('rejects unauthenticated requests', async () => {
    await request(app.getHttpServer()).get('/boards').expect(401);
  });

  it('lets the owner read their own board', async () => {
    const res = await request(app.getHttpServer())
      .get(`/boards/${boardId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    expect((res.body as BoardBody).title).toBe('Owner board');
  });

  it('hides other accounts boards from the listing', async () => {
    const res = await asIntruder(
      request(app.getHttpServer()).get('/boards'),
    ).expect(200);

    expect(res.body).toEqual([]);
  });

  it('forbids reading another account board', async () => {
    await asIntruder(
      request(app.getHttpServer()).get(`/boards/${boardId}`),
    ).expect(403);
  });

  it('forbids listing another account tasks', async () => {
    await asIntruder(
      request(app.getHttpServer()).get(`/boards/${boardId}/tasks`),
    ).expect(403);
  });

  it('forbids creating a task on another account board', async () => {
    await asIntruder(
      request(app.getHttpServer())
        .post(`/boards/${boardId}/tasks`)
        .send({ title: 'Injected' }),
    ).expect(403);
  });

  it('forbids updating another account task', async () => {
    await asIntruder(
      request(app.getHttpServer())
        .put(`/tasks/${taskId}`)
        .send({ title: 'Hijacked' }),
    ).expect(403);
  });

  it('forbids deleting another account task', async () => {
    await asIntruder(
      request(app.getHttpServer()).delete(`/tasks/${taskId}`),
    ).expect(403);
  });

  it('leaves the task untouched after the failed attempts', async () => {
    const res = await request(app.getHttpServer())
      .get(`/boards/${boardId}/tasks`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);

    const body = res.body as TaskListBody;
    expect(body.total).toBe(1);
    expect(body.data[0].title).toBe('Owner task');
  });

  it('answers 400 rather than 500 for a malformed id', async () => {
    await request(app.getHttpServer())
      .get('/boards/not-an-object-id')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(400);
  });

  it('rejects a body that fails validation', async () => {
    await request(app.getHttpServer())
      .post('/boards')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ title: 'no' })
      .expect(400);
  });
});

import { generateDummyUserData } from '@fhss-web-team/backend-utils';
import { appRouter } from '../../api.routes';
import { vi, describe, expect, it, beforeAll, afterAll } from 'vitest';
import { faker } from '@faker-js/faker';
import { prisma, TaskStatus, User } from '../../../../../prisma/client';

describe('Get tasks by user', () => {
  let requestingUser: User;
  let getTasksByUser: ReturnType<
    typeof appRouter.createCaller
  >['tasks']['getTasksByUser'];

  beforeAll(async () => {
    requestingUser = await prisma.user.create({
      data: generateDummyUserData({
        permissions: ['manage-tasks'],
      }),
    });
    getTasksByUser = appRouter.createCaller({ userId: requestingUser.id }).tasks
      .getTasksByUser;
  });

  afterAll(async () => {
    await prisma.user.delete({ where: { id: requestingUser.id } });
  });

  it('gets the tasks', async () => {
    const totalTasks = 5;
    const pageSize = 3;
    const tasks = await prisma.task.createManyAndReturn({
      data: Array.from({ length: totalTasks }, () => ({
        userId: requestingUser.id,
        title: faker.book.title(),
        description: faker.hacker.phrase(),
        status: faker.helpers.enumValue(TaskStatus),
        completedAt: faker.date.recent(),
        updatedAt: faker.date.recent(),
        createdAt: faker.date.past(),
      })),
    });
    try {
      const retrievedTasks = await getTasksByUser({
        pageSize: pageSize,
        pageOffset: 0,
      });

      expect(retrievedTasks).toBeDefined();
      expect(retrievedTasks).toHaveProperty('totalCount', totalTasks);
      expect(retrievedTasks.data.length).toBe(pageSize);
    } finally {
      await prisma.task.deleteMany({
        where: {
          id: {
            in: tasks.map(task => task.id),
          },
        },
      });
    }
  });

  it('erros on bad pagination', async () => {
    const pageSize = 3;
    const totalTasks = 5;
    const tasks = await prisma.task.createManyAndReturn({
      data: Array.from({ length: totalTasks }, () => ({
        userId: requestingUser.id,
        title: faker.book.title(),
        description: faker.hacker.phrase(),
        status: faker.helpers.enumValue(TaskStatus),
        completedAt: faker.date.recent(),
        updatedAt: faker.date.recent(),
        createdAt: faker.date.past(),
      })),
    });

    let error;
    try {
      await getTasksByUser({ pageSize: pageSize, pageOffset: totalTasks });
    } catch (err) {
      error = err;
    } finally {
      await prisma.task.deleteMany({
        where: { id: { in: tasks.map(task => task.id) } },
      });
    }

    expect(error).toHaveProperty('code', 'BAD_REQUEST');
  });

  it('returns empty if empty database', async () => {
    const result = await getTasksByUser({ pageSize: 10, pageOffset: 0 });

    expect(result).toHaveProperty('totalCount', 0);
    expect(result.data).length(0);
  });
});

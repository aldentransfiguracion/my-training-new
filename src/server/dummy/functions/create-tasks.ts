import { dummy } from '@fhss-web-team/backend-utils';
import z from 'zod/v4';
import { Prisma, prisma, TaskStatus } from '../../../../prisma/client';
import { faker } from '@faker-js/faker';

export const createTasks = dummy
  .name('Create tasks')
  .description('I am a dummy who forgot to update the description.')
  .input(z.object({ count: z.number().default(10) }))
  .handler(async data => {
    const users = await prisma.user.findMany();
    const tasks: Prisma.TaskCreateManyInput[] = users.flatMap(user =>
      Array.from({ length: data.count }, () => ({
        title: faker.book.title(),
        description: faker.lorem.sentences({ min: 0, max: 3 }),
        status: faker.helpers.arrayElement(Object.values(TaskStatus)),
        userId: user.id,
      }))
    );

    if (tasks.length === 0) {
      return 'Created 0 tasks';
    }

    const { count } = await prisma.task.createMany({
      data: tasks,
      skipDuplicates: true,
    });

    return `Created ${count} tasks`;
  });

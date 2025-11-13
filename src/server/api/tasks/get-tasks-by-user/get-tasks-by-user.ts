import { object, z } from 'zod/v4';
import { prisma, TaskStatus } from '../../../../../prisma/client';
import { authorizedProcedure } from '../../trpc';
import { TRPCError } from '@trpc/server';

const getTasksByUserInput = z.object({
  pageSize: z.number(),
  pageOffset: z.number(),
});

const getTasksByUserOutput = z.object({
  data: z.array(
    z.object({
      id: z.string(),
      createdAt: z.date(),
      updatedAt: z.date(),
      title: z.string(),
      description: z.string(),
      completedAt: z.date().nullable(),
      userId: z.string(),
      status: z.literal(Object.values(TaskStatus)),
    })
  ),
  totalCount: z.number(),
});

export const getTasksByUser = authorizedProcedure
  .meta({ requiredPermissions: ['manage-tasks'] })
  .input(getTasksByUserInput)
  .output(getTasksByUserOutput)
  .mutation(async opts => {
    const total = await prisma.task.count({
      where: {
        userId: opts.ctx.userId,
      },
    });

    if (opts.input.pageOffset && total <= opts.input.pageOffset) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: `Cannot paginate to item ${opts.input.pageOffset + 1}, as there are only ${total} items`,
      });
    }

    const tasks = await prisma.task.findMany({
      where: {
        userId: opts.ctx.userId,
      },
      orderBy: { createdAt: 'desc' },
      take: opts.input.pageSize,
      skip: opts.input.pageOffset,
    });

    return { data: tasks, totalCount: total };
  });

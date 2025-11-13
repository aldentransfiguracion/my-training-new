import { dummy } from '@fhss-web-team/backend-utils';
import { prisma } from '../../../../prisma/client';

export const deleteTasks = dummy
  .name('Delete tasks')
  .description('I am a dummy who forgot to update the description.')
  .handler(async () => {
    const { count } = await prisma.task.deleteMany();
    return `Deleted ${count} tasks`;
  });

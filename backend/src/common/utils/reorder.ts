import type { PrismaService } from '../../prisma/prisma.service.js';

interface SortableDelegate {
  update(args: { where: { id: number }; data: { sortOrder: number } }): unknown;
}

/** Saves a new order (`ids` in display order) for any model with `sortOrder`, in one transaction. */
export async function reorder(prisma: PrismaService, delegate: SortableDelegate, ids: number[]): Promise<void> {
  await prisma.$transaction(
    ids.map((id, index) => delegate.update({ where: { id }, data: { sortOrder: index } })) as never,
  );
}

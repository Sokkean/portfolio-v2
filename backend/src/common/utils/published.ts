import { ContentStatus } from '../../generated/prisma/client.js';

/**
 * Prisma `where` for publicly visible content (projects, posts): not deleted, published,
 * and publish date reached (scheduled items count once their time has come).
 */
export function publishedWhere() {
  return {
    deletedAt: null,
    status: { in: [ContentStatus.PUBLISHED, ContentStatus.SCHEDULED] },
    publishedAt: { lte: new Date() },
  };
}

/** Publish date to store when the status changes (keeps the first publish date). */
export function nextPublishedAt(status: ContentStatus, current: Date | null, scheduledAt?: Date): Date | null {
  if (status === ContentStatus.SCHEDULED) return scheduledAt ?? current;
  if (status === ContentStatus.PUBLISHED) return current ?? new Date();
  return current;
}

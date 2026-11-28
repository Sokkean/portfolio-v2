import { z } from 'zod';

export const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
  q: z.string().trim().max(100).optional(),
});
export type PaginationQuery = z.infer<typeof paginationQuery>;

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/** A list response: the transform interceptor sends it as `{ data, meta }` unchanged. */
export class Paginated<T> {
  constructor(
    readonly data: T[],
    readonly meta: PageMeta,
  ) {}
}

/** Any Prisma model delegate (its generic method signatures can't be expressed more precisely here). */
interface PageableDelegate {
  // oxlint-disable-next-line no-explicit-any
  findMany(args: any): Promise<unknown[]>;
  // oxlint-disable-next-line no-explicit-any
  count(args: any): Promise<number>;
}

/** Runs `findMany` + `count` for one page of any Prisma model. */
export async function paginate<TItem, TArgs extends { where?: unknown } = { where?: unknown }>(
  delegate: PageableDelegate,
  args: TArgs,
  { page, limit }: { page: number; limit: number },
): Promise<Paginated<TItem>> {
  const [items, total] = await Promise.all([
    delegate.findMany({ ...args, skip: (page - 1) * limit, take: limit }),
    delegate.count({ where: args.where }),
  ]);
  return new Paginated(items as TItem[], { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) });
}

/** Maps the items of a page, keeping `meta` (and the `Paginated` type the interceptor recognizes). */
export function mapPage<T, U>(page: Paginated<T>, fn: (item: T) => U): Paginated<U> {
  return new Paginated(page.data.map(fn), page.meta);
}

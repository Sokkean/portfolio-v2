import type { PrismaService } from '../../prisma/prisma.service.js';
import { reorder } from '../utils/reorder.js';
import type { RevalidateService } from './revalidate.service.js';

/** The subset of a Prisma delegate the simple CRUD features use. */
export interface CrudDelegate<T> {
  findMany(args?: object): Promise<T[]>;
  findUniqueOrThrow(args: { where: { id: number } }): Promise<T>;
  create(args: { data: never }): Promise<T>;
  update(args: { where: { id: number }; data: never }): Promise<T>;
  delete(args: { where: { id: number } }): Promise<T>;
  aggregate(args: { _max: { sortOrder: true } }): Promise<{ _max: { sortOrder: number | null } }>;
}

/**
 * Shared admin CRUD for simple, reorderable lists (skills, skill categories,
 * experiences, social links, ...): docs/architecture/reusable-code.md, "Base CRUD".
 * Missing ids become 404 and rows still in use become 409 through PrismaExceptionFilter.
 */
export abstract class SortableCrudService<T, TCreate extends object, TUpdate extends object> {
  protected readonly delegate: CrudDelegate<T>;

  /** `delegate` is the Prisma model, e.g. `prisma.skill`. */
  protected constructor(
    protected readonly prisma: PrismaService,
    protected readonly revalidate: RevalidateService,
    delegate: unknown,
  ) {
    this.delegate = delegate as CrudDelegate<T>;
  }

  list(args: object = {}): Promise<T[]> {
    return this.delegate.findMany({ orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }], ...args });
  }

  findOne(id: number): Promise<T> {
    return this.delegate.findUniqueOrThrow({ where: { id } });
  }

  async create(data: TCreate): Promise<T> {
    const { _max } = await this.delegate.aggregate({ _max: { sortOrder: true } });
    const row = await this.delegate.create({ data: { sortOrder: (_max.sortOrder ?? -1) + 1, ...data } as never });
    this.revalidate.all();
    return row;
  }

  async update(id: number, data: TUpdate): Promise<T> {
    const row = await this.delegate.update({ where: { id }, data: data as never });
    this.revalidate.all();
    return row;
  }

  async remove(id: number): Promise<void> {
    await this.delegate.delete({ where: { id } });
    this.revalidate.all();
  }

  async reorder(ids: number[]): Promise<void> {
    await reorder(this.prisma, this.delegate as never, ids);
    this.revalidate.all();
  }
}

import { PrismaPg } from '@prisma/adapter-pg';

/**
 * Prisma's PostgreSQL driver adapter for a DATABASE_URL. Supports `?schema=name`
 * (e.g. a `portfolio` schema inside an existing database): the driver itself ignores
 * that parameter, so it is passed to the adapter, which qualifies every query.
 */
export function createPgAdapter(databaseUrl: string): PrismaPg {
  const url = new URL(databaseUrl);
  const schema = url.searchParams.get('schema') ?? undefined;
  url.searchParams.delete('schema');
  return new PrismaPg({ connectionString: url.toString() }, schema ? { schema } : undefined);
}

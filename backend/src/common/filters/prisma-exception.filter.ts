import { type ArgumentsHost, Catch, ConflictException, type ExceptionFilter, Logger, NotFoundException } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Prisma } from '../../generated/prisma/client.js';

/**
 * Maps database errors to HTTP errors in one place, so services can update/delete
 * directly without "find first" checks:
 * - P2025 record not found → 404
 * - P2002 unique violation → 409
 * - P2003 foreign key (still used elsewhere) → 409
 */
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter extends BaseExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PrismaExceptionFilter.name);

  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    switch (exception.code) {
      case 'P2025':
        return super.catch(new NotFoundException('Not found'), host);
      case 'P2002': {
        const target = (exception.meta?.target as string[] | string | undefined) ?? 'value';
        return super.catch(new ConflictException(`${[target].flat().join(', ')} already exists`), host);
      }
      case 'P2003':
        return super.catch(new ConflictException('This item is still used by other records'), host);
      default:
        this.logger.error(exception);
        return super.catch(exception, host);
    }
  }
}

import { type CallHandler, type ExecutionContext, Injectable, type NestInterceptor, StreamableFile } from '@nestjs/common';
import { map, type Observable } from 'rxjs';
import { Paginated } from '../utils/paginate.js';

/** Standard success shape: `{ data }`, or `{ data, meta }` for lists. */
@Injectable()
export class TransformInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      map((value: unknown) => {
        if (value === undefined || value instanceof StreamableFile) return value;
        if (value instanceof Paginated) return { data: value.data, meta: value.meta };
        return { data: value };
      }),
    );
  }
}

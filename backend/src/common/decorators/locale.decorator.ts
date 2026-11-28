import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import type { Locale } from '../types/translatable.js';
import { localeQuery } from '../utils/schemas.js';

/** `?locale=en|km` (default `en`) for public endpoints. */
export const ReqLocale = createParamDecorator((_: unknown, ctx: ExecutionContext): Locale => {
  const req = ctx.switchToHttp().getRequest<Request>();
  return localeQuery.parse(req.query.locale);
});

import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { Throttle } from '@nestjs/throttler';
import type { Request } from 'express';
import { z } from 'zod';
import { RequireFeature } from '../../common/guards/feature.guard.js';
import { idParam } from '../../common/utils/schemas.js';
import { TurnstileService } from '../auth/turnstile.service.js';
import { type ContactBody, contactSchema, ContactService, inboxQuery, type InboxQuery, statusBody } from './contact.service.js';

@Public()
@RequireFeature('contact_form')
@Controller('public/contact')
export class ContactPublicController {
  constructor(
    private readonly contact: ContactService,
    private readonly turnstile: TurnstileService,
  ) {}

  @Post()
  @HttpCode(202)
  @Throttle({ default: { limit: 3, ttl: 600_000 } })
  async submit(@Body({ schema: contactSchema }) body: ContactBody, @Req() req: Request) {
    const ip = req.ip ?? 'unknown';
    await this.turnstile.assertHuman(body.turnstileToken, ip);
    await this.contact.submit(body, { ip, userAgent: req.get('user-agent') ?? 'unknown' });
    return { received: true };
  }
}

@Controller('admin/messages')
export class ContactAdminController {
  constructor(private readonly contact: ContactService) {}

  @Get()
  list(@Query({ schema: inboxQuery }) query: InboxQuery) {
    return this.contact.list(query);
  }

  @Get('unread-count')
  async unreadCount() {
    return { count: await this.contact.unreadCount() };
  }

  @Get(':id')
  open(@Param('id', { schema: idParam }) id: number) {
    return this.contact.open(id);
  }

  @Patch(':id/status')
  setStatus(@Param('id', { schema: idParam }) id: number, @Body({ schema: statusBody }) body: z.infer<typeof statusBody>) {
    return this.contact.setStatus(id, body.status);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', { schema: idParam }) id: number) {
    return this.contact.remove(id);
  }
}

import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { MessageStatus, type ContactMessage, type Prisma } from '../../generated/prisma/client.js';
import { AppConfig } from '../../config/app-config.service.js';
import { paginate, paginationQuery } from '../../common/utils/paginate.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { MailService } from '../mail/mail.service.js';
import { contactAutoReplyMail, newContactMessageMail } from '../mail/mail.templates.js';

const MAX_NOTIFY_ATTEMPTS = 3;

export const contactSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.email().max(200),
  subject: z.string().trim().max(150).optional(),
  message: z.string().trim().min(10, 'Message must be at least 10 characters').max(2000),
  /** Honeypot: hidden field, real visitors leave it empty. */
  website: z.string().max(200).optional(),
  turnstileToken: z.string().max(4096).optional(),
});
export type ContactBody = z.infer<typeof contactSchema>;

export const inboxQuery = paginationQuery.extend({ status: z.enum(MessageStatus).optional() });
export type InboxQuery = z.infer<typeof inboxQuery>;

export const statusBody = z.object({ status: z.enum(MessageStatus) });

/** docs/features/contact.md */
@Injectable()
export class ContactService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly config: AppConfig,
  ) {}

  async submit(body: ContactBody, meta: { ip: string; userAgent: string }): Promise<void> {
    const isSpam = Boolean(body.website);
    const message = await this.prisma.contactMessage.create({
      data: {
        name: body.name,
        email: body.email,
        subject: body.subject || null,
        message: body.message,
        status: isSpam ? MessageStatus.SPAM : MessageStatus.NEW,
        ip: meta.ip,
        userAgent: meta.userAgent.slice(0, 300),
      },
    });
    if (isSpam) return;
    await this.notify(message);
    if (this.config.get('CONTACT_AUTO_REPLY')) await this.autoReply(message);
  }

  list(query: InboxQuery) {
    return paginate<ContactMessage, Prisma.ContactMessageFindManyArgs>(
      this.prisma.contactMessage,
      {
        where: {
          ...(query.status ? { status: query.status } : { status: { not: MessageStatus.SPAM } }),
          ...(query.q && {
            OR: [
              { name: { contains: query.q, mode: 'insensitive' } },
              { email: { contains: query.q, mode: 'insensitive' } },
              { subject: { contains: query.q, mode: 'insensitive' } },
            ],
          }),
        },
        orderBy: { createdAt: 'desc' },
      },
      query,
    );
  }

  /** Opening a new message marks it as read. */
  async open(id: number) {
    const message = await this.prisma.contactMessage.findUniqueOrThrow({ where: { id } });
    if (message.status !== MessageStatus.NEW) return message;
    return this.prisma.contactMessage.update({ where: { id }, data: { status: MessageStatus.READ, readAt: new Date() } });
  }

  setStatus(id: number, status: MessageStatus) {
    return this.prisma.contactMessage.update({
      where: { id },
      data: { status, ...(status === MessageStatus.REPLIED && { repliedAt: new Date() }) },
    });
  }

  async remove(id: number) {
    await this.prisma.contactMessage.delete({ where: { id } });
  }

  unreadCount() {
    return this.prisma.contactMessage.count({ where: { status: MessageStatus.NEW } });
  }

  /** Cron: re-send notifications that failed. */
  async retryNotifications(): Promise<number> {
    const pending = await this.prisma.contactMessage.findMany({
      where: { status: { not: MessageStatus.SPAM }, notifiedAt: null, notifyAttempts: { lt: MAX_NOTIFY_ATTEMPTS } },
      take: 20,
    });
    for (const message of pending) await this.notify(message);
    return pending.length;
  }

  /** Cron: delete spam older than 30 days. */
  async purgeSpam(): Promise<number> {
    const { count } = await this.prisma.contactMessage.deleteMany({
      where: { status: MessageStatus.SPAM, createdAt: { lt: new Date(Date.now() - 30 * 24 * 3600_000) } },
    });
    return count;
  }

  private async notify(message: ContactMessage) {
    const admin = await this.adminEmail();
    if (!admin) return;
    const sent = await this.mail.trySend(newContactMessageMail(admin, message, this.config.get('APP_URL')));
    await this.prisma.contactMessage.update({
      where: { id: message.id },
      data: sent ? { notifiedAt: new Date() } : { notifyAttempts: { increment: 1 } },
    });
  }

  /** At most one auto-reply per address per 24 hours. */
  private async autoReply(message: ContactMessage) {
    const recent = await this.prisma.contactMessage.count({
      where: { email: message.email, id: { not: message.id }, createdAt: { gt: new Date(Date.now() - 24 * 3600_000) } },
    });
    if (recent > 0) return;
    const profile = await this.prisma.profile.findUnique({ where: { id: 1 }, select: { fullName: true } });
    await this.mail.trySend(contactAutoReplyMail(message.email, message.name, profile?.fullName ?? ''));
  }

  private async adminEmail(): Promise<string | null> {
    const configured = this.config.get('ADMIN_NOTIFY_EMAIL');
    if (configured) return configured;
    const admin = await this.prisma.user.findFirst({ select: { email: true }, orderBy: { id: 'asc' } });
    return admin?.email ?? null;
  }
}

import { Injectable, Logger } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';
import { Resend } from 'resend';
import { AppConfig } from '../../config/app-config.service.js';

export interface MailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}

/**
 * The only code that sends email: Resend in production, SMTP (Mailpit) in local
 * development, or the log when neither is configured.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly resend: Resend | null;
  private readonly smtp: Transporter | null;

  constructor(private readonly config: AppConfig) {
    const apiKey = config.get('RESEND_API_KEY');
    const smtpHost = config.get('SMTP_HOST');
    this.resend = apiKey ? new Resend(apiKey) : null;
    this.smtp = !apiKey && smtpHost ? createTransport({ host: smtpHost, port: config.get('SMTP_PORT') }) : null;
  }

  /** Throws when sending fails, so callers can record the failure and retry. */
  async send(message: MailMessage): Promise<void> {
    const from = this.config.get('MAIL_FROM');
    if (this.resend) {
      const { error } = await this.resend.emails.send({ from, ...message });
      if (error) throw new Error(`Resend: ${error.message}`);
      return;
    }
    if (this.smtp) {
      await this.smtp.sendMail({ from, ...message });
      return;
    }
    this.logger.log(`[mail not configured] To: ${message.to} | ${message.subject}\n${message.text}`);
  }

  /** Sends without throwing: for notifications that must never break the request. */
  async trySend(message: MailMessage): Promise<boolean> {
    try {
      await this.send(message);
      return true;
    } catch (error) {
      this.logger.warn(`Email to ${message.to} failed: ${String(error)}`);
      return false;
    }
  }
}

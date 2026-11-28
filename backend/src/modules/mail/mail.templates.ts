import type { MailMessage } from './mail.service.js';

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function layout(title: string, body: string): string {
  return `<!doctype html><html><body style="margin:0;background:#0f172a;font-family:Inter,Arial,sans-serif;color:#f1f5f9">
<div style="max-width:560px;margin:0 auto;padding:32px 24px">
<h2 style="margin:0 0 16px;color:#4f7cff">${escape(title)}</h2>
<div style="background:#111a2e;border:1px solid #1e293b;border-radius:12px;padding:20px;line-height:1.6">${body}</div>
</div></body></html>`;
}

export function newContactMessageMail(
  to: string,
  msg: { id: number; name: string; email: string; subject: string | null; message: string },
  appUrl: string,
): MailMessage {
  const subject = `New message: ${msg.subject ?? 'Contact form'}`;
  const link = `${appUrl}/admin/messages/${msg.id}`;
  return {
    to,
    replyTo: msg.email,
    subject,
    text: `From: ${msg.name} <${msg.email}>\nSubject: ${msg.subject ?? '-'}\n\n${msg.message}\n\nOpen in admin: ${link}`,
    html: layout(
      'New contact message',
      `<p><b>${escape(msg.name)}</b> &lt;${escape(msg.email)}&gt;</p>
<p><b>Subject:</b> ${escape(msg.subject ?? '-')}</p>
<p style="white-space:pre-wrap">${escape(msg.message)}</p>
<p><a href="${link}" style="color:#4f7cff">Open in admin</a> · reply to this email to answer directly.</p>`,
    ),
  };
}

export function contactAutoReplyMail(to: string, name: string, ownerName: string): MailMessage {
  return {
    to,
    subject: 'Thanks for your message',
    text: `Hi ${name},\n\nThanks for reaching out. I'll get back to you within 2 days.\n\n${ownerName}`,
    html: layout(
      'Thanks for your message',
      `<p>Hi ${escape(name)},</p><p>Thanks for reaching out. I'll get back to you within 2 days.</p><p>${escape(ownerName)}</p>`,
    ),
  };
}

export function newLoginMail(to: string, ip: string, userAgent: string, when: Date): MailMessage {
  return {
    to,
    subject: 'New sign-in to your portfolio admin',
    text: `A new sign-in to your admin panel.\nIP: ${ip}\nDevice: ${userAgent}\nTime: ${when.toISOString()}\n\nIf this wasn't you, change your password and sign out everywhere from the Account page.`,
    html: layout(
      'New sign-in',
      `<p>A new sign-in to your admin panel.</p><p>IP: ${escape(ip)}<br>Device: ${escape(userAgent)}<br>Time: ${when.toISOString()}</p>
<p>If this wasn't you, change your password and sign out everywhere from the Account page.</p>`,
    ),
  };
}


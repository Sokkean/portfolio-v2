# Feature: Contact & Messages Inbox

**Phase:** MVP
**Backend module:** `backend/src/modules/contact/`
**Admin pages:** `/admin/messages`, `/admin/messages/:id`
**Portal pages:** `/contact`, Contact section on Home

## Overview

Visitors send messages through a contact form; the admin reads and manages them in an inbox.

## Capabilities

| Actor | Can do |
|---|---|
| Visitor | Send a message (name, email, subject, message) |
| Admin | See inbox with unread badge, read, reply (opens email client), mark as replied, archive, mark spam, delete |

## Business Flow

```
Visitor fills form (name, email, subject, message)
  → Frontend validation → POST /api/public/contact
  → Backend: validate DTO, rate-limit, honeypot field check, verify Cloudflare Turnstile token
  → Save message with status = NEW
  → Email notification to admin (MVP, via MailService / Resend): name, email, subject,
    message preview, "Open in admin" link, Reply-To = visitor's email (reply straight from your mail app)
  → (optional) Auto-reply to visitor: "Thanks, I'll get back to you within 2 days"
  → Show success message (text managed in Portal Content)

Admin → /admin/messages → list (filter by status, search)
  → Open message           → status = READ
  → Reply (mailto: link)   → mark status = REPLIED, replied_at = now
  → Archive / Spam         → status = ARCHIVED / SPAM
```

**Status flow**
```
NEW → READ → REPLIED → ARCHIVED
  └──────────→ SPAM
```

## Business Rules

- Rate limit: 3 messages per 10 minutes per IP (`@nestjs/throttler`).
- Honeypot field filled → silently accept and mark as `SPAM`.
- Message length: 10–2000 characters; email must be valid.
- Store IP and user agent for spam investigation; delete spam older than 30 days automatically.
- Unread count is shown in the admin sidebar and dashboard.
- No email is sent for messages marked as spam.
- If the email fails, the message is still saved (inbox is the source of truth); sending is retried 3 times.
- Auto-reply is sent at most once per visitor email per 24 hours.

## Database

```
contact_messages (id, name, email, subject, message, service_id FK NULL, status,
                  ip, user_agent, read_at, replied_at, timestamps)
```

Enum `message_status`: `NEW`, `READ`, `REPLIED`, `ARCHIVED`, `SPAM`

## API

```
POST  /api/public/contact
GET   /api/admin/messages?status=&q=&page=     GET    /api/admin/messages/:id
PATCH /api/admin/messages/:id/status           DELETE /api/admin/messages/:id
GET   /api/admin/messages/unread-count
```

## Frontend

- Pages: `contact.vue`, `admin/messages/index.vue`, `admin/messages/[id].vue`
- Components: `PortalContactForm`, `sections/SectionContact`, `AdminUnreadBadge`
- Home section follows the section style (navigation-layout.md, "Section styles"): Cards = glass info card beside the form, Editorial = big email link and hairline detail rows beside the form, Compact = centered email button and socials above the form.

# Feature: Authentication (Single Admin)

**Phase:** MVP
**Backend module:** `backend/src/modules/auth/`
**Admin pages:** `/admin/login`, `/admin/account`
**Portal pages:** none

## Overview

There is **one admin account** (the portfolio owner). No roles, no permissions, no user management, **no 2FA**: if you are logged in, you can do everything in the admin panel. The admin signs in with email and password; the API issues a short-lived JWT access token and a long-lived refresh token stored in an httpOnly cookie. There is no public registration.

Because the password is the only factor, use a long, unique password (a password manager helps).

## Capabilities

| Actor | Can do |
|---|---|
| Visitor | Nothing (no account) |
| Admin | Log in, log out, stay signed in via refresh, change name / email / password, log out all devices, full access to every admin feature |

## Business Flow

**Login**
```
Admin → /admin/login → POST /api/auth/login {email, password}
  → Backend: find admin → PasswordHasher.verify (scrypt, timing-safe) → check locked_until
  → Issue Access Token (15 min, in response body)
         + Refresh Token (7 days, httpOnly Secure SameSite=Strict cookie, hashed in DB)
  → Nuxt stores access token in memory (Pinia)
  → Every admin API call: Authorization: Bearer <access>
  → On 401 → POST /api/auth/refresh (cookie) → new token pair (rotation) → retry request
  → On opening /admin → silent refresh restores the session
  → Logout → POST /api/auth/logout → revoke refresh token in DB, clear cookie
```

**Account settings** (`/admin/account`)
```
Admin → change name / email → PATCH /api/auth/account
Admin → change password (current + new) → PATCH /api/auth/change-password
  → All other sessions are revoked
Admin → "Sign out everywhere" → POST /api/auth/logout-all
```

**Forgot password / locked out**
```
On the server: cd backend && pnpm cli reset-password <new-password>
  → new password, account unlocked, all sessions signed out
```

## Business Rules

- Exactly **one** admin account, created by `prisma/seed.ts` from `.env` values (`ADMIN_EMAIL`, `ADMIN_PASSWORD`). The API has no endpoint to create or delete users.
- No roles, permissions or 2FA: every `/api/admin/*` route only requires a valid access token.
- Lock login for 15 minutes after 5 failed attempts in a row.
- Refresh token rotation: if an old (already used) refresh token is presented, revoke all sessions of that family.
- Password: minimum 8 characters, hashed with scrypt (`@nestjs/authentication` PasswordHasher); changing it revokes other sessions.
- An email is sent to the admin when a sign-in comes from a new IP.
- Login is rate-limited (10/min per IP) and can be protected by Cloudflare Turnstile.

## Database

```
users          (id, name, email UNIQUE, password_hash, failed_attempts, locked_until,
                last_login_at, last_login_ip, timestamps)                    -- one row only
refresh_tokens (id, user_id FK, token_hash UNIQUE, family_id, expires_at, used_at, revoked_at,
                user_agent, ip, created_at)
```

## API

```
POST  /api/auth/login             POST /api/auth/refresh
POST  /api/auth/logout            POST /api/auth/logout-all
GET   /api/auth/me                PATCH /api/auth/account
PATCH /api/auth/change-password
```

## Frontend

- Pages: `admin/login.vue` (layout `auth`), `admin/account.vue`
- Login page: split screen. Left (desktop only): brand panel with name + photo from Profile, particle network and a short list of what the admin manages. Right: "Welcome back" form with email, password (show/hide toggle, Caps Lock hint), a clear error box, and the `pnpm cli reset-password` hint. No glass (admin rule).
- Topbar profile menu (`AdminUserMenu`): click the name/email to open account details (last sign-in) and links to Account & password, Edit profile, Site settings, View site and Sign out. Closes on outside click, Escape and page change.
- Middleware: `admin.global.ts` (protects `/admin/**`, restores the session, sends a signed-in admin away from the login page)
- Composables / stores: `useApi.ts`, `stores/auth.ts`

# Promax Jobs Uganda

A Uganda-focused jobs platform built with React, TypeScript, Vite, Supabase, and Firebase Hosting.

## Connected services

- **Supabase project:** `https://kmtdcwdtefvznlklkpfi.supabase.co`
- **Firebase project:** `promax-jobs-uganda-b2bc6`
- **Firebase Hosting URL:** `https://promax-jobs-uganda-b2bc6.web.app`
- **Support email:** `amuzahpromax@gmail.com`
- **WhatsApp:** `+256743938194`

## Local setup

Requirements: Node.js 22 or newer, Bun, and Firebase CLI.

```bash
bun install --frozen-lockfile
bun run lint
bun run build
```

Create a local `.env` only if you want to override the built-in public Supabase project configuration:

```dotenv
VITE_SUPABASE_URL=https://kmtdcwdtefvznlklkpfi.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_public_publishable_key
# Or use VITE_SUPABASE_ANON_KEY=your_real_legacy_anon_key
```

The project includes the verified public legacy anon key as a browser-safe fallback. A publishable or legacy anon key is designed for client-side use; **never put a Supabase secret or service_role key in frontend code, .env files committed to GitHub, or AI Studio client secrets**. Keep local `.env` files untracked.

## Firebase Hosting deployment

```bash
bun install --frozen-lockfile
bun run lint
bun run build
npm install -g firebase-tools
firebase login
firebase use promax-jobs-uganda-b2bc6
firebase deploy --only hosting
```

Firebase Hosting serves the Vite production output from `dist/`. The SPA rewrite is configured in `firebase.json`.

## Supabase Auth production configuration

In Supabase Dashboard → Authentication → URL Configuration:

- Set **Site URL** to `https://promax-jobs-uganda-b2bc6.web.app`.
- Add `https://promax-jobs-uganda-b2bc6.web.app/**` to the allowed Redirect URLs.
- If using a custom domain later, add its exact origin and redirect pattern too.

Google OAuth must be enabled in Supabase and configured with the Google OAuth client credentials in the Supabase Dashboard only. Never place the Google client secret in browser code.

Passkeys require HTTPS and Supabase WebAuthn settings whose relying-party domain matches the deployed hostname.

## Important email delivery limitation

This Supabase project was created after 3 June 2026. New Free-plan projects using Supabase's built-in SMTP cannot customize auth templates and the built-in sender is limited to authorized team addresses and low-volume testing. Before public registration, configure a custom SMTP provider (such as Resend, Brevo, Postmark, or SendGrid) in Supabase Auth. This is required for reliable signup verification and password-reset emails to ordinary users.

See:
- https://supabase.com/docs/guides/auth/auth-smtp
- https://supabase.com/docs/guides/auth/auth-email-templates

## Safety notes

- Keep Row Level Security enabled on all exposed Supabase tables.
- Keep candidate CV files in the private `candidate-cvs` bucket and use short-lived signed URLs.
- Never expose Supabase secret/service-role keys or Google OAuth client secrets in the frontend.
- Test signup, email verification, password recovery, Google OAuth, employer approval, job posting, applications, and private CV access before public launch.

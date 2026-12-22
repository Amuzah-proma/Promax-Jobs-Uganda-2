# PROMAX JOBS UGANDA — Supabase Auth Email Templates & External Setup

Use these templates in **Supabase Dashboard → Authentication → Email Templates** so every confirmation and password-recovery email contains a prominent **"Verify Email"** button that routes back to the live app and performs real server-side token verification via `supabase.auth.verifyOtp()`.

> **Important:** Never hardcode secret keys or disable email confirmation. Replace nothing in the `{{ ... }}` placeholders—Supabase fills them securely when sending the email.

---

## 1. Reset Password Template

**Subject:** `Verify your email to reset your Promax Jobs Uganda password`

```html
<div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff; color: #0f172a;">
  <h2 style="margin: 0 0 8px; color: #0a2240;">PROMAX JOBS <span style="color: #1565d8;">UGANDA</span></h2>
  <p style="margin: 0 0 20px; font-size: 13px; color: #475569;">Connecting Uganda to Jobs.</p>
  <h3 style="margin: 0 0 12px; color: #0a2240;">Reset Your Password</h3>
  <p style="font-size: 14px; line-height: 1.6; color: #334155;">
    We received a request to reset the password for your Promax Jobs Uganda account.
    Tap the button below to verify your email address and choose a new password.
  </p>
  <p style="margin: 24px 0; text-align: center;">
    <a href="{{ .SiteURL }}/?token_hash={{ .TokenHash }}&type=recovery"
       style="display: inline-block; padding: 14px 28px; background: #1565d8; color: #ffffff; text-decoration: none; font-weight: bold; font-size: 15px; border-radius: 8px;">
      Verify Email
    </a>
  </p>
  <p style="font-size: 12px; line-height: 1.5; color: #64748b;">
    This verification link expires shortly and can only be used once. If you did not request a password reset, you can safely ignore this email.
  </p>
</div>
```

---

## 2. Confirm Signup Template

**Subject:** `Verify your email for Promax Jobs Uganda`

```html
<div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff; color: #0f172a;">
  <h2 style="margin: 0 0 8px; color: #0a2240;">PROMAX JOBS <span style="color: #1565d8;">UGANDA</span></h2>
  <p style="margin: 0 0 20px; font-size: 13px; color: #475569;">Connecting Uganda to Jobs.</p>
  <h3 style="margin: 0 0 12px; color: #0a2240;">Verify Your Email Address</h3>
  <p style="font-size: 14px; line-height: 1.6; color: #334155;">
    Thank you for creating an account on Promax Jobs Uganda. Tap the button below to verify your email address before signing in.
  </p>
  <p style="margin: 24px 0; text-align: center;">
    <a href="{{ .SiteURL }}/?token_hash={{ .TokenHash }}&type=signup"
       style="display: inline-block; padding: 14px 28px; background: #047857; color: #ffffff; text-decoration: none; font-weight: bold; font-size: 15px; border-radius: 8px;">
      Verify Email
    </a>
  </p>
  <p style="font-size: 12px; line-height: 1.5; color: #64748b;">
    If you did not sign up for Promax Jobs Uganda, you can safely ignore this message.
  </p>
</div>
```

---

## 3. Supabase Dashboard Checklist

> **Production email warning:** This Supabase project was created after 3 June 2026. On the Free plan, Supabase's built-in email sender restricts delivery to authorized team addresses and is not suitable for public signups. Configure a custom SMTP provider (for example Resend, Brevo, Postmark, or SendGrid) before inviting the public. New Free projects also need custom SMTP or the Send Email hook to edit branded auth templates. See the current Supabase email guidance: https://supabase.com/docs/guides/auth/auth-smtp and https://supabase.com/docs/guides/auth/auth-email-templates.

1. **Environment Variables (AI Studio Secrets)**
   - `VITE_SUPABASE_URL=https://kmtdcwdtefvznlklkpfi.supabase.co`
   - `VITE_SUPABASE_PUBLISHABLE_KEY=<your public publishable key>` (never use `service_role` or `sb_secret_`)

2. **URL Configuration** (`Authentication → URL Configuration`)
   - **Site URL**: `https://promax-jobs-uganda-b2bc6.web.app` (or your production custom domain)
   - **Redirect URLs** (add all that you use):
     - `https://promax-jobs-uganda-b2bc6.web.app/**`
     - `https://ais-pre-lvqbcpxcgv6a4h7unvv6od-21691846764.europe-west1.run.app/**`
     - Your custom production domain with `/**`

3. **Google OAuth** (`Authentication → Providers → Google`)
   - In **Google Cloud Console → APIs & Services → Credentials**, create an OAuth 2.0 Web Application Client.
   - Add Authorized redirect URI:
     `https://kmtdcwdtefvznlklkpfi.supabase.co/auth/v1/callback`
   - Paste the Google **Client ID** and **Client Secret** inside **Supabase Dashboard** only (never in frontend code).

4. **Passkeys (WebAuthn)** (`Authentication → Passkeys / WebAuthn`)
   - Enable Passkeys in Supabase Auth for your project.
   - Configure the **Relying Party (RP) ID / Origins** to match your deployed HTTPS domain (e.g. `ais-pre-lvqbcpxcgv6a4h7unvv6od-21691846764.europe-west1.run.app` or your custom domain).
   - Note: WebAuthn passkeys only work in a top-level HTTPS context (not inside cross-origin preview iframes or plain HTTP).

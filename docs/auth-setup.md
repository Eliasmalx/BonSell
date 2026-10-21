# Auth email setup (SMTP with Resend)

bon trato signs users in with **email + password** (`supabase.auth.signInWithPassword`
/ `signUp`). Email magic links (`resetPasswordForEmail`) are reserved for **password
recovery**: the user picks the magic link, the callback exchange emits
`PASSWORD_RECOVERY`, and the app asks for a new password before entering.

The built-in Supabase mailer is **not** usable in production: it only delivers to
addresses on the project's team and is capped at **2 emails per hour for the whole
project**. A custom SMTP provider is required.

These steps happen in the Resend and Supabase dashboards — no secrets belong in
this repository.

## 1. Resend

1. Create an account at <https://resend.com>.
2. Add and verify a sending (sub)domain, e.g. `auth.<domain>` (the app's domain, once chosen), by adding the
   DNS records Resend provides: **SPF**, **DKIM** and **DMARC**.
3. Create an API key. It is used as the SMTP password and must stay secret: keep
   it only in the Supabase dashboard, never in the app's `.env`.

## 2. Supabase — SMTP settings

Dashboard: **Authentication → Emails → SMTP Settings** (or the Management API
`PATCH /v1/projects/{ref}/config/auth`).

| Field       | Value                            |
| ----------- | -------------------------------- |
| Host        | `smtp.resend.com`                |
| Port        | `465` (SSL) or `587` (STARTTLS)  |
| Username    | `resend`                         |
| Password    | the Resend API key               |
| Sender name | `bon trato`                      |
| Sender email| `no-reply@auth.<domain>`         |

With a custom SMTP the "only pre-authorized addresses" restriction no longer
applies.

## 3. Supabase — rate limits

Dashboard: **Authentication → Rate Limits**.

- `Emails sent per hour` starts at **30** with a custom SMTP. Raise it to a value
  that fits your traffic (e.g. **200**).
- Keep the default 60-second per-user window between magic-link requests.

## 4. Supabase — redirect URLs

Dashboard: **Authentication → URL Configuration → Redirect URLs**. The client
sends `Linking.createURL('/callback')` as `emailRedirectTo` for password
recovery, which resolves to the `scheme` declared in `app.json` (`bonsell`):

- Production: `bonsell:///callback` — or a wildcard `bonsell://*`.
- Expo Go (dev): the `exp://…/--/callback` URL of your dev server.
- Web: `https://<your-domain>/callback`.

## 5. Email template (optional)

Dashboard: **Authentication → Email Templates → Reset Password**. Keep it short and
transactional (no marketing copy, few links) to protect deliverability. The email
OTP length is 6 (`supabase/config.toml`).

## Notes

- Keep auth mail on a dedicated subdomain, separate from any marketing mail.
- The client uses the **PKCE** flow (`flowType: 'pkce'` in `src/lib/supabase.ts`)
  so the callback screen can call `exchangeCodeForSession`.
- Never commit SMTP credentials or the Resend API key. The app only needs the
  public `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`.

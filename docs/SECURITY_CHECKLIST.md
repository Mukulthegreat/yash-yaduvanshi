# Production Security Checklist — Yash Yaduvanshi

- [x] **Private Digital Storage**: Paid PDFs & buyer watermarked copies are stored in `./storage/private` (outside `public/`) or private S3/R2 buckets (`STORAGE_PROVIDER=s3`). Public HTTP routes cannot browse paid files.
- [x] **Server-Side Payment Verification**: Order totals are recomputed strictly from PostgreSQL; Razorpay checkout signatures use HMAC-SHA256 + `crypto.timingSafeEqual`; webhooks verify `x-razorpay-signature` and `stripe-signature` against raw bodies.
- [x] **Idempotency & Replay Prevention**: Unique `orders.idempotency_key` and `webhook_events.event_id` prevent duplicate order fulfillment or double affiliate commissions.
- [x] **No Fake Payments / Reviews / Stats**: Paid orders cannot complete without cryptographic verification; reviews require an actual `PAID` entitlement and admin moderation; analytics compute strictly from real DB rows.
- [x] **Password & Session Security**: `crypto.scrypt` with 16-byte random per-user salts, `httpOnly` + `SameSite=Lax` + `Secure` (production) SHA-256 hashed sessions.
- [x] **CSRF & XSS Protections**: Origin/Host check on mutating API routes; HTML input sanitization in transactional emails; `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Strict-Transport-Security`.
- [x] **Rate Limiting**: Sliding-window rate limiting on login, registration, password reset, contact form, AI finder, checkout creation, and tokenized downloads.
- [x] **Download Enforcement**: Atomic DB counter check prevents race-condition bypass of `maxDownloads`; supports link expiration, access revocation, and per-page buyer watermarking.
- [x] **Path Traversal Protection**: `sanitizeStorageKey` rejects `..`, null bytes, and path escapes.

## Required Production Pre-Launch Actions
1. Set a strong 64+ hex char `SESSION_SECRET` and `CRON_SECRET` in production environment variables.
2. Change the seeded admin password (`SEED_ADMIN_PASSWORD`) immediately on first login.
3. Configure live `DATABASE_URL` (PostgreSQL with SSL) and `STORAGE_PROVIDER=s3` (Cloudflare R2 or AWS S3 private bucket) for multi-instance cloud hosting.
4. Set live `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and (for international USD) `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET`.
5. Configure `RESEND_API_KEY` and verify your sending domain (`yashyaduvanshi.com`).
6. Replace seeded `isDemo: true` sample books with final client manuscripts via `/admin` -> Books & PDF Vault.
7. Have legal counsel review the editable policy pages (`/refund-policy`, `/privacy-policy`, `/terms-and-conditions`, etc.) for DPDP Act & GST compliance.

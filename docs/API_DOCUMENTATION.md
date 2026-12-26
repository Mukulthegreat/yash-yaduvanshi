# API Documentation — Yash Yaduvanshi 3D Digital Bookstore

All APIs live under `/api/*`, validate inputs with `zod`, verify Origin on mutating browser requests, and enforce RBAC where required.

## Public Storefront & Catalog
- `GET /api/health` — Returns DB mode, storage mode, and configured integration booleans (no secrets).
- `GET /api/products?q=&category=&type=&sort=&limit=` — Filter and search published products.
- `GET /api/products/[slug]/sample` — Streams clipped sample PDF capped strictly at `previewPageLimit` pages.
- `POST /api/ai-finder` — Body: `{ query }`. Recommends exclusively real published products (uses Gemini when `GEMINI_API_KEY` is set, otherwise deterministic catalog matcher).
- `POST /api/coupons/validate` — Validates coupon code against subtotal, expiry, and usage limits.
- `POST /api/contact` — Saves contact ticket with rate-limiting and honeypot spam check.
- `POST /api/newsletter` & `GET /api/newsletter/unsubscribe?token=` — Subscribe / 1-click unsubscribe.
- `GET /api/media/[...path]` — Serves validated public cover images (`./storage/public`).

## Authentication
- `POST /api/auth/register` — Creates customer account (`scrypt` password hash + session cookie + verification email).
- `POST /api/auth/login` — Rate-limited credential check + session creation.
- `POST /api/auth/logout` — Destroys active session.
- `GET /api/auth/me` — Returns authenticated user summary & wishlist IDs.
- `POST /api/auth/verify-email` — Verifies token & links past verified guest orders.
- `POST /api/auth/forgot-password` & `POST /api/auth/reset-password` — Single-use 1-hour password reset flow.

## Checkout, Payments & Webhooks
- `POST /api/checkout/create-order` — Recomputes prices strictly from DB, enforces `idempotencyKey`, supports `RAZORPAY`, `STRIPE`, and `FREE` (strictly when server `totalMinor === 0`).
- `POST /api/payments/razorpay/verify` — Verifies Razorpay HMAC-SHA256 signature (`timingSafeEqual`) + payment status via Razorpay API, runs `fulfillPaidOrder`.
- `POST /api/webhooks/razorpay` — Verifies `x-razorpay-signature` against raw body, deduplicates via `webhook_events`, fulfills or refunds idempotently.
- `POST /api/webhooks/stripe` — Verifies `stripe-signature` via Stripe SDK, fulfills `checkout.session.completed`, handles `charge.refunded`.

## Digital Delivery, Gifts & Customer Operations
- `GET /api/download/entitlement/[id]` — Requires session owner/admin, valid signed order receipt, or gift token. Watermarks PDF with buyer email, order ID, and date; increments `downloadCount` atomically; logs download.
- `GET /api/download/token/[token]` — Tokenized email download link routing through the same watermark & limit engine.
- `GET|POST /api/gift/[token]` — Inspect and claim a gifted digital book into user library.
- `GET|POST /api/account/orders` — Customer order history, digital library entitlements, download logs, and refund request submission.
- `PATCH /api/account/profile` — Update profile/currency/preferences or change password.
- `POST|DELETE /api/account/wishlist` — Manage wishlist.
- `POST /api/reviews` — Verified purchaser review submission (queued as `PENDING`).
- `POST /api/affiliate/track` & `GET|POST /api/affiliate/apply` — Referral click tracking & affiliate dashboard.
- `POST /api/abandoned-carts` & `POST /api/cron/abandoned-carts` — Consent-checked recovery tracking & `CRON_SECRET` protected reminder dispatcher.

## Admin APIs (Strict `role === 'ADMIN'` Required)
- `GET /api/admin/overview` — Real revenue, monthly series, bestsellers, orders, entitlements, downloads, refunds, coupons, campaigns, affiliates, reviews, subscribers, contacts, CMS, email logs, and integration status.
- `POST|DELETE /api/admin/books` — Book CRUD + multipart upload for Private PDF (`ORIGINAL_PDF`), Sample PDF (`SAMPLE_PDF`), and Cover Image (`COVER_IMAGE`).
- `POST|DELETE /api/admin/categories` — Category CRUD and ordering.
- `POST /api/admin/orders` — Resend purchase emails, revoke/restore download access, approve/reject refunds.
- `POST /api/admin/marketing` — Create/toggle coupons & campaigns, moderate reviews, approve/suspend affiliates, suspend/activate customer accounts.
- `POST /api/admin/cms` — Edit CMS & legal policy pages, publish blog posts, update support ticket statuses.

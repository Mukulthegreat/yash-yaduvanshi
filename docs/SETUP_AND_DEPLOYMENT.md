# Setup & Production Deployment Guide — Yash Yaduvanshi

## 1. Local Setup
1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Apply database migrations & seed starter catalog + admin account:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```
   *(If `DATABASE_URL` is left blank locally, the app automatically runs real PostgreSQL via embedded `@electric-sql/pglite` at `./data/pgdata`. When `DATABASE_URL` starts with `postgresql://`, it connects to your PostgreSQL server via `node-postgres`.)*
4. Start development server:
   ```bash
   npm run dev
   ```
   Visit `http://localhost:3000`. Admin panel: `http://localhost:3000/admin`.

## 2. Production Hosting Recommendation
- **Compute / Frontend + API**: Railway, Render, Fly.io, or AWS ECS/EC2 (Node.js server runtime recommended over serverless if using local private disk, OR Vercel + S3/R2 when `STORAGE_PROVIDER="s3"`).
- **PostgreSQL**: Neon, Supabase, or AWS RDS (`DATABASE_URL="postgresql://...?sslmode=require"`).
- **Private PDF Storage**: Cloudflare R2 or AWS S3 private bucket (`STORAGE_PROVIDER="s3"`).
- **Payments**:
  - Razorpay Dashboard -> Webhooks -> Point to `https://yourdomain.com/api/webhooks/razorpay` for `payment.captured`, `order.paid`, `payment.failed`, `refund.processed`.
  - Stripe Dashboard (Optional International) -> Webhooks -> Point to `https://yourdomain.com/api/webhooks/stripe` for `checkout.session.completed`, `charge.refunded`.
- **Cron (Optional Abandoned Cart Recovery)**:
  Call `POST https://yourdomain.com/api/cron/abandoned-carts` hourly with header `Authorization: Bearer <CRON_SECRET>`.

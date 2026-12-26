# Yash Yaduvanshi — Premium 3D Digital Bookstore

A production-ready 3D e-commerce and digital publishing platform built with **Next.js (App Router)**, **React**, **TypeScript**, **Tailwind CSS**, **Three.js / React Three Fiber**, **Framer Motion**, **PostgreSQL (Drizzle ORM)**, **Razorpay + Stripe**, **Resend**, and **pdf-lib** personalized buyer watermarking.

## Key Capabilities
- **Immersive 3D Bookstore**: Interactive 3D hardcover book stage on the homepage and 360° 3D book inspector on product pages, with WebGL detection, CSS-3D fallback, and `prefers-reduced-motion` support.
- **25+ Complete Storefront, Customer, Auth, Legal & Admin Pages**.
- **INR (₹) & USD ($) Multi-Currency Support** with Razorpay (UPI, Cards, NetBanking) and optional international Stripe Checkout.
- **Server-Verified Payment Security**: Strict HMAC-SHA256 signature verification, webhook verification, idempotency keys, and replay protection.
- **Private Vault & Personalized PDF Watermarking**: Paid PDFs stored strictly outside `public/` (S3/R2 or local private vault) and watermarked per buyer (`email + order number + purchase date`) upon verified download.
- **Free Sample Preview Engine**: Extracts only configured preview pages (`previewPageLimit`), keeping paid pages inaccessible before purchase.
- **Catalog-Grounded AI Book Finder**, **Gift-an-E-Book**, **Multi-Book Bundles**, **Verified-Only Reviews**, **Affiliate Program**, **Coupons & Campaigns**, **Newsletter + Unsubscribe**, and **Full Admin CMS & Analytics Dashboard**.

## Quick Start
```bash
cp .env.example .env
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

## Documentation
- [Setup & Deployment Guide](docs/SETUP_AND_DEPLOYMENT.md)
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Security Checklist](docs/SECURITY_CHECKLIST.md)
- [Completed vs Pending Feature Report](docs/COMPLETED_VS_PENDING_REPORT.md)

import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { affiliates, campaigns, coupons, reviews, users } from "@/db/schema";
import { requireAdminUser } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/security";

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = (await req.json()) as {
    action:
      | "CREATE_COUPON"
      | "TOGGLE_COUPON"
      | "CREATE_CAMPAIGN"
      | "MODERATE_REVIEW"
      | "UPDATE_AFFILIATE"
      | "UPDATE_CUSTOMER_STATUS";
    code?: string;
    description?: string;
    discountType?: "PERCENT" | "FIXED_INR";
    discountValue?: number;
    minOrderInr?: number;
    couponId?: string;
    isActive?: boolean;
    title?: string;
    slug?: string;
    badgeText?: string;
    discountPercent?: number;
    endsAt?: string;
    reviewId?: string;
    moderationStatus?: "APPROVED" | "REJECTED";
    affiliateId?: string;
    affiliateStatus?: "APPROVED" | "SUSPENDED";
    commissionPercent?: number;
    userId?: string;
    userStatus?: "ACTIVE" | "SUSPENDED";
  };

  const db = await ensureDbReady();

  if (body.action === "CREATE_COUPON" && body.code && body.discountValue) {
    const created = await db
      .insert(coupons)
      .values({
        code: body.code.trim().toUpperCase(),
        description: body.description || `${body.code.toUpperCase()} discount`,
        discountType: body.discountType || "PERCENT",
        discountValue: Number(body.discountValue),
        minOrderInr: Number(body.minOrderInr || 0),
        isActive: true,
      })
      .returning();
    return NextResponse.json({ coupon: created[0] });
  }

  if (body.action === "TOGGLE_COUPON" && body.couponId) {
    await db
      .update(coupons)
      .set({ isActive: Boolean(body.isActive) })
      .where(eq(coupons.id, body.couponId));
    return NextResponse.json({ ok: true });
  }

  if (body.action === "CREATE_CAMPAIGN" && body.title && body.endsAt) {
    const slug =
      body.slug ||
      body.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
    const created = await db
      .insert(campaigns)
      .values({
        title: body.title,
        slug: `${slug}-${Date.now().toString().slice(-4)}`,
        badgeText: body.badgeText || "LIMITED TIME OFFER",
        description: body.description || body.title,
        discountPercent: Number(body.discountPercent || 15),
        startsAt: new Date(),
        endsAt: new Date(body.endsAt),
        isActive: true,
      })
      .returning();
    return NextResponse.json({ campaign: created[0] });
  }

  if (body.action === "MODERATE_REVIEW" && body.reviewId && body.moderationStatus) {
    await db
      .update(reviews)
      .set({ moderationStatus: body.moderationStatus, updatedAt: new Date() })
      .where(eq(reviews.id, body.reviewId));
    return NextResponse.json({ ok: true });
  }

  if (body.action === "UPDATE_AFFILIATE" && body.affiliateId) {
    await db
      .update(affiliates)
      .set({
        status: body.affiliateStatus ?? "APPROVED",
        commissionPercent: body.commissionPercent ?? 20,
      })
      .where(eq(affiliates.id, body.affiliateId));
    return NextResponse.json({ ok: true });
  }

  if (body.action === "UPDATE_CUSTOMER_STATUS" && body.userId && body.userStatus) {
    await db
      .update(users)
      .set({ status: body.userStatus, updatedAt: new Date() })
      .where(eq(users.id, body.userId));
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid marketing action" }, { status: 400 });
}

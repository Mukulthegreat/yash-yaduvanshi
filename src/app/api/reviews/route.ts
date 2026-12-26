import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { downloadEntitlements, orders, reviews } from "@/db/schema";
import { requireAuthenticatedUser } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/security";

const schema = z.object({
  productId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(3).max(120),
  comment: z.string().trim().min(10).max(1500),
});

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const user = await requireAuthenticatedUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to submit a verified review." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid review" },
        { status: 400 }
      );
    }

    const db = await ensureDbReady();

    // Strictly verify actual paid purchase ownership before allowing review
    const entitlementRows = await db
      .select({
        orderId: downloadEntitlements.orderId,
      })
      .from(downloadEntitlements)
      .innerJoin(orders, eq(downloadEntitlements.orderId, orders.id))
      .where(
        and(
          eq(downloadEntitlements.productId, parsed.data.productId),
          eq(orders.status, "PAID"),
          eq(downloadEntitlements.recipientEmail, user.email.toLowerCase())
        )
      )
      .limit(1);

    const verifiedPurchase = entitlementRows[0];
    if (!verifiedPurchase) {
      return NextResponse.json(
        {
          error:
            "Verified purchase required: only buyers who completed a verified order for this title can review it.",
        },
        { status: 403 }
      );
    }

    const existing = await db
      .select({ id: reviews.id })
      .from(reviews)
      .where(
        and(
          eq(reviews.userId, user.id),
          eq(reviews.productId, parsed.data.productId)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "You have already submitted a review for this edition." },
        { status: 409 }
      );
    }

    await db.insert(reviews).values({
      productId: parsed.data.productId,
      userId: user.id,
      orderId: verifiedPurchase.orderId,
      rating: parsed.data.rating,
      title: parsed.data.title,
      comment: parsed.data.comment,
      isVerifiedPurchase: true,
      moderationStatus: "PENDING",
    });

    return NextResponse.json({
      ok: true,
      message:
        "Thank you! Your verified review has been submitted for admin approval.",
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to save review." },
      { status: 500 }
    );
  }
}

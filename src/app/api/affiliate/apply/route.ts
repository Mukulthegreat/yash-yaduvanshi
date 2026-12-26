import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq, sql } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import {
  affiliateClicks,
  affiliateCommissions,
  affiliates,
} from "@/db/schema";
import { requireAuthenticatedUser } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/security";

const applySchema = z.object({
  referralCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{3,24}$/, "Code must be 3-24 alphanumeric characters"),
  payoutDetails: z.string().trim().min(5).max(300),
});

export async function GET() {
  const user = await requireAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = await ensureDbReady();
  const rows = await db
    .select()
    .from(affiliates)
    .where(eq(affiliates.userId, user.id))
    .limit(1);

  const aff = rows[0];
  if (!aff) {
    return NextResponse.json({ affiliate: null });
  }

  const [clicksCountRows, commissions] = await Promise.all([
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(affiliateClicks)
      .where(eq(affiliateClicks.affiliateId, aff.id)),
    db
      .select()
      .from(affiliateCommissions)
      .where(eq(affiliateCommissions.affiliateId, aff.id)),
  ]);

  return NextResponse.json({
    affiliate: aff,
    clicksCount: clicksCountRows[0]?.count ?? 0,
    commissions,
  });
}

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const user = await requireAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = applySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const db = await ensureDbReady();
    const existingUser = await db
      .select()
      .from(affiliates)
      .where(eq(affiliates.userId, user.id))
      .limit(1);
    if (existingUser.length > 0) {
      return NextResponse.json(
        { error: "You already have an affiliate profile." },
        { status: 409 }
      );
    }

    const codeTaken = await db
      .select()
      .from(affiliates)
      .where(eq(affiliates.referralCode, parsed.data.referralCode))
      .limit(1);
    if (codeTaken.length > 0) {
      return NextResponse.json(
        { error: "This referral code is already taken." },
        { status: 409 }
      );
    }

    const created = await db
      .insert(affiliates)
      .values({
        userId: user.id,
        referralCode: parsed.data.referralCode,
        commissionPercent: 20,
        payoutDetails: parsed.data.payoutDetails,
        status: "PENDING",
      })
      .returning();

    return NextResponse.json({
      affiliate: created[0],
      message: "Affiliate application submitted! Admin will review & approve shortly.",
    });
  } catch {
    return NextResponse.json(
      { error: "Could not submit affiliate application." },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { coupons } from "@/db/schema";

const schema = z.object({
  code: z.string().trim().min(2).max(40),
  subtotalInr: z.number().nonnegative(),
  currency: z.enum(["INR", "USD"]).default("INR"),
  subtotalMinor: z.number().nonnegative(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid coupon code." },
        { status: 400 }
      );
    }

    const db = await ensureDbReady();
    const code = parsed.data.code.toUpperCase();
    const rows = await db
      .select()
      .from(coupons)
      .where(eq(coupons.code, code))
      .limit(1);

    const coupon = rows[0];
    if (!coupon || !coupon.isActive) {
      return NextResponse.json(
        { error: "Invalid or inactive coupon code." },
        { status: 404 }
      );
    }

    const now = new Date();
    if (coupon.startsAt > now) {
      return NextResponse.json(
        { error: "This coupon is not active yet." },
        { status: 400 }
      );
    }
    if (coupon.expiresAt && coupon.expiresAt < now) {
      return NextResponse.json(
        { error: "This coupon has expired." },
        { status: 400 }
      );
    }
    if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
      return NextResponse.json(
        { error: "This coupon has reached its maximum usage limit." },
        { status: 400 }
      );
    }
    if (parsed.data.subtotalInr < coupon.minOrderInr) {
      return NextResponse.json(
        {
          error: `Minimum order value of ₹${coupon.minOrderInr} required for ${coupon.code}.`,
        },
        { status: 400 }
      );
    }

    let discountMinor = 0;
    if (coupon.discountType === "PERCENT") {
      discountMinor = Math.round(
        (parsed.data.subtotalMinor * coupon.discountValue) / 100
      );
    } else {
      // FIXED_INR converted proportionally if USD
      discountMinor =
        parsed.data.currency === "INR"
          ? coupon.discountValue * 100
          : Math.round((coupon.discountValue / 84) * 100);
    }

    discountMinor = Math.min(discountMinor, parsed.data.subtotalMinor);

    return NextResponse.json({
      valid: true,
      code: coupon.code,
      description: coupon.description,
      discountMinor,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not validate coupon." },
      { status: 500 }
    );
  }
}

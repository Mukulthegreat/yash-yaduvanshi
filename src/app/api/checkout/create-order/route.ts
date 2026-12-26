import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, inArray } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { bundles, coupons, orderItems, orders, products } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  getClientIp,
  getSessionSecret,
  signHmacSha256,
  verifyCsrfOrigin,
} from "@/lib/security";
import {
  createRazorpayGatewayOrder,
  isRazorpayConfigured,
} from "@/lib/payments/razorpay";
import {
  createStripeCheckoutSession,
  isStripeConfigured,
} from "@/lib/payments/stripe";
import { fulfillPaidOrder } from "@/lib/orders/fulfillment";

const checkoutSchema = z.object({
  items: z
    .array(
      z.object({
        kind: z.enum(["PRODUCT", "BUNDLE"]),
        id: z.string().uuid(),
      })
    )
    .min(1, "Cart cannot be empty")
    .max(30),
  customerName: z.string().trim().min(2).max(120),
  customerEmail: z.string().trim().email().max(160),
  customerPhone: z.string().trim().max(30).optional(),
  currency: z.enum(["INR", "USD"]).default("INR"),
  provider: z.enum(["RAZORPAY", "STRIPE", "FREE"]).default("RAZORPAY"),
  couponCode: z.string().trim().max(40).optional().nullable(),
  affiliateCode: z.string().trim().max(40).optional().nullable(),
  isGift: z.boolean().optional().default(false),
  giftRecipientEmail: z.string().trim().email().optional().nullable(),
  giftRecipientName: z.string().trim().max(120).optional().nullable(),
  giftMessage: z.string().trim().max(500).optional().nullable(),
  idempotencyKey: z.string().trim().min(8).max(120),
});

export function signOrderReceiptToken(orderNumber: string): string {
  return signHmacSha256(`receipt:${orderNumber}`, getSessionSecret());
}

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`checkout:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many checkout requests. Please try again in a minute." },
      { status: 429 }
    );
  }

  try {
    const rawBody = await req.json();
    const parsed = checkoutSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid checkout details" },
        { status: 400 }
      );
    }

    const input = parsed.data;
    if (input.isGift && !input.giftRecipientEmail) {
      return NextResponse.json(
        { error: "Gift recipient email is required when gifting a book." },
        { status: 400 }
      );
    }

    const db = await ensureDbReady();
    const currentUser = await getCurrentUser();

    // Check idempotency key first to avoid duplicate orders
    const existingOrder = await db
      .select()
      .from(orders)
      .where(eq(orders.idempotencyKey, input.idempotencyKey))
      .limit(1);

    if (existingOrder[0]) {
      const ord = existingOrder[0];
      return NextResponse.json({
        mode: ord.status === "PAID" ? "ALREADY_PAID" : ord.paymentGateway,
        orderId: ord.id,
        orderNumber: ord.orderNumber,
        razorpayOrderId: ord.gatewayOrderId,
        keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || null,
        amountMinor: ord.totalMinor,
        currency: ord.currency,
        receiptSig: signOrderReceiptToken(ord.orderNumber),
      });
    }

    // Resolve authentic catalog items and compute price strictly server-side
    const productIds = input.items
      .filter((i) => i.kind === "PRODUCT")
      .map((i) => i.id);
    const bundleIds = input.items
      .filter((i) => i.kind === "BUNDLE")
      .map((i) => i.id);

    const [productRows, bundleRows] = await Promise.all([
      productIds.length > 0
        ? db
            .select()
            .from(products)
            .where(
              and(inArray(products.id, productIds), eq(products.isPublished, true))
            )
        : Promise.resolve([]),
      bundleIds.length > 0
        ? db
            .select()
            .from(bundles)
            .where(
              and(inArray(bundles.id, bundleIds), eq(bundles.isPublished, true))
            )
        : Promise.resolve([]),
    ]);

    const productById = new Map(productRows.map((p) => [p.id, p]));
    const bundleById = new Map(bundleRows.map((b) => [b.id, b]));

    const lineItems: Array<{
      productId: string | null;
      bundleId: string | null;
      title: string;
      unitPriceMinor: number;
      unitPriceInr: number;
    }> = [];

    for (const item of input.items) {
      if (item.kind === "PRODUCT") {
        const p = productById.get(item.id);
        if (!p) {
          return NextResponse.json(
            { error: "One or more selected products are no longer available." },
            { status: 400 }
          );
        }
        lineItems.push({
          productId: p.id,
          bundleId: null,
          title: p.title,
          unitPriceMinor:
            input.currency === "USD" ? p.priceUsdCents : p.priceInr * 100,
          unitPriceInr: p.priceInr,
        });
      } else {
        const b = bundleById.get(item.id);
        if (!b) {
          return NextResponse.json(
            { error: "One or more selected bundles are unavailable." },
            { status: 400 }
          );
        }
        lineItems.push({
          productId: null,
          bundleId: b.id,
          title: b.title,
          unitPriceMinor:
            input.currency === "USD"
              ? b.bundlePriceUsdCents
              : b.bundlePriceInr * 100,
          unitPriceInr: b.bundlePriceInr,
        });
      }
    }

    const subtotalMinor = lineItems.reduce(
      (sum, li) => sum + li.unitPriceMinor,
      0
    );
    const subtotalInr = lineItems.reduce((sum, li) => sum + li.unitPriceInr, 0);

    // Server-side coupon check
    let discountMinor = 0;
    let appliedCouponCode: string | null = null;

    if (input.couponCode && input.couponCode.trim()) {
      const code = input.couponCode.trim().toUpperCase();
      const couponRows = await db
        .select()
        .from(coupons)
        .where(eq(coupons.code, code))
        .limit(1);
      const coupon = couponRows[0];
      const now = new Date();

      if (
        coupon &&
        coupon.isActive &&
        coupon.startsAt <= now &&
        (!coupon.expiresAt || coupon.expiresAt >= now) &&
        (coupon.maxUses === null || coupon.usedCount < coupon.maxUses) &&
        subtotalInr >= coupon.minOrderInr
      ) {
        appliedCouponCode = coupon.code;
        if (coupon.discountType === "PERCENT") {
          discountMinor = Math.round(
            (subtotalMinor * coupon.discountValue) / 100
          );
        } else {
          discountMinor =
            input.currency === "INR"
              ? coupon.discountValue * 100
              : Math.round((coupon.discountValue / 84) * 100);
        }
        discountMinor = Math.min(discountMinor, subtotalMinor);
      }
    }

    const totalMinor = Math.max(0, subtotalMinor - discountMinor);

    // Validate gateway availability BEFORE inserting paid order
    if (totalMinor > 0) {
      if (input.provider === "FREE") {
        return NextResponse.json(
          { error: "Paid orders require verified payment gateway checkout." },
          { status: 400 }
        );
      }
      if (input.provider === "RAZORPAY" && !isRazorpayConfigured()) {
        return NextResponse.json(
          {
            error:
              "Razorpay credentials are not configured yet. Please set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, and NEXT_PUBLIC_RAZORPAY_KEY_ID in .env.",
            configRequired: "RAZORPAY",
          },
          { status: 503 }
        );
      }
      if (input.provider === "STRIPE" && !isStripeConfigured()) {
        return NextResponse.json(
          {
            error:
              "Stripe international payment credentials are not configured yet. Set STRIPE_SECRET_KEY and NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY in .env.",
            configRequired: "STRIPE",
          },
          { status: 503 }
        );
      }
    }

    const orderNumber = `YY-${new Date().getFullYear()}-${Math.floor(
      100000 + Math.random() * 900000
    )}`;
    const gatewayUsed = totalMinor === 0 ? "FREE" : input.provider;

    const createdOrder = await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(orders)
        .values({
          orderNumber,
          userId: currentUser?.id ?? null,
          customerEmail: input.customerEmail.toLowerCase(),
          customerName: input.customerName,
          customerPhone: input.customerPhone ?? null,
          currency: input.currency,
          subtotalMinor,
          discountMinor,
          totalMinor,
          couponCode: appliedCouponCode,
          affiliateCode: input.affiliateCode?.toUpperCase() || null,
          paymentGateway: gatewayUsed,
          idempotencyKey: input.idempotencyKey,
          status: "PENDING",
          isGift: input.isGift,
          giftRecipientEmail: input.isGift
            ? input.giftRecipientEmail?.toLowerCase() ?? null
            : null,
          giftRecipientName: input.isGift
            ? input.giftRecipientName ?? null
            : null,
          giftMessage: input.isGift ? input.giftMessage ?? null : null,
        })
        .returning();

      const ord = inserted[0];
      for (const li of lineItems) {
        await tx.insert(orderItems).values({
          orderId: ord.id,
          productId: li.productId,
          bundleId: li.bundleId,
          itemTitle: li.title,
          unitPriceMinor: li.unitPriceMinor,
          quantity: 1,
        });
      }
      return ord;
    });

    const receiptSig = signOrderReceiptToken(createdOrder.orderNumber);

    // Genuinely free product/order (₹0 / $0)
    if (totalMinor === 0) {
      await fulfillPaidOrder({
        orderId: createdOrder.id,
        gatewayPaymentId: `FREE-${createdOrder.orderNumber}`,
      });
      return NextResponse.json({
        mode: "FREE",
        orderId: createdOrder.id,
        orderNumber: createdOrder.orderNumber,
        receiptSig,
      });
    }

    if (gatewayUsed === "RAZORPAY") {
      const rzOrder = await createRazorpayGatewayOrder({
        amountMinor: totalMinor,
        currency: input.currency,
        receipt: createdOrder.orderNumber,
        notes: {
          orderId: createdOrder.id,
          orderNumber: createdOrder.orderNumber,
        },
      });

      await db
        .update(orders)
        .set({ gatewayOrderId: rzOrder.id, updatedAt: new Date() })
        .where(eq(orders.id, createdOrder.id));

      return NextResponse.json({
        mode: "RAZORPAY",
        orderId: createdOrder.id,
        orderNumber: createdOrder.orderNumber,
        razorpayOrderId: rzOrder.id,
        keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amountMinor: totalMinor,
        currency: input.currency,
        receiptSig,
      });
    }

    // Stripe International Checkout
    const siteUrl = (
      process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
    ).replace(/\/$/, "");
    const stripeSession = await createStripeCheckoutSession({
      orderId: createdOrder.id,
      orderNumber: createdOrder.orderNumber,
      customerEmail: createdOrder.customerEmail,
      currency: input.currency,
      lineItems: lineItems.map((l) => ({
        title: l.title,
        unitAmountMinor: l.unitPriceMinor,
        quantity: 1,
      })),
      discountMinor,
      successUrl: `${siteUrl}/orders/${createdOrder.orderNumber}/confirmation?sig=${encodeURIComponent(receiptSig)}`,
      cancelUrl: `${siteUrl}/checkout?cancelled=1`,
    });

    await db
      .update(orders)
      .set({ gatewayOrderId: stripeSession.id, updatedAt: new Date() })
      .where(eq(orders.id, createdOrder.id));

    return NextResponse.json({
      mode: "STRIPE",
      orderId: createdOrder.id,
      orderNumber: createdOrder.orderNumber,
      checkoutUrl: stripeSession.url,
      receiptSig,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to initialize checkout",
      },
      { status: 500 }
    );
  }
}

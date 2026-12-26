import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import {
  downloadEntitlements,
  orderItems,
  orders,
  products,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { timingSafeCompareStrings } from "@/lib/security";
import { signOrderReceiptToken } from "@/app/api/checkout/create-order/route";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ orderNumber: string }> }
) {
  const { orderNumber } = await params;
  const db = await ensureDbReady();

  const orderRows = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, orderNumber))
    .limit(1);

  const order = orderRows[0];
  if (!order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const user = await getCurrentUser();
  const sig = req.nextUrl.searchParams.get("sig");

  const validSig =
    Boolean(sig) &&
    timingSafeCompareStrings(sig!, signOrderReceiptToken(order.orderNumber));

  const isOwner =
    Boolean(user) &&
    (order.userId === user!.id ||
      order.customerEmail.toLowerCase() === user!.email.toLowerCase() ||
      user!.role === "ADMIN");

  if (!validSig && !isOwner) {
    return NextResponse.json(
      { error: "Unauthorized to view this order confirmation." },
      { status: 403 }
    );
  }

  const [items, entitlements] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, order.id)),
    db
      .select({
        id: downloadEntitlements.id,
        productTitle: products.title,
        productSlug: products.slug,
        downloadCount: downloadEntitlements.downloadCount,
        maxDownloads: downloadEntitlements.maxDownloads,
        expiresAt: downloadEntitlements.expiresAt,
        isRevoked: downloadEntitlements.isRevoked,
      })
      .from(downloadEntitlements)
      .innerJoin(products, eq(downloadEntitlements.productId, products.id))
      .where(eq(downloadEntitlements.orderId, order.id)),
  ]);

  return NextResponse.json({
    order: {
      id: order.id,
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      currency: order.currency,
      subtotalMinor: order.subtotalMinor,
      discountMinor: order.discountMinor,
      totalMinor: order.totalMinor,
      couponCode: order.couponCode,
      paymentGateway: order.paymentGateway,
      status: order.status,
      isGift: order.isGift,
      giftRecipientEmail: order.giftRecipientEmail,
      paidAt: order.paidAt,
      createdAt: order.createdAt,
    },
    items,
    entitlements,
    receiptSig: signOrderReceiptToken(order.orderNumber),
  });
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { and, desc, eq, or } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import {
  downloadEntitlements,
  downloadLogs,
  orderItems,
  orders,
  products,
  refundRequests,
} from "@/db/schema";
import { requireAuthenticatedUser } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await requireAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = await ensureDbReady();
  const userOrders = await db
    .select()
    .from(orders)
    .where(
      or(
        eq(orders.userId, user.id),
        eq(orders.customerEmail, user.email.toLowerCase())
      )
    )
    .orderBy(desc(orders.createdAt));

  const entitlements = await db
    .select({
      id: downloadEntitlements.id,
      orderId: downloadEntitlements.orderId,
      orderNumber: orders.orderNumber,
      orderStatus: orders.status,
      paidAt: orders.paidAt,
      productId: products.id,
      productTitle: products.title,
      productSlug: products.slug,
      author: products.author,
      fileFormat: products.fileFormat,
      coverAccentColor: products.coverAccentColor,
      coverSecondaryColor: products.coverSecondaryColor,
      downloadCount: downloadEntitlements.downloadCount,
      maxDownloads: downloadEntitlements.maxDownloads,
      expiresAt: downloadEntitlements.expiresAt,
      isRevoked: downloadEntitlements.isRevoked,
      revokedReason: downloadEntitlements.revokedReason,
    })
    .from(downloadEntitlements)
    .innerJoin(orders, eq(downloadEntitlements.orderId, orders.id))
    .innerJoin(products, eq(downloadEntitlements.productId, products.id))
    .where(
      and(
        eq(orders.status, "PAID"),
        or(
          eq(downloadEntitlements.userId, user.id),
          eq(downloadEntitlements.recipientEmail, user.email.toLowerCase())
        )
      )
    )
    .orderBy(desc(downloadEntitlements.createdAt));

  const history = await db
    .select({
      id: downloadLogs.id,
      productTitle: products.title,
      deliveryMethod: downloadLogs.deliveryMethod,
      watermarkId: downloadLogs.watermarkId,
      downloadedAt: downloadLogs.downloadedAt,
    })
    .from(downloadLogs)
    .leftJoin(products, eq(downloadLogs.productId, products.id))
    .where(eq(downloadLogs.email, user.email.toLowerCase()))
    .orderBy(desc(downloadLogs.downloadedAt))
    .limit(50);

  const itemsByOrder = new Map<
    string,
    Array<{ id: string; itemTitle: string; unitPriceMinor: number }>
  >();
  for (const ord of userOrders) {
    const oItems = await db
      .select({
        id: orderItems.id,
        itemTitle: orderItems.itemTitle,
        unitPriceMinor: orderItems.unitPriceMinor,
      })
      .from(orderItems)
      .where(eq(orderItems.orderId, ord.id));
    itemsByOrder.set(ord.id, oItems);
  }

  const refunds = await db
    .select()
    .from(refundRequests)
    .where(eq(refundRequests.email, user.email.toLowerCase()))
    .orderBy(desc(refundRequests.createdAt));

  return NextResponse.json({
    orders: userOrders.map((o) => ({
      ...o,
      items: itemsByOrder.get(o.id) ?? [],
    })),
    entitlements,
    downloadHistory: history,
    refundRequests: refunds,
  });
}

const refundSchema = z.object({
  orderId: z.string().uuid(),
  reason: z.string().trim().min(10).max(1000),
});

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const user = await requireAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = refundSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid refund request" },
        { status: 400 }
      );
    }

    const db = await ensureDbReady();
    const ordRows = await db
      .select()
      .from(orders)
      .where(
        and(
          eq(orders.id, parsed.data.orderId),
          or(
            eq(orders.userId, user.id),
            eq(orders.customerEmail, user.email.toLowerCase())
          )
        )
      )
      .limit(1);

    if (!ordRows[0]) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    await db.insert(refundRequests).values({
      orderId: ordRows[0].id,
      userId: user.id,
      email: user.email.toLowerCase(),
      reason: parsed.data.reason,
      status: "PENDING",
    });

    return NextResponse.json({
      ok: true,
      message: "Refund request submitted and queued for admin review.",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to submit refund request." },
      { status: 500 }
    );
  }
}

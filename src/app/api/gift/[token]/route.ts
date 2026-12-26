import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { downloadEntitlements, orders, products } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const db = await ensureDbReady();

  const orderRows = await db
    .select()
    .from(orders)
    .where(eq(orders.giftClaimToken, token))
    .limit(1);

  const order = orderRows[0];
  if (!order || order.status !== "PAID" || !order.isGift) {
    return NextResponse.json(
      { error: "Gift link not found or not yet verified." },
      { status: 404 }
    );
  }

  const items = await db
    .select({
      entitlementId: downloadEntitlements.id,
      downloadCount: downloadEntitlements.downloadCount,
      maxDownloads: downloadEntitlements.maxDownloads,
      expiresAt: downloadEntitlements.expiresAt,
      isRevoked: downloadEntitlements.isRevoked,
      productTitle: products.title,
      productSlug: products.slug,
      author: products.author,
    })
    .from(downloadEntitlements)
    .innerJoin(products, eq(downloadEntitlements.productId, products.id))
    .where(eq(downloadEntitlements.orderId, order.id));

  return NextResponse.json({
    gift: {
      orderNumber: order.orderNumber,
      senderName: order.customerName,
      recipientName: order.giftRecipientName,
      recipientEmail: order.giftRecipientEmail,
      message: order.giftMessage,
      claimedAt: order.giftClaimedAt,
      items,
    },
  });
}

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to save this gift to your Digital Library." },
      { status: 401 }
    );
  }

  const db = await ensureDbReady();
  const orderRows = await db
    .select()
    .from(orders)
    .where(eq(orders.giftClaimToken, token))
    .limit(1);

  const order = orderRows[0];
  if (!order || order.status !== "PAID" || !order.isGift) {
    return NextResponse.json(
      { error: "Gift link invalid or order not paid." },
      { status: 404 }
    );
  }

  if (
    order.giftRecipientEmail &&
    order.giftRecipientEmail.toLowerCase() !== user.email.toLowerCase()
  ) {
    return NextResponse.json(
      {
        error: `This gift is addressed to ${order.giftRecipientEmail}. Sign in with that email to claim into your library, or use direct gift download below.`,
      },
      { status: 403 }
    );
  }

  await db.transaction(async (tx) => {
    await tx
      .update(orders)
      .set({ giftClaimedAt: new Date() })
      .where(eq(orders.id, order.id));

    await tx
      .update(downloadEntitlements)
      .set({ userId: user.id })
      .where(eq(downloadEntitlements.orderId, order.id));
  });

  return NextResponse.json({
    ok: true,
    message: "Gift saved to your Digital Library!",
  });
}

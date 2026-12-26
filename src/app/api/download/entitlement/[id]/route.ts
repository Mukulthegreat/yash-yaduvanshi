import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { downloadEntitlements, orders } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { getClientIp, timingSafeCompareStrings } from "@/lib/security";
import { signOrderReceiptToken } from "@/app/api/checkout/create-order/route";
import { serveProtectedWatermarkedDownload } from "@/lib/downloads/delivery";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = await ensureDbReady();

  const rows = await db
    .select({
      entitlement: downloadEntitlements,
      order: orders,
    })
    .from(downloadEntitlements)
    .innerJoin(orders, eq(downloadEntitlements.orderId, orders.id))
    .where(eq(downloadEntitlements.id, id))
    .limit(1);

  const row = rows[0];
  if (!row) {
    return NextResponse.json(
      { error: "Entitlement not found." },
      { status: 404 }
    );
  }

  const user = await getCurrentUser();
  const orderParam = req.nextUrl.searchParams.get("order");
  const sigParam = req.nextUrl.searchParams.get("sig");
  const giftTokenParam = req.nextUrl.searchParams.get("giftToken");

  const isOwnerUser =
    Boolean(user) &&
    (row.entitlement.userId === user!.id ||
      row.entitlement.recipientEmail.toLowerCase() ===
        user!.email.toLowerCase() ||
      user!.role === "ADMIN");

  const isValidOrderReceipt =
    Boolean(orderParam && sigParam) &&
    orderParam === row.order.orderNumber &&
    timingSafeCompareStrings(
      sigParam!,
      signOrderReceiptToken(row.order.orderNumber)
    );

  const isValidGiftClaim =
    Boolean(giftTokenParam && row.order.giftClaimToken) &&
    timingSafeCompareStrings(giftTokenParam!, row.order.giftClaimToken!);

  if (!isOwnerUser && !isValidOrderReceipt && !isValidGiftClaim) {
    return NextResponse.json(
      { error: "Unauthorized: only verified purchasers can download." },
      { status: 403 }
    );
  }

  return serveProtectedWatermarkedDownload({
    entitlementId: row.entitlement.id,
    deliveryMethod: isValidGiftClaim ? "GIFT_LINK" : "LIBRARY",
    ipAddress: getClientIp(req),
    userAgent: req.headers.get("user-agent") || "unknown",
  });
}

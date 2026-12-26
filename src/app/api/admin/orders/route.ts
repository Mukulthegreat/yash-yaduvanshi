import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import {
  downloadEntitlements,
  orders,
  products,
  refundRequests,
} from "@/db/schema";
import { requireAdminUser } from "@/lib/auth";
import { formatMinorPrice } from "@/lib/currency";
import {
  sendOrderConfirmationEmail,
  sendRefundUpdateEmail,
} from "@/lib/email";
import { generateSecureToken, sha256, verifyCsrfOrigin } from "@/lib/security";

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = (await req.json()) as {
    action: "RESEND_EMAIL" | "TOGGLE_REVOKE" | "RESOLVE_REFUND";
    orderId?: string;
    entitlementId?: string;
    revoke?: boolean;
    reason?: string;
    refundId?: string;
    refundStatus?: "APPROVED" | "REJECTED";
    adminNote?: string;
  };

  const db = await ensureDbReady();
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  ).replace(/\/$/, "");

  if (body.action === "RESEND_EMAIL" && body.orderId) {
    const ordRows = await db
      .select()
      .from(orders)
      .where(eq(orders.id, body.orderId))
      .limit(1);
    const ord = ordRows[0];
    if (!ord) return NextResponse.json({ error: "Order not found" }, { status: 404 });

    const ents = await db
      .select({
        id: downloadEntitlements.id,
        expiresAt: downloadEntitlements.expiresAt,
        productTitle: products.title,
      })
      .from(downloadEntitlements)
      .innerJoin(products, eq(downloadEntitlements.productId, products.id))
      .where(eq(downloadEntitlements.orderId, ord.id));

    const downloads = [];
    for (const ent of ents) {
      const freshToken = generateSecureToken(32);
      await db
        .update(downloadEntitlements)
        .set({ downloadTokenHash: sha256(freshToken), updatedAt: new Date() })
        .where(eq(downloadEntitlements.id, ent.id));
      downloads.push({
        title: ent.productTitle,
        downloadUrl: `${siteUrl}/api/download/token/${freshToken}`,
        expiresAt: ent.expiresAt,
      });
    }

    const emailResult = await sendOrderConfirmationEmail({
      to: ord.customerEmail,
      customerName: ord.customerName,
      orderNumber: ord.orderNumber,
      formattedTotal: formatMinorPrice(
        ord.totalMinor,
        ord.currency === "USD" ? "USD" : "INR"
      ),
      downloads,
    });

    return NextResponse.json({
      ok: true,
      message: `Email logged (${emailResult.status}).`,
    });
  }

  if (body.action === "TOGGLE_REVOKE" && body.entitlementId) {
    await db
      .update(downloadEntitlements)
      .set({
        isRevoked: Boolean(body.revoke),
        revokedReason: body.revoke ? body.reason || "Revoked by Admin" : null,
        updatedAt: new Date(),
      })
      .where(eq(downloadEntitlements.id, body.entitlementId));
    return NextResponse.json({ ok: true });
  }

  if (body.action === "RESOLVE_REFUND" && body.refundId && body.refundStatus) {
    const refRows = await db
      .select()
      .from(refundRequests)
      .where(eq(refundRequests.id, body.refundId))
      .limit(1);
    const ref = refRows[0];
    if (!ref) return NextResponse.json({ error: "Refund not found" }, { status: 404 });

    const ordRows = await db
      .select()
      .from(orders)
      .where(eq(orders.id, ref.orderId))
      .limit(1);

    await db.transaction(async (tx) => {
      await tx
        .update(refundRequests)
        .set({
          status: body.refundStatus!,
          adminNote: body.adminNote ?? null,
          resolvedAt: new Date(),
        })
        .where(eq(refundRequests.id, ref.id));

      if (body.refundStatus === "APPROVED" && ordRows[0]) {
        await tx
          .update(orders)
          .set({ status: "REFUNDED", updatedAt: new Date() })
          .where(eq(orders.id, ordRows[0].id));
        await tx
          .update(downloadEntitlements)
          .set({
            isRevoked: true,
            revokedReason: "Order refunded",
            updatedAt: new Date(),
          })
          .where(eq(downloadEntitlements.orderId, ordRows[0].id));
      }
    });

    if (ordRows[0]) {
      await sendRefundUpdateEmail({
        to: ref.email,
        orderNumber: ordRows[0].orderNumber,
        status: body.refundStatus,
        adminNote: body.adminNote,
      });
    }

    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}

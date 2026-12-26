import { NextResponse } from "next/server";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import {
  downloadEntitlements,
  downloadLogs,
  orders,
  products,
} from "@/db/schema";
import { getObjectBytes, putObjectBytes } from "@/lib/storage";
import { watermarkPdfForBuyer } from "@/lib/pdf-watermark";
import { hashIp } from "@/lib/security";

export async function serveProtectedWatermarkedDownload(opts: {
  entitlementId: string;
  deliveryMethod: "LIBRARY" | "EMAIL_TOKEN" | "GIFT_LINK";
  ipAddress: string;
  userAgent: string;
}): Promise<NextResponse> {
  const db = await ensureDbReady();
  const now = new Date();

  const rows = await db
    .select({
      entitlement: downloadEntitlements,
      order: orders,
      product: products,
    })
    .from(downloadEntitlements)
    .innerJoin(orders, eq(downloadEntitlements.orderId, orders.id))
    .innerJoin(products, eq(downloadEntitlements.productId, products.id))
    .where(eq(downloadEntitlements.id, opts.entitlementId))
    .limit(1);

  const row = rows[0];
  if (!row) {
    return NextResponse.json(
      { error: "Download entitlement not found." },
      { status: 404 }
    );
  }

  const { entitlement, order, product } = row;

  if (order.status !== "PAID") {
    return NextResponse.json(
      { error: "Download unavailable: order payment is not verified." },
      { status: 403 }
    );
  }
  if (entitlement.isRevoked) {
    return NextResponse.json(
      {
        error:
          entitlement.revokedReason ||
          "Download access for this order has been revoked.",
      },
      { status: 403 }
    );
  }
  if (entitlement.expiresAt <= now) {
    return NextResponse.json(
      { error: "This download link has expired." },
      { status: 410 }
    );
  }
  if (entitlement.downloadCount >= entitlement.maxDownloads) {
    return NextResponse.json(
      {
        error: `Maximum download limit (${entitlement.maxDownloads}) reached for this order.`,
      },
      { status: 429 }
    );
  }

  // Generate or load personalized watermarked PDF from private vault
  let finalPdfBytes: Buffer | Uint8Array | null = null;
  let watermarkKey = entitlement.watermarkedKey;

  if (watermarkKey) {
    finalPdfBytes = await getObjectBytes({
      visibility: "private",
      key: watermarkKey,
    });
  }

  if (!finalPdfBytes) {
    if (!product.privatePdfKey) {
      return NextResponse.json(
        { error: "Digital manuscript file is not yet attached." },
        { status: 404 }
      );
    }
    const originalBytes = await getObjectBytes({
      visibility: "private",
      key: product.privatePdfKey,
    });
    if (!originalBytes) {
      return NextResponse.json(
        { error: "Protected source file missing from private storage." },
        { status: 404 }
      );
    }

    finalPdfBytes = await watermarkPdfForBuyer({
      originalPdfBytes: originalBytes,
      buyerEmail: entitlement.recipientEmail,
      orderNumber: order.orderNumber,
      purchaseDateIso: (order.paidAt ?? order.createdAt).toISOString(),
      productTitle: product.title,
    });

    watermarkKey = `watermarked/${order.orderNumber}/${product.slug}-${entitlement.id.slice(0, 8)}.pdf`;
    await putObjectBytes({
      visibility: "private",
      key: watermarkKey,
      body: finalPdfBytes,
      contentType: "application/pdf",
    });
  }

  // Atomic counter increment to prevent concurrent race condition bypass
  const updated = await db
    .update(downloadEntitlements)
    .set({
      downloadCount: sql`${downloadEntitlements.downloadCount} + 1`,
      watermarkedKey: watermarkKey,
      updatedAt: now,
    })
    .where(
      and(
        eq(downloadEntitlements.id, entitlement.id),
        eq(downloadEntitlements.isRevoked, false),
        gt(downloadEntitlements.expiresAt, now),
        lt(downloadEntitlements.downloadCount, downloadEntitlements.maxDownloads)
      )
    )
    .returning();

  if (updated.length === 0) {
    return NextResponse.json(
      { error: "Download limit reached or access revoked." },
      { status: 429 }
    );
  }

  const watermarkId = `${order.orderNumber}:${entitlement.recipientEmail}`;
  await db.insert(downloadLogs).values({
    entitlementId: entitlement.id,
    productId: product.id,
    userId: entitlement.userId,
    email: entitlement.recipientEmail,
    ipHash: hashIp(opts.ipAddress),
    userAgent: opts.userAgent.slice(0, 250),
    deliveryMethod: opts.deliveryMethod,
    watermarkId,
  });

  const safeFilename = `${product.slug}-licensed.pdf`;
  return new NextResponse(Buffer.from(finalPdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${safeFilename}"`,
      "Cache-Control": "no-store, no-cache, must-revalidate, private",
      "X-Robots-Tag": "noindex, nofollow",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

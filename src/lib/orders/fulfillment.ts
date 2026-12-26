import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import {
  abandonedCarts,
  affiliateCommissions,
  affiliates,
  bundleItems,
  coupons,
  downloadEntitlements,
  orderItems,
  orders,
  products,
} from "@/db/schema";
import { formatMinorPrice, SupportedCurrency } from "@/lib/currency";
import {
  sendGiftNotificationEmail,
  sendOrderConfirmationEmail,
} from "@/lib/email";
import { generateSecureToken, sha256 } from "@/lib/security";

export async function fulfillPaidOrder(opts: {
  orderId: string;
  gatewayPaymentId: string;
  gatewaySignature?: string;
}): Promise<{ alreadyPaid: boolean; orderNumber: string }> {
  const db = await ensureDbReady();
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
    /\/$/,
    ""
  );

  const emailPayload: {
    orderNumber: string;
    customerName: string;
    customerEmail: string;
    currency: SupportedCurrency;
    totalMinor: number;
    isGift: boolean;
    giftRecipientEmail: string | null;
    giftRecipientName: string | null;
    giftMessage: string | null;
    giftClaimToken: string | null;
    downloads: Array<{ title: string; downloadUrl: string; expiresAt: Date }>;
  } | null = await db.transaction(async (tx) => {
    const existingRows = await tx
      .select()
      .from(orders)
      .where(eq(orders.id, opts.orderId))
      .limit(1);

    const order = existingRows[0];
    if (!order) {
      throw new Error(`Order not found: ${opts.orderId}`);
    }
    if (order.status === "PAID") {
      return null;
    }

    const now = new Date();
    const giftClaimToken = order.isGift
      ? order.giftClaimToken || generateSecureToken(24)
      : null;

    const updated = await tx
      .update(orders)
      .set({
        status: "PAID",
        gatewayPaymentId: opts.gatewayPaymentId,
        gatewaySignature: opts.gatewaySignature ?? order.gatewaySignature,
        giftClaimToken,
        paidAt: now,
        updatedAt: now,
      })
      .where(and(eq(orders.id, order.id), eq(orders.status, "PENDING")))
      .returning();

    if (updated.length === 0) {
      // Concurrent request already fulfilled this order
      return null;
    }

    if (order.couponCode) {
      await tx
        .update(coupons)
        .set({ usedCount: sql`${coupons.usedCount} + 1` })
        .where(eq(coupons.code, order.couponCode.toUpperCase()));
    }

    const items = await tx
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));

    const bundleIds = items
      .map((i) => i.bundleId)
      .filter((id): id is string => Boolean(id));

    const bundleProductMap = new Map<string, string[]>();
    if (bundleIds.length > 0) {
      const bItems = await tx
        .select()
        .from(bundleItems)
        .where(inArray(bundleItems.bundleId, bundleIds));
      for (const bi of bItems) {
        const list = bundleProductMap.get(bi.bundleId) ?? [];
        list.push(bi.productId);
        bundleProductMap.set(bi.bundleId, list);
      }
    }

    const resolvedProductEntries: Array<{ productId: string; orderItemId: string }> = [];
    const seenProductIds = new Set<string>();

    for (const item of items) {
      if (item.productId && !seenProductIds.has(item.productId)) {
        seenProductIds.add(item.productId);
        resolvedProductEntries.push({
          productId: item.productId,
          orderItemId: item.id,
        });
      }
      if (item.bundleId) {
        const pIds = bundleProductMap.get(item.bundleId) ?? [];
        for (const pId of pIds) {
          if (!seenProductIds.has(pId)) {
            seenProductIds.add(pId);
            resolvedProductEntries.push({
              productId: pId,
              orderItemId: item.id,
            });
          }
        }
      }
    }

    const productIds = resolvedProductEntries.map((e) => e.productId);
    const productRows =
      productIds.length > 0
        ? await tx.select().from(products).where(inArray(products.id, productIds))
        : [];
    const productById = new Map(productRows.map((p) => [p.id, p]));

    const recipientEmail =
      order.isGift && order.giftRecipientEmail
        ? order.giftRecipientEmail.toLowerCase()
        : order.customerEmail.toLowerCase();

    const recipientUserId = order.isGift ? null : order.userId;

    const downloadsForEmail: Array<{
      title: string;
      downloadUrl: string;
      expiresAt: Date;
    }> = [];

    for (const entry of resolvedProductEntries) {
      const prod = productById.get(entry.productId);
      if (!prod) continue;

      const rawToken = generateSecureToken(32);
      const tokenHash = sha256(rawToken);
      const expiresAt = new Date(
        now.getTime() + prod.downloadExpiryDays * 24 * 60 * 60 * 1000
      );

      await tx.insert(downloadEntitlements).values({
        orderId: order.id,
        orderItemId: entry.orderItemId,
        userId: recipientUserId,
        recipientEmail,
        productId: prod.id,
        downloadTokenHash: tokenHash,
        downloadCount: 0,
        maxDownloads: prod.maxDownloads,
        expiresAt,
        isRevoked: false,
      });

      downloadsForEmail.push({
        title: prod.title,
        downloadUrl: `${siteUrl}/api/download/token/${rawToken}`,
        expiresAt,
      });
    }

    // Affiliate commission attribution
    if (order.affiliateCode && order.totalMinor > 0) {
      const affRows = await tx
        .select()
        .from(affiliates)
        .where(
          and(
            eq(affiliates.referralCode, order.affiliateCode.toUpperCase()),
            eq(affiliates.status, "APPROVED")
          )
        )
        .limit(1);
      const aff = affRows[0];
      if (aff && aff.userId !== order.userId) {
        const commissionMinor = Math.round(
          (order.totalMinor * aff.commissionPercent) / 100
        );
        if (commissionMinor > 0) {
          await tx
            .insert(affiliateCommissions)
            .values({
              affiliateId: aff.id,
              orderId: order.id,
              orderTotalMinor: order.totalMinor,
              currency: order.currency,
              commissionMinor,
              status: "APPROVED",
            })
            .onConflictDoNothing();
        }
      }
    }

    // Mark matching abandoned carts as recovered
    await tx
      .update(abandonedCarts)
      .set({ recoveredAt: now, updatedAt: now })
      .where(
        and(
          eq(abandonedCarts.email, order.customerEmail.toLowerCase()),
          isNull(abandonedCarts.recoveredAt)
        )
      );

    return {
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      currency: order.currency === "USD" ? "USD" : "INR",
      totalMinor: order.totalMinor,
      isGift: order.isGift,
      giftRecipientEmail: order.giftRecipientEmail,
      giftRecipientName: order.giftRecipientName,
      giftMessage: order.giftMessage,
      giftClaimToken,
      downloads: downloadsForEmail,
    };
  });

  if (!emailPayload) {
    const existing = await db
      .select({ orderNumber: orders.orderNumber })
      .from(orders)
      .where(eq(orders.id, opts.orderId))
      .limit(1);
    return {
      alreadyPaid: true,
      orderNumber: existing[0]?.orderNumber || "",
    };
  }

  const formattedTotal = formatMinorPrice(
    emailPayload.totalMinor,
    emailPayload.currency
  );

  await sendOrderConfirmationEmail({
    to: emailPayload.customerEmail,
    customerName: emailPayload.customerName,
    orderNumber: emailPayload.orderNumber,
    formattedTotal,
    downloads: emailPayload.isGift ? [] : emailPayload.downloads,
  });

  if (
    emailPayload.isGift &&
    emailPayload.giftRecipientEmail &&
    emailPayload.giftClaimToken
  ) {
    await sendGiftNotificationEmail({
      recipientEmail: emailPayload.giftRecipientEmail,
      recipientName: emailPayload.giftRecipientName || "Reader",
      senderName: emailPayload.customerName,
      giftMessage: emailPayload.giftMessage || "",
      orderNumber: emailPayload.orderNumber,
      claimUrl: `${siteUrl}/gift/${encodeURIComponent(emailPayload.giftClaimToken)}`,
      titles: emailPayload.downloads.map((d) => d.title),
    });
  }

  return {
    alreadyPaid: false,
    orderNumber: emailPayload.orderNumber,
  };
}

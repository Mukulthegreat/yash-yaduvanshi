import { describe, it, expect, beforeAll, afterAll } from "vitest";
import crypto from "node:crypto";
import { PDFDocument } from "pdf-lib";
import { eq } from "drizzle-orm";
import { ensureDbReady, getRawPgPool, getRawPglite } from "@/db";
import { runMigrations } from "@/db/migrate";
import { runSeed } from "@/db/seed";
import {
  downloadEntitlements,
  downloadLogs,
  orderItems,
  orders,
  products,
} from "@/db/schema";
import {
  hashPassword,
  verifyPassword,
  timingSafeCompareStrings,
} from "@/lib/security";
import { sanitizeStorageKey } from "@/lib/storage";
import {
  extractSamplePdfBytes,
  generateStarterPdfBook,
  watermarkPdfForBuyer,
} from "@/lib/pdf-watermark";
import {
  verifyRazorpayCheckoutSignature,
  verifyRazorpayWebhookSignature,
} from "@/lib/payments/razorpay";
import { findBooksForUserGoal } from "@/lib/ai-finder";
import { fulfillPaidOrder } from "@/lib/orders/fulfillment";
import { serveProtectedWatermarkedDownload } from "@/lib/downloads/delivery";

describe("Yash Yaduvanshi E-Commerce Security & Core Engine", () => {
  const createdOrderIds: string[] = [];

  beforeAll(async () => {
    await runMigrations();
    await runSeed();
  });

  afterAll(async () => {
    const db = await ensureDbReady();
    for (const orderId of createdOrderIds) {
      await db.delete(orders).where(eq(orders.id, orderId));
    }
    await getRawPglite()?.close();
    await getRawPgPool()?.end();
  });

  it("hashes and verifies passwords safely with scrypt", async () => {
    const hash = await hashPassword("SuperSecret!2026");
    expect(hash).toContain(":");
    expect(await verifyPassword("SuperSecret!2026", hash)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash)).toBe(false);
    expect(timingSafeCompareStrings("abc123", "abc123")).toBe(true);
    expect(timingSafeCompareStrings("abc123", "abc124")).toBe(false);
  });

  it("blocks path traversal in storage keys", () => {
    expect(() => sanitizeStorageKey("../../.env")).toThrow();
    expect(() => sanitizeStorageKey("/etc/passwd\0")).toThrow();
    expect(sanitizeStorageKey("pdfs/sample.pdf")).toBe("pdfs/sample.pdf");
  });

  it("clips sample PDFs strictly to previewPageLimit and applies buyer watermark to all pages", async () => {
    const fullPdf = await generateStarterPdfBook({
      title: "Test Security Book",
      subtitle: "Verification Subtitle",
      author: "Yash Yaduvanshi",
      categoryName: "Technology",
      chapters: ["Ch 1", "Ch 2", "Ch 3", "Ch 4"],
      description: "Testing PDF protection and watermarking.",
      isDemo: true,
    });
    const fullDoc = await PDFDocument.load(fullPdf);
    expect(fullDoc.getPageCount()).toBe(6);

    const sampleBytes = await extractSamplePdfBytes(fullPdf, 2);
    const sampleDoc = await PDFDocument.load(sampleBytes);
    expect(sampleDoc.getPageCount()).toBe(2);

    const watermarked = await watermarkPdfForBuyer({
      originalPdfBytes: fullPdf,
      buyerEmail: "buyer@example.com",
      orderNumber: "YY-2026-999001",
      purchaseDateIso: "2026-12-25T00:00:00.000Z",
      productTitle: "Test Security Book",
    });

    const wmDoc = await PDFDocument.load(watermarked);
    expect(wmDoc.getPageCount()).toBe(6);
    expect(wmDoc.getTitle()).toContain("buyer@example.com");
    expect(wmDoc.getSubject()).toContain("YY-2026-999001");
  });

  it("verifies Razorpay HMAC-SHA256 checkout & webhook signatures and rejects tampering", () => {
    const secret = "rzp_test_secret_123456";
    const orderId = "order_TestABC123";
    const paymentId = "pay_TestXYZ789";

    const validSig = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(
      verifyRazorpayCheckoutSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: validSig,
        keySecretOverride: secret,
      })
    ).toBe(true);

    expect(
      verifyRazorpayCheckoutSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: "pay_TAMPERED",
        razorpaySignature: validSig,
        keySecretOverride: secret,
      })
    ).toBe(false);

    const webhookBody = JSON.stringify({ event: "payment.captured" });
    const whSecret = "whsec_test_999";
    const validWhSig = crypto
      .createHmac("sha256", whSecret)
      .update(webhookBody)
      .digest("hex");

    expect(
      verifyRazorpayWebhookSignature(webhookBody, validWhSig, whSecret)
    ).toBe(true);
    expect(
      verifyRazorpayWebhookSignature(
        webhookBody + " ",
        validWhSig,
        whSecret
      )
    ).toBe(false);
  });

  it("AI Book Finder strictly recommends real products from PostgreSQL catalog", async () => {
    const db = await ensureDbReady();
    const realProducts = await db.select({ id: products.id }).from(products);
    const realIds = new Set(realProducts.map((p) => p.id));

    const result = await findBooksForUserGoal(
      "learn deep focus, typescript, and digital business"
    );
    expect(result.recommendations.length).toBeGreaterThan(0);
    for (const rec of result.recommendations) {
      expect(realIds.has(rec.product.id)).toBe(true);
    }
  });

  it("enforces idempotent order fulfillment, personalized watermarked download, and download limits", async () => {
    const db = await ensureDbReady();
    const prodRows = await db
      .select()
      .from(products)
      .where(eq(products.slug, "sovereign-focus-blueprint"))
      .limit(1);
    const prod = prodRows[0];
    expect(prod).toBeDefined();

    const orderNum = `YY-TEST-${Date.now()}`;
    const inserted = await db
      .insert(orders)
      .values({
        orderNumber: orderNum,
        customerEmail: "testbuyer@example.com",
        customerName: "Test Buyer",
        currency: "INR",
        subtotalMinor: 49900,
        discountMinor: 0,
        totalMinor: 49900,
        paymentGateway: "RAZORPAY",
        idempotencyKey: `idem-${Date.now()}`,
        status: "PENDING",
      })
      .returning();

    const testOrder = inserted[0];
    createdOrderIds.push(testOrder.id);

    await db.insert(orderItems).values({
      orderId: testOrder.id,
      productId: prod.id,
      itemTitle: prod.title,
      unitPriceMinor: 49900,
      quantity: 1,
    });

    // Fulfill twice -> must be idempotent
    const first = await fulfillPaidOrder({
      orderId: testOrder.id,
      gatewayPaymentId: "pay_verified_test_1",
    });
    const second = await fulfillPaidOrder({
      orderId: testOrder.id,
      gatewayPaymentId: "pay_verified_test_1",
    });

    expect(first.alreadyPaid).toBe(false);
    expect(second.alreadyPaid).toBe(true);

    const ents = await db
      .select()
      .from(downloadEntitlements)
      .where(eq(downloadEntitlements.orderId, testOrder.id));
    expect(ents.length).toBe(1);

    // Lower maxDownloads to 2 for limit test
    await db
      .update(downloadEntitlements)
      .set({ maxDownloads: 2 })
      .where(eq(downloadEntitlements.id, ents[0].id));

    const dl1 = await serveProtectedWatermarkedDownload({
      entitlementId: ents[0].id,
      deliveryMethod: "LIBRARY",
      ipAddress: "127.0.0.1",
      userAgent: "vitest",
    });
    expect(dl1.status).toBe(200);
    expect(dl1.headers.get("content-type")).toBe("application/pdf");

    const dl2 = await serveProtectedWatermarkedDownload({
      entitlementId: ents[0].id,
      deliveryMethod: "LIBRARY",
      ipAddress: "127.0.0.1",
      userAgent: "vitest",
    });
    expect(dl2.status).toBe(200);

    // Third attempt must be blocked (429)
    const dl3 = await serveProtectedWatermarkedDownload({
      entitlementId: ents[0].id,
      deliveryMethod: "LIBRARY",
      ipAddress: "127.0.0.1",
      userAgent: "vitest",
    });
    expect(dl3.status).toBe(429);

    // Check download logs were recorded
    const logs = await db
      .select()
      .from(downloadLogs)
      .where(eq(downloadLogs.entitlementId, ents[0].id));
    expect(logs.length).toBe(2);
    expect(logs[0].watermarkId).toContain("testbuyer@example.com");

    // Revoke access -> returns 403
    await db
      .update(downloadEntitlements)
      .set({ maxDownloads: 10, isRevoked: true, revokedReason: "Test revoke" })
      .where(eq(downloadEntitlements.id, ents[0].id));

    const dlRevoked = await serveProtectedWatermarkedDownload({
      entitlementId: ents[0].id,
      deliveryMethod: "LIBRARY",
      ipAddress: "127.0.0.1",
      userAgent: "vitest",
    });
    expect(dlRevoked.status).toBe(403);
  });
});

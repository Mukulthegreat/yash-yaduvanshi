import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { downloadEntitlements, orders, webhookEvents } from "@/db/schema";
import { verifyRazorpayWebhookSignature } from "@/lib/payments/razorpay";
import { fulfillPaidOrder } from "@/lib/orders/fulfillment";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const sig = req.headers.get("x-razorpay-signature");

    if (!verifyRazorpayWebhookSignature(rawBody, sig)) {
      return NextResponse.json(
        { error: "Invalid Razorpay webhook signature" },
        { status: 401 }
      );
    }

    const payload = JSON.parse(rawBody) as {
      event: string;
      payload?: {
        payment?: {
          entity?: {
            id: string;
            order_id?: string;
            status?: string;
          };
        };
        order?: {
          entity?: {
            id: string;
          };
        };
      };
    };

    const db = await ensureDbReady();
    const eventHeaderId =
      req.headers.get("x-razorpay-event-id") ||
      `${payload.event}:${payload.payload?.payment?.entity?.id || Date.now()}`;

    const insertedEvent = await db
      .insert(webhookEvents)
      .values({
        provider: "RAZORPAY",
        eventId: eventHeaderId,
        eventType: payload.event,
        payloadJson: payload as unknown as Record<string, unknown>,
      })
      .onConflictDoNothing()
      .returning();

    if (insertedEvent.length === 0) {
      return NextResponse.json({ ok: true, duplicate: true });
    }

    const gatewayOrderId =
      payload.payload?.payment?.entity?.order_id ||
      payload.payload?.order?.entity?.id;
    const paymentId = payload.payload?.payment?.entity?.id || "webhook";

    if (!gatewayOrderId) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const orderRows = await db
      .select()
      .from(orders)
      .where(eq(orders.gatewayOrderId, gatewayOrderId))
      .limit(1);
    const order = orderRows[0];
    if (!order) {
      return NextResponse.json({ ok: true, orderMissing: true });
    }

    if (payload.event === "payment.captured" || payload.event === "order.paid") {
      await fulfillPaidOrder({
        orderId: order.id,
        gatewayPaymentId: paymentId,
      });
    } else if (payload.event === "payment.failed") {
      if (order.status === "PENDING") {
        await db
          .update(orders)
          .set({ status: "FAILED", updatedAt: new Date() })
          .where(eq(orders.id, order.id));
      }
    } else if (payload.event === "refund.processed") {
      await db.transaction(async (tx) => {
        await tx
          .update(orders)
          .set({ status: "REFUNDED", updatedAt: new Date() })
          .where(eq(orders.id, order.id));
        await tx
          .update(downloadEntitlements)
          .set({
            isRevoked: true,
            revokedReason: "Order refunded via Razorpay",
            updatedAt: new Date(),
          })
          .where(eq(downloadEntitlements.orderId, order.id));
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Webhook processing error" },
      { status: 500 }
    );
  }
}

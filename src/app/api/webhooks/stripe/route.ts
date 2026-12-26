import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { downloadEntitlements, orders, webhookEvents } from "@/db/schema";
import { verifyStripeWebhookEvent } from "@/lib/payments/stripe";
import { fulfillPaidOrder } from "@/lib/orders/fulfillment";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const sig = req.headers.get("stripe-signature");

    let event;
    try {
      event = verifyStripeWebhookEvent(rawBody, sig);
    } catch {
      return NextResponse.json(
        { error: "Invalid Stripe webhook signature" },
        { status: 401 }
      );
    }

    const db = await ensureDbReady();
    const inserted = await db
      .insert(webhookEvents)
      .values({
        provider: "STRIPE",
        eventId: event.id,
        eventType: event.type,
        payloadJson: { id: event.id, type: event.type },
      })
      .onConflictDoNothing()
      .returning();

    if (inserted.length === 0) {
      return NextResponse.json({ ok: true, duplicate: true });
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      if (session.payment_status === "paid" && session.metadata?.orderId) {
        await fulfillPaidOrder({
          orderId: session.metadata.orderId,
          gatewayPaymentId:
            typeof session.payment_intent === "string"
              ? session.payment_intent
              : session.id,
        });
      }
    } else if (event.type === "charge.refunded") {
      const charge = event.data.object;
      const paymentIntentId =
        typeof charge.payment_intent === "string" ? charge.payment_intent : null;
      if (paymentIntentId) {
        const orderRows = await db
          .select()
          .from(orders)
          .where(eq(orders.gatewayPaymentId, paymentIntentId))
          .limit(1);
        if (orderRows[0]) {
          await db.transaction(async (tx) => {
            await tx
              .update(orders)
              .set({ status: "REFUNDED", updatedAt: new Date() })
              .where(eq(orders.id, orderRows[0].id));
            await tx
              .update(downloadEntitlements)
              .set({
                isRevoked: true,
                revokedReason: "Order refunded via Stripe",
                updatedAt: new Date(),
              })
              .where(eq(downloadEntitlements.orderId, orderRows[0].id));
          });
        }
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Stripe webhook error" },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { orders } from "@/db/schema";
import {
  fetchRazorpayPayment,
  verifyRazorpayCheckoutSignature,
} from "@/lib/payments/razorpay";
import { fulfillPaidOrder } from "@/lib/orders/fulfillment";
import { signOrderReceiptToken } from "@/app/api/checkout/create-order/route";
import { verifyCsrfOrigin } from "@/lib/security";

const verifySchema = z.object({
  orderId: z.string().uuid(),
  razorpay_order_id: z.string().min(4),
  razorpay_payment_id: z.string().min(4),
  razorpay_signature: z.string().min(10),
});

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payment verification payload." },
        { status: 400 }
      );
    }

    const db = await ensureDbReady();
    const rows = await db
      .select()
      .from(orders)
      .where(
        and(
          eq(orders.id, parsed.data.orderId),
          eq(orders.gatewayOrderId, parsed.data.razorpay_order_id)
        )
      )
      .limit(1);

    const order = rows[0];
    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const sigValid = verifyRazorpayCheckoutSignature({
      razorpayOrderId: parsed.data.razorpay_order_id,
      razorpayPaymentId: parsed.data.razorpay_payment_id,
      razorpaySignature: parsed.data.razorpay_signature,
    });

    if (!sigValid) {
      return NextResponse.json(
        { error: "Cryptographic payment signature verification failed." },
        { status: 400 }
      );
    }

    // Server-side gateway check when live API calls are enabled
    if (process.env.RAZORPAY_VERIFY_PAYMENT_API !== "false") {
      try {
        const paymentDetails = await fetchRazorpayPayment(
          parsed.data.razorpay_payment_id
        );
        if (
          paymentDetails.status !== "captured" &&
          paymentDetails.status !== "authorized"
        ) {
          return NextResponse.json(
            {
              error: `Payment is not captured (status: ${paymentDetails.status}).`,
            },
            { status: 400 }
          );
        }
      } catch (err) {
        return NextResponse.json(
          {
            error:
              err instanceof Error
                ? `Gateway confirmation failed: ${err.message}`
                : "Gateway confirmation failed.",
          },
          { status: 502 }
        );
      }
    }

    const fulfilled = await fulfillPaidOrder({
      orderId: order.id,
      gatewayPaymentId: parsed.data.razorpay_payment_id,
      gatewaySignature: parsed.data.razorpay_signature,
    });

    return NextResponse.json({
      ok: true,
      alreadyPaid: fulfilled.alreadyPaid,
      orderNumber: fulfilled.orderNumber,
      receiptSig: signOrderReceiptToken(fulfilled.orderNumber),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Payment verification failed.",
      },
      { status: 500 }
    );
  }
}

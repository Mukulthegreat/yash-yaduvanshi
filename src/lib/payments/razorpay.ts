import Razorpay from "razorpay";
import { signHmacSha256, timingSafeCompareStrings } from "@/lib/security";

export function isRazorpayConfigured(): boolean {
  return Boolean(
    process.env.RAZORPAY_KEY_ID &&
      process.env.RAZORPAY_KEY_SECRET &&
      process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID
  );
}

export function isRazorpayWebhookConfigured(): boolean {
  return Boolean(process.env.RAZORPAY_WEBHOOK_SECRET);
}

function getRazorpayClient(): Razorpay {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id || !key_secret) {
    throw new Error("Razorpay credentials are not configured.");
  }
  return new Razorpay({ key_id, key_secret });
}

export async function createRazorpayGatewayOrder(opts: {
  amountMinor: number;
  currency: "INR" | "USD";
  receipt: string;
  notes?: Record<string, string>;
}) {
  const client = getRazorpayClient();
  const order = await client.orders.create({
    amount: opts.amountMinor,
    currency: opts.currency,
    receipt: opts.receipt,
    notes: opts.notes,
  });
  return order;
}

export function verifyRazorpayCheckoutSignature(opts: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  keySecretOverride?: string;
}): boolean {
  const secret = opts.keySecretOverride ?? process.env.RAZORPAY_KEY_SECRET;
  if (!secret || !opts.razorpayOrderId || !opts.razorpayPaymentId || !opts.razorpaySignature) {
    return false;
  }
  const expected = signHmacSha256(
    `${opts.razorpayOrderId}|${opts.razorpayPaymentId}`,
    secret
  );
  return timingSafeCompareStrings(expected, opts.razorpaySignature);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  webhookSecretOverride?: string
): boolean {
  const secret = webhookSecretOverride ?? process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) {
    return false;
  }
  const expected = signHmacSha256(rawBody, secret);
  return timingSafeCompareStrings(expected, signatureHeader);
}

export async function fetchRazorpayPayment(paymentId: string) {
  const client = getRazorpayClient();
  return client.payments.fetch(paymentId);
}

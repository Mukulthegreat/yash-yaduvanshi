import Stripe from "stripe";

export function isStripeConfigured(): boolean {
  return Boolean(
    process.env.STRIPE_SECRET_KEY &&
      process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
  );
}

export function isStripeWebhookConfigured(): boolean {
  return Boolean(process.env.STRIPE_WEBHOOK_SECRET && process.env.STRIPE_SECRET_KEY);
}

function getStripeClient(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error("Stripe secret key is not configured.");
  }
  return new Stripe(key);
}

export async function createStripeCheckoutSession(opts: {
  orderNumber: string;
  orderId: string;
  customerEmail: string;
  currency: "INR" | "USD";
  lineItems: Array<{ title: string; unitAmountMinor: number; quantity: number }>;
  discountMinor?: number;
  successUrl: string;
  cancelUrl: string;
}) {
  const stripe = getStripeClient();

  const totalBeforeDiscount = opts.lineItems.reduce(
    (sum, item) => sum + item.unitAmountMinor * item.quantity,
    0
  );
  const ratio =
    opts.discountMinor && totalBeforeDiscount > 0
      ? Math.max(0, (totalBeforeDiscount - opts.discountMinor) / totalBeforeDiscount)
      : 1;

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: opts.customerEmail,
    line_items: opts.lineItems.map((item) => ({
      price_data: {
        currency: opts.currency.toLowerCase(),
        product_data: {
          name: item.title,
        },
        unit_amount: Math.max(50, Math.round(item.unitAmountMinor * ratio)),
      },
      quantity: item.quantity,
    })),
    metadata: {
      orderId: opts.orderId,
      orderNumber: opts.orderNumber,
    },
    success_url: opts.successUrl,
    cancel_url: opts.cancelUrl,
  });

  return session;
}

export function verifyStripeWebhookEvent(
  rawBody: string,
  signature: string | null
): Stripe.Event {
  const stripe = getStripeClient();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret || !signature) {
    throw new Error("Stripe webhook secret or signature missing.");
  }
  return stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
}

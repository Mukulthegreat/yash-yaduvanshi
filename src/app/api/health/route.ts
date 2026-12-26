import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { ensureDbReady, getDatabaseMode } from "@/db";
import { getStorageModeInfo } from "@/lib/storage";
import { isRazorpayConfigured, isRazorpayWebhookConfigured } from "@/lib/payments/razorpay";
import { isStripeConfigured, isStripeWebhookConfigured } from "@/lib/payments/stripe";
import { isEmailProviderConfigured } from "@/lib/email";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = await ensureDbReady();
    await db.execute(sql`SELECT 1`);

    return NextResponse.json({
      ok: true,
      database: getDatabaseMode(),
      storage: getStorageModeInfo().provider,
      integrations: {
        razorpayCheckout: isRazorpayConfigured(),
        razorpayWebhook: isRazorpayWebhookConfigured(),
        stripeCheckout: isStripeConfigured(),
        stripeWebhook: isStripeWebhookConfigured(),
        emailTransporter: isEmailProviderConfigured(),
        aiGemini: Boolean(process.env.GEMINI_API_KEY),
      },
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Database unavailable",
      },
      { status: 500 }
    );
  }
}

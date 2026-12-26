import { NextRequest, NextResponse } from "next/server";
import { and, eq, isNull, lt } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { abandonedCarts } from "@/db/schema";
import { sendTransactionalEmail } from "@/lib/email";
import { sanitizeHtmlInput, timingSafeCompareStrings } from "@/lib/security";

export async function POST(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "");

  if (!cronSecret || !timingSafeCompareStrings(token, cronSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = await ensureDbReady();
  const cutoff = new Date(Date.now() - 60 * 60 * 1000); // 1 hour old
  const eligible = await db
    .select()
    .from(abandonedCarts)
    .where(
      and(
        eq(abandonedCarts.consentGiven, true),
        isNull(abandonedCarts.recoveredAt),
        isNull(abandonedCarts.reminderSentAt),
        lt(abandonedCarts.updatedAt, cutoff)
      )
    )
    .limit(50);

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
    /\/$/,
    ""
  );

  let processed = 0;
  for (const cart of eligible) {
    const itemsHtml = cart.itemsJson
      .map((i) => `<li>${sanitizeHtmlInput(i.title)}</li>`)
      .join("");
    await sendTransactionalEmail({
      to: cart.email,
      subject: "Your selected digital books are waiting",
      templateName: "ABANDONED_CART",
      html: `<p>You left these digital editions in your cart:</p><ul>${itemsHtml}</ul><p><a href="${siteUrl}/checkout">Complete Your Order →</a></p>`,
    });
    await db
      .update(abandonedCarts)
      .set({ reminderSentAt: new Date() })
      .where(eq(abandonedCarts.id, cart.id));
    processed += 1;
  }

  return NextResponse.json({ ok: true, processed });
}

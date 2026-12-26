import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, isNull } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { abandonedCarts } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { generateSecureToken, verifyCsrfOrigin } from "@/lib/security";

const schema = z.object({
  email: z.string().trim().email(),
  currency: z.enum(["INR", "USD"]).default("INR"),
  consentGiven: z.boolean(),
  subtotalInr: z.number().nonnegative(),
  items: z.array(
    z.object({
      productId: z.string().optional(),
      bundleId: z.string().optional(),
      title: z.string(),
      priceInr: z.number().nonnegative(),
    })
  ),
});

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success || !parsed.data.consentGiven || parsed.data.items.length === 0) {
      return NextResponse.json({ ok: false });
    }

    const db = await ensureDbReady();
    const user = await getCurrentUser();
    const email = parsed.data.email.toLowerCase();

    const existing = await db
      .select()
      .from(abandonedCarts)
      .where(
        and(eq(abandonedCarts.email, email), isNull(abandonedCarts.recoveredAt))
      )
      .limit(1);

    if (existing[0]) {
      await db
        .update(abandonedCarts)
        .set({
          itemsJson: parsed.data.items,
          subtotalInr: parsed.data.subtotalInr,
          currency: parsed.data.currency,
          consentGiven: true,
          updatedAt: new Date(),
        })
        .where(eq(abandonedCarts.id, existing[0].id));
    } else {
      await db.insert(abandonedCarts).values({
        userId: user?.id ?? null,
        email,
        currency: parsed.data.currency,
        itemsJson: parsed.data.items,
        subtotalInr: parsed.data.subtotalInr,
        consentGiven: true,
        unsubscribeToken: generateSecureToken(20),
      });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false });
  }
}

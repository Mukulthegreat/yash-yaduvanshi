import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { newsletterSubscribers } from "@/db/schema";
import { generateSecureToken, getClientIp, verifyCsrfOrigin } from "@/lib/security";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendNewsletterWelcomeEmail } from "@/lib/email";

const schema = z.object({
  email: z.string().trim().email().max(160),
  name: z.string().trim().max(100).optional(),
  source: z.string().trim().max(60).optional(),
});

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`newsletter:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many subscription requests." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    const db = await ensureDbReady();
    const email = parsed.data.email.toLowerCase();
    const existing = await db
      .select()
      .from(newsletterSubscribers)
      .where(eq(newsletterSubscribers.email, email))
      .limit(1);

    if (existing[0]) {
      if (existing[0].status === "UNSUBSCRIBED") {
        await db
          .update(newsletterSubscribers)
          .set({ status: "ACTIVE", unsubscribedAt: null })
          .where(eq(newsletterSubscribers.id, existing[0].id));
        return NextResponse.json({
          ok: true,
          message: "Welcome back! Subscription reactivated.",
        });
      }
      return NextResponse.json({
        ok: true,
        message: "You are already subscribed to reader updates!",
      });
    }

    const unsubToken = generateSecureToken(24);
    await db.insert(newsletterSubscribers).values({
      email,
      name: parsed.data.name ?? null,
      status: "ACTIVE",
      unsubscribeToken: unsubToken,
      source: parsed.data.source || "website",
    });

    await sendNewsletterWelcomeEmail(email, unsubToken);

    return NextResponse.json({
      ok: true,
      message: "Subscribed! Watch your inbox for new digital releases.",
    });
  } catch {
    return NextResponse.json(
      { error: "Could not complete newsletter subscription." },
      { status: 500 }
    );
  }
}

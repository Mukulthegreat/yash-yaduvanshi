import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureDbReady } from "@/db";
import { contactMessages } from "@/db/schema";
import { getClientIp, hashIp, verifyCsrfOrigin } from "@/lib/security";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendTransactionalEmail } from "@/lib/email";

const schema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160),
  subject: z.string().trim().min(3).max(180),
  message: z.string().trim().min(10).max(4000),
  website: z.string().optional(), // Honeypot
});

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`contact:${ip}`, 6, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many messages sent. Please try again later." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid contact fields" },
        { status: 400 }
      );
    }

    // Spam honeypot triggered
    if (parsed.data.website && parsed.data.website.trim().length > 0) {
      return NextResponse.json({
        ok: true,
        message: "Thank you for your message.",
      });
    }

    const db = await ensureDbReady();
    await db.insert(contactMessages).values({
      name: parsed.data.name,
      email: parsed.data.email.toLowerCase(),
      subject: parsed.data.subject,
      message: parsed.data.message,
      ipHash: hashIp(ip),
      status: "NEW",
    });

    await sendTransactionalEmail({
      to: parsed.data.email.toLowerCase(),
      subject: `Support Ticket Received: ${parsed.data.subject}`,
      templateName: "SUPPORT_ACK",
      html: `<p>Hi ${parsed.data.name},</p><p>We received your message regarding <strong>${parsed.data.subject}</strong> and will reply soon.</p>`,
    });

    return NextResponse.json({
      ok: true,
      message: "Message sent! Our team will get back to you shortly.",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to save contact message." },
      { status: 500 }
    );
  }
}

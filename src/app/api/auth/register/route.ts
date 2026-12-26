import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { authTokens, users } from "@/db/schema";
import {
  generateSecureToken,
  getClientIp,
  hashPassword,
  sha256,
  verifyCsrfOrigin,
} from "@/lib/security";
import { checkRateLimit } from "@/lib/rate-limit";
import { createUserSession } from "@/lib/auth";
import { sendVerificationEmail } from "@/lib/email";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().email("Valid email required").max(160),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
  marketingOptIn: z.boolean().optional().default(true),
});

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`register:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again shortly." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const db = await ensureDbReady();
    const normalizedEmail = parsed.data.email.toLowerCase();

    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const created = await db
      .insert(users)
      .values({
        name: parsed.data.name,
        email: normalizedEmail,
        passwordHash,
        role: "CUSTOMER",
        marketingOptIn: parsed.data.marketingOptIn,
        status: "ACTIVE",
      })
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
      });

    const user = created[0];
    const verifyToken = generateSecureToken(32);
    await db.insert(authTokens).values({
      userId: user.id,
      type: "VERIFY_EMAIL",
      tokenHash: sha256(verifyToken),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    await createUserSession(user.id, {
      ipAddress: ip,
      userAgent: req.headers.get("user-agent") || undefined,
    });

    await sendVerificationEmail(user.email, user.name, verifyToken);

    return NextResponse.json({
      user,
      message: "Account created successfully.",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Registration failed" },
      { status: 500 }
    );
  }
}

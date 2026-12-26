import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, gt, isNull } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { authTokens, sessions, users } from "@/db/schema";
import { hashPassword, sha256, verifyCsrfOrigin } from "@/lib/security";

const schema = z.object({
  token: z.string().min(10),
  password: z.string().min(8).max(128),
});

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const db = await ensureDbReady();
    const tokenHash = sha256(parsed.data.token);
    const now = new Date();

    const rows = await db
      .select()
      .from(authTokens)
      .where(
        and(
          eq(authTokens.tokenHash, tokenHash),
          eq(authTokens.type, "RESET_PASSWORD"),
          gt(authTokens.expiresAt, now),
          isNull(authTokens.usedAt)
        )
      )
      .limit(1);

    const record = rows[0];
    if (!record) {
      return NextResponse.json(
        { error: "Reset link is invalid or expired." },
        { status: 400 }
      );
    }

    const newHash = await hashPassword(parsed.data.password);
    await db.transaction(async (tx) => {
      await tx
        .update(authTokens)
        .set({ usedAt: now })
        .where(eq(authTokens.id, record.id));

      await tx
        .update(users)
        .set({ passwordHash: newHash, updatedAt: now })
        .where(eq(users.id, record.userId));

      // Invalidate old sessions for security
      await tx.delete(sessions).where(eq(sessions.userId, record.userId));
    });

    return NextResponse.json({
      ok: true,
      message: "Password updated cleanly. You can now sign in.",
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to reset password." },
      { status: 500 }
    );
  }
}

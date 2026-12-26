import { NextRequest, NextResponse } from "next/server";
import { and, eq, gt, isNull } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import {
  authTokens,
  downloadEntitlements,
  orders,
  users,
} from "@/db/schema";
import { sha256 } from "@/lib/security";

export async function POST(req: NextRequest) {
  try {
    const { token } = (await req.json()) as { token?: string };
    if (!token) {
      return NextResponse.json(
        { error: "Verification token required" },
        { status: 400 }
      );
    }

    const db = await ensureDbReady();
    const tokenHash = sha256(token);
    const now = new Date();

    const rows = await db
      .select()
      .from(authTokens)
      .where(
        and(
          eq(authTokens.tokenHash, tokenHash),
          eq(authTokens.type, "VERIFY_EMAIL"),
          gt(authTokens.expiresAt, now),
          isNull(authTokens.usedAt)
        )
      )
      .limit(1);

    const record = rows[0];
    if (!record) {
      return NextResponse.json(
        { error: "Verification link is invalid or expired." },
        { status: 400 }
      );
    }

    const userRows = await db
      .select()
      .from(users)
      .where(eq(users.id, record.userId))
      .limit(1);
    const user = userRows[0];
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    await db.transaction(async (tx) => {
      await tx
        .update(authTokens)
        .set({ usedAt: now })
        .where(eq(authTokens.id, record.id));

      await tx
        .update(users)
        .set({ emailVerifiedAt: now, updatedAt: now })
        .where(eq(users.id, user.id));

      // Attach verified guest orders & entitlements matching this verified email
      await tx
        .update(orders)
        .set({ userId: user.id })
        .where(
          and(
            eq(orders.customerEmail, user.email.toLowerCase()),
            isNull(orders.userId),
            eq(orders.isGift, false)
          )
        );

      await tx
        .update(downloadEntitlements)
        .set({ userId: user.id })
        .where(
          and(
            eq(downloadEntitlements.recipientEmail, user.email.toLowerCase()),
            isNull(downloadEntitlements.userId)
          )
        );
    });

    return NextResponse.json({
      ok: true,
      message: "Email verified! Your digital library is now synced.",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Verification failed" },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { users } from "@/db/schema";
import { requireAuthenticatedUser } from "@/lib/auth";
import {
  hashPassword,
  verifyCsrfOrigin,
  verifyPassword,
} from "@/lib/security";

const profileSchema = z.object({
  action: z.enum(["UPDATE_PROFILE", "CHANGE_PASSWORD"]),
  name: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(30).optional().nullable(),
  preferredCurrency: z.enum(["INR", "USD"]).optional(),
  marketingOptIn: z.boolean().optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8).max(128).optional(),
});

export async function PATCH(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const user = await requireAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const db = await ensureDbReady();

    if (parsed.data.action === "CHANGE_PASSWORD") {
      if (!parsed.data.currentPassword || !parsed.data.newPassword) {
        return NextResponse.json(
          { error: "Current and new passwords are required." },
          { status: 400 }
        );
      }

      const dbUserRows = await db
        .select()
        .from(users)
        .where(eq(users.id, user.id))
        .limit(1);
      const dbUser = dbUserRows[0];
      if (!dbUser) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      const valid = await verifyPassword(
        parsed.data.currentPassword,
        dbUser.passwordHash
      );
      if (!valid) {
        return NextResponse.json(
          { error: "Current password is incorrect." },
          { status: 400 }
        );
      }

      await db
        .update(users)
        .set({
          passwordHash: await hashPassword(parsed.data.newPassword),
          updatedAt: new Date(),
        })
        .where(eq(users.id, user.id));

      return NextResponse.json({ ok: true, message: "Password updated." });
    }

    await db
      .update(users)
      .set({
        name: parsed.data.name ?? user.name,
        phone:
          parsed.data.phone !== undefined ? parsed.data.phone : user.phone,
        preferredCurrency:
          parsed.data.preferredCurrency ?? user.preferredCurrency,
        marketingOptIn:
          parsed.data.marketingOptIn ?? user.marketingOptIn,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));

    return NextResponse.json({ ok: true, message: "Profile updated." });
  } catch {
    return NextResponse.json(
      { error: "Failed to update account." },
      { status: 500 }
    );
  }
}

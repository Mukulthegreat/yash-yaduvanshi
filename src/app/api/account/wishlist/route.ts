import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { wishlists } from "@/db/schema";
import { requireAuthenticatedUser } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/security";

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const user = await requireAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { productId } = (await req.json()) as { productId?: string };
  if (!productId) {
    return NextResponse.json({ error: "productId required" }, { status: 400 });
  }

  const db = await ensureDbReady();
  await db
    .insert(wishlists)
    .values({ userId: user.id, productId })
    .onConflictDoNothing();

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const user = await requireAuthenticatedUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { productId } = (await req.json()) as { productId?: string };
  if (!productId) {
    return NextResponse.json({ error: "productId required" }, { status: 400 });
  }

  const db = await ensureDbReady();
  await db
    .delete(wishlists)
    .where(
      and(eq(wishlists.userId, user.id), eq(wishlists.productId, productId))
    );

  return NextResponse.json({ ok: true });
}

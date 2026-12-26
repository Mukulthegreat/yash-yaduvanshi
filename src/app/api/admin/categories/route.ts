import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { categories } from "@/db/schema";
import { requireAdminUser } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/security";

const categorySchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
  description: z.string().trim().min(4).max(500),
  imageUrl: z.string().trim().optional().nullable(),
  accentColor: z.string().trim().default("#3b82f6"),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = await req.json();
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid category payload" },
      { status: 400 }
    );
  }

  const db = await ensureDbReady();
  const data = parsed.data;
  if (data.id) {
    const updated = await db
      .update(categories)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(categories.id, data.id))
      .returning();
    return NextResponse.json({ category: updated[0] });
  }

  const created = await db.insert(categories).values(data).returning();
  return NextResponse.json({ category: created[0] });
}

export async function DELETE(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  const db = await ensureDbReady();
  await db.delete(categories).where(eq(categories.id, id));
  return NextResponse.json({ ok: true });
}

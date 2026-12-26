import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { blogPosts, cmsPages, contactMessages } from "@/db/schema";
import { requireAdminUser } from "@/lib/auth";
import { verifyCsrfOrigin } from "@/lib/security";

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = (await req.json()) as {
    action: "UPSERT_CMS_PAGE" | "CREATE_BLOG_POST" | "UPDATE_CONTACT_STATUS";
    slug?: string;
    title?: string;
    subtitle?: string;
    contentMarkdown?: string;
    excerpt?: string;
    tags?: string[];
    contactId?: string;
    contactStatus?: "NEW" | "IN_PROGRESS" | "RESOLVED";
  };

  const db = await ensureDbReady();

  if (
    body.action === "UPSERT_CMS_PAGE" &&
    body.slug &&
    body.title &&
    body.contentMarkdown
  ) {
    const existing = await db
      .select()
      .from(cmsPages)
      .where(eq(cmsPages.slug, body.slug))
      .limit(1);

    if (existing[0]) {
      await db
        .update(cmsPages)
        .set({
          title: body.title,
          subtitle: body.subtitle ?? null,
          contentMarkdown: body.contentMarkdown,
          updatedAt: new Date(),
        })
        .where(eq(cmsPages.id, existing[0].id));
    } else {
      await db.insert(cmsPages).values({
        slug: body.slug,
        title: body.title,
        subtitle: body.subtitle ?? null,
        contentMarkdown: body.contentMarkdown,
      });
    }
    return NextResponse.json({ ok: true });
  }

  if (
    body.action === "CREATE_BLOG_POST" &&
    body.title &&
    body.excerpt &&
    body.contentMarkdown
  ) {
    const slug =
      body.slug ||
      `${body.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")}-${Date.now().toString().slice(-4)}`;
    const created = await db
      .insert(blogPosts)
      .values({
        slug,
        title: body.title,
        excerpt: body.excerpt,
        contentMarkdown: body.contentMarkdown,
        tags: body.tags ?? [],
        isPublished: true,
      })
      .returning();
    return NextResponse.json({ post: created[0] });
  }

  if (
    body.action === "UPDATE_CONTACT_STATUS" &&
    body.contactId &&
    body.contactStatus
  ) {
    await db
      .update(contactMessages)
      .set({ status: body.contactStatus })
      .where(eq(contactMessages.id, body.contactId));
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid CMS action" }, { status: 400 });
}

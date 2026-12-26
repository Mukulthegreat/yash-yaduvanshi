import type { MetadataRoute } from "next";
import { ensureDbReady } from "@/db";
import { blogPosts, categories, products } from "@/db/schema";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
    /\/$/,
    ""
  );

  const staticRoutes = [
    "",
    "/store",
    "/books",
    "/categories",
    "/courses",
    "/resources",
    "/bestsellers",
    "/new-arrivals",
    "/offers",
    "/ai-finder",
    "/about",
    "/contact",
    "/faq",
    "/affiliate",
    "/blog",
    "/refund-policy",
    "/privacy-policy",
    "/terms-and-conditions",
    "/digital-delivery-policy",
    "/copyright-policy",
    "/disclaimer",
  ].map((route) => ({
    url: `${siteUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: route === "" ? 1.0 : 0.75,
  }));

  try {
    const db = await ensureDbReady();
    const [prodRows, catRows, postRows] = await Promise.all([
      db
        .select({ slug: products.slug, updatedAt: products.updatedAt })
        .from(products)
        .where(eq(products.isPublished, true)),
      db
        .select({ slug: categories.slug, updatedAt: categories.updatedAt })
        .from(categories)
        .where(eq(categories.isActive, true)),
      db
        .select({ slug: blogPosts.slug, updatedAt: blogPosts.updatedAt })
        .from(blogPosts)
        .where(eq(blogPosts.isPublished, true)),
    ]);

    return [
      ...staticRoutes,
      ...prodRows.map((p) => ({
        url: `${siteUrl}/books/${p.slug}`,
        lastModified: p.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.9,
      })),
      ...catRows.map((c) => ({
        url: `${siteUrl}/categories/${c.slug}`,
        lastModified: c.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
      ...postRows.map((b) => ({
        url: `${siteUrl}/blog/${b.slug}`,
        lastModified: b.updatedAt,
        changeFrequency: "monthly" as const,
        priority: 0.65,
      })),
    ];
  } catch {
    return staticRoutes;
  }
}

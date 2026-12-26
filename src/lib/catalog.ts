import { and, asc, desc, eq, gte, ilike, lte, or, sql } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import {
  blogPosts,
  bundleItems,
  bundles,
  campaigns,
  categories,
  cmsPages,
  products,
  reviews,
  users,
} from "@/db/schema";

export async function getActiveCategories() {
  const db = await ensureDbReady();
  return db
    .select()
    .from(categories)
    .where(eq(categories.isActive, true))
    .orderBy(asc(categories.sortOrder), asc(categories.name));
}

export type CatalogFilterOptions = {
  q?: string;
  categorySlug?: string;
  productType?: string;
  minPriceInr?: number;
  maxPriceInr?: number;
  bestsellersOnly?: boolean;
  newArrivalsOnly?: boolean;
  featuredOnly?: boolean;
  sort?: "newest" | "price_asc" | "price_desc" | "bestseller";
  limit?: number;
};

export async function queryPublishedProducts(opts: CatalogFilterOptions = {}) {
  const db = await ensureDbReady();
  const conditions = [eq(products.isPublished, true)];

  if (opts.categorySlug) {
    conditions.push(eq(categories.slug, opts.categorySlug));
  }
  if (opts.productType) {
    conditions.push(eq(products.productType, opts.productType));
  }
  if (opts.bestsellersOnly) {
    conditions.push(eq(products.isBestseller, true));
  }
  if (opts.newArrivalsOnly) {
    conditions.push(eq(products.isNewArrival, true));
  }
  if (opts.featuredOnly) {
    conditions.push(eq(products.isFeatured, true));
  }
  if (typeof opts.minPriceInr === "number") {
    conditions.push(gte(products.priceInr, opts.minPriceInr));
  }
  if (typeof opts.maxPriceInr === "number") {
    conditions.push(lte(products.priceInr, opts.maxPriceInr));
  }
  if (opts.q && opts.q.trim()) {
    const pattern = `%${opts.q.trim()}%`;
    const searchExpr = or(
      ilike(products.title, pattern),
      ilike(products.subtitle, pattern),
      ilike(products.author, pattern),
      ilike(products.shortDescription, pattern),
      ilike(categories.name, pattern),
      sql`${products.tags}::text ILIKE ${pattern}`
    );
    if (searchExpr) conditions.push(searchExpr);
  }

  let orderByClause = desc(products.createdAt);
  if (opts.sort === "price_asc") {
    orderByClause = asc(products.priceInr);
  } else if (opts.sort === "price_desc") {
    orderByClause = desc(products.priceInr);
  } else if (opts.sort === "bestseller") {
    orderByClause = desc(products.isBestseller);
  }

  const baseQuery = db
    .select({
      id: products.id,
      title: products.title,
      slug: products.slug,
      subtitle: products.subtitle,
      author: products.author,
      shortDescription: products.shortDescription,
      description: products.description,
      productType: products.productType,
      categoryId: products.categoryId,
      categoryName: categories.name,
      categorySlug: categories.slug,
      priceInr: products.priceInr,
      originalPriceInr: products.originalPriceInr,
      priceUsdCents: products.priceUsdCents,
      originalPriceUsdCents: products.originalPriceUsdCents,
      language: products.language,
      pagesCount: products.pagesCount,
      fileFormat: products.fileFormat,
      fileSizeLabel: products.fileSizeLabel,
      coverAccentColor: products.coverAccentColor,
      coverSecondaryColor: products.coverSecondaryColor,
      isFeatured: products.isFeatured,
      isBestseller: products.isBestseller,
      isNewArrival: products.isNewArrival,
      isDemo: products.isDemo,
      createdAt: products.createdAt,
    })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(and(...conditions))
    .orderBy(orderByClause, asc(products.title));

  if (opts.limit && opts.limit > 0) {
    return baseQuery.limit(opts.limit);
  }
  return baseQuery;
}

export async function getProductDetailBySlug(slug: string) {
  const db = await ensureDbReady();
  const rows = await db
    .select({
      product: products,
      categoryName: categories.name,
      categorySlug: categories.slug,
    })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.slug, slug), eq(products.isPublished, true)))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const approvedReviews = await db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      title: reviews.title,
      comment: reviews.comment,
      isVerifiedPurchase: reviews.isVerifiedPurchase,
      createdAt: reviews.createdAt,
      reviewerName: users.name,
    })
    .from(reviews)
    .innerJoin(users, eq(reviews.userId, users.id))
    .where(
      and(
        eq(reviews.productId, row.product.id),
        eq(reviews.moderationStatus, "APPROVED")
      )
    )
    .orderBy(desc(reviews.createdAt));

  const related = await db
    .select({
      id: products.id,
      title: products.title,
      slug: products.slug,
      subtitle: products.subtitle,
      author: products.author,
      shortDescription: products.shortDescription,
      productType: products.productType,
      categoryName: categories.name,
      categorySlug: categories.slug,
      priceInr: products.priceInr,
      originalPriceInr: products.originalPriceInr,
      priceUsdCents: products.priceUsdCents,
      originalPriceUsdCents: products.originalPriceUsdCents,
      pagesCount: products.pagesCount,
      coverAccentColor: products.coverAccentColor,
      coverSecondaryColor: products.coverSecondaryColor,
      isFeatured: products.isFeatured,
      isBestseller: products.isBestseller,
      isNewArrival: products.isNewArrival,
      isDemo: products.isDemo,
    })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(
      and(
        eq(products.isPublished, true),
        sql`${products.id} <> ${row.product.id}`
      )
    )
    .limit(4);

  return {
    product: row.product,
    categoryName: row.categoryName,
    categorySlug: row.categorySlug,
    reviews: approvedReviews,
    related,
  };
}

export async function getPublishedBundles() {
  const db = await ensureDbReady();
  const bundleRows = await db
    .select()
    .from(bundles)
    .where(eq(bundles.isPublished, true))
    .orderBy(desc(bundles.createdAt));

  const results = [];
  for (const b of bundleRows) {
    const items = await db
      .select({
        id: products.id,
        title: products.title,
        slug: products.slug,
        priceInr: products.priceInr,
        priceUsdCents: products.priceUsdCents,
      })
      .from(bundleItems)
      .innerJoin(products, eq(bundleItems.productId, products.id))
      .where(eq(bundleItems.bundleId, b.id));

    results.push({ ...b, items });
  }
  return results;
}

export async function getActiveCampaigns() {
  const db = await ensureDbReady();
  const now = new Date();
  return db
    .select()
    .from(campaigns)
    .where(and(eq(campaigns.isActive, true), gte(campaigns.endsAt, now)))
    .orderBy(asc(campaigns.endsAt));
}

export async function getCmsPageBySlug(slug: string) {
  const db = await ensureDbReady();
  const rows = await db
    .select()
    .from(cmsPages)
    .where(eq(cmsPages.slug, slug))
    .limit(1);
  return rows[0] ?? null;
}

export async function getPublishedBlogPosts() {
  const db = await ensureDbReady();
  return db
    .select()
    .from(blogPosts)
    .where(eq(blogPosts.isPublished, true))
    .orderBy(desc(blogPosts.publishedAt));
}

export async function getBlogPostBySlug(slug: string) {
  const db = await ensureDbReady();
  const rows = await db
    .select()
    .from(blogPosts)
    .where(and(eq(blogPosts.slug, slug), eq(blogPosts.isPublished, true)))
    .limit(1);
  return rows[0] ?? null;
}

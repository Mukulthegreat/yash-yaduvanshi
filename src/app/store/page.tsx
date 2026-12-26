import React from "react";
import type { Metadata } from "next";
import { getActiveCategories, queryPublishedProducts } from "@/lib/catalog";
import { CatalogExplorer } from "@/components/store/CatalogExplorer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Explore Store",
  description:
    "Browse all e-books, digital courses, study notes, templates, and resources by Yash Yaduvanshi.",
};

export default async function ExploreStorePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; type?: string }>;
}) {
  const sp = await searchParams;
  const [products, categories] = await Promise.all([
    queryPublishedProducts({}),
    getActiveCategories(),
  ]);

  return (
    <CatalogExplorer
      initialProducts={products}
      categories={categories}
      initialQuery={sp.q || ""}
      initialCategory={sp.category || ""}
      initialType={sp.type || ""}
      heading="Explore the Digital Store"
      subheading="Discover e-books, practical guides, engineering manuals, courses, and digital toolkits with instant personalized delivery."
    />
  );
}

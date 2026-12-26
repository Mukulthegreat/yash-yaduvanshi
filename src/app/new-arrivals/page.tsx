import React from "react";
import type { Metadata } from "next";
import { getActiveCategories, queryPublishedProducts } from "@/lib/catalog";
import { CatalogExplorer } from "@/components/store/CatalogExplorer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "New Arrivals",
  description: "Latest digital e-books, study resources, and courses.",
};

export default async function NewArrivalsPage() {
  const [products, categories] = await Promise.all([
    queryPublishedProducts({ newArrivalsOnly: true }),
    getActiveCategories(),
  ]);

  return (
    <CatalogExplorer
      initialProducts={products}
      categories={categories}
      heading="New Arrivals"
      subheading="Freshly published digital books, course editions, and starter resources."
    />
  );
}

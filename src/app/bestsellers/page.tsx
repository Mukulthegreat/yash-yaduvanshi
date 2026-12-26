import React from "react";
import type { Metadata } from "next";
import { getActiveCategories, queryPublishedProducts } from "@/lib/catalog";
import { CatalogExplorer } from "@/components/store/CatalogExplorer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Bestsellers",
  description: "Most popular digital books and high-impact learning guides.",
};

export default async function BestsellersPage() {
  const [products, categories] = await Promise.all([
    queryPublishedProducts({ bestsellersOnly: true }),
    getActiveCategories(),
  ]);

  return (
    <CatalogExplorer
      initialProducts={products}
      categories={categories}
      heading="Bestselling Editions"
      subheading="Our highest-demand digital books and blueprints trusted by students, builders, and entrepreneurs."
    />
  );
}

import React from "react";
import type { Metadata } from "next";
import { getActiveCategories, queryPublishedProducts } from "@/lib/catalog";
import { CatalogExplorer } from "@/components/store/CatalogExplorer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Digital Resources",
  description:
    "Downloadable study notes, Notion/PDF templates, tactical guides, and starter toolkits.",
};

export default async function ResourcesPage() {
  const [products, categories] = await Promise.all([
    queryPublishedProducts({}),
    getActiveCategories(),
  ]);

  const resourceProducts = products.filter((p) =>
    ["RESOURCE", "TEMPLATE", "GUIDE"].includes(p.productType)
  );

  return (
    <CatalogExplorer
      initialProducts={resourceProducts.length > 0 ? resourceProducts : products}
      categories={categories}
      heading="Digital Resources, Guides & Templates"
      subheading="Actionable templates, visual study notes, and practical starter guides ready for immediate download."
    />
  );
}

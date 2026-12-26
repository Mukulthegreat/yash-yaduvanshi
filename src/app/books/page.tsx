import React from "react";
import type { Metadata } from "next";
import { getActiveCategories, queryPublishedProducts } from "@/lib/catalog";
import { CatalogExplorer } from "@/components/store/CatalogExplorer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "All Books",
  description:
    "Complete catalog of digital e-books and guides published by Yash Yaduvanshi.",
};

export default async function AllBooksPage() {
  const [products, categories] = await Promise.all([
    queryPublishedProducts({}),
    getActiveCategories(),
  ]);

  return (
    <CatalogExplorer
      initialProducts={products}
      categories={categories}
      initialType="EBOOK"
      heading="All Digital Books"
      subheading="Inspect interactive 3D covers, preview free sample pages, and unlock instant watermarked downloads."
    />
  );
}

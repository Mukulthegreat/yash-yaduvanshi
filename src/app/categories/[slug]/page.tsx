import React from "react";
import { notFound } from "next/navigation";
import { getActiveCategories, queryPublishedProducts } from "@/lib/catalog";
import { CatalogExplorer } from "@/components/store/CatalogExplorer";

export const dynamic = "force-dynamic";

export default async function CategoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [categories, allProducts] = await Promise.all([
    getActiveCategories(),
    queryPublishedProducts({}),
  ]);

  const current = categories.find((c) => c.slug === slug);
  if (!current) notFound();

  return (
    <CatalogExplorer
      initialProducts={allProducts}
      categories={categories}
      initialCategory={current.slug}
      heading={current.name}
      subheading={current.description}
    />
  );
}

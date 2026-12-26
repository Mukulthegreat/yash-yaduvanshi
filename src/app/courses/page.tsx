import React from "react";
import type { Metadata } from "next";
import { getActiveCategories, queryPublishedProducts } from "@/lib/catalog";
import { CatalogExplorer } from "@/components/store/CatalogExplorer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Courses",
  description:
    "Self-paced technical courses, cohort workbooks, and structured learning packs by Yash Yaduvanshi.",
};

export default async function CoursesPage() {
  const [products, categories] = await Promise.all([
    queryPublishedProducts({}),
    getActiveCategories(),
  ]);

  return (
    <CatalogExplorer
      initialProducts={products}
      categories={categories}
      initialType="COURSE"
      heading="Digital Courses & Cohorts"
      subheading="Comprehensive multi-module learning tracks with practical exercises and architecture workbooks."
    />
  );
}

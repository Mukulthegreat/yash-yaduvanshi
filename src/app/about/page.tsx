import React from "react";
import type { Metadata } from "next";
import { getCmsPageBySlug } from "@/lib/catalog";
import { CmsMarkdownView } from "@/components/cms/CmsMarkdownView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "About Yash Yaduvanshi Digital Publishing — mission, editorial standards, and global digital storefront.",
};

export default async function AboutPage() {
  const page = await getCmsPageBySlug("about");
  return (
    <CmsMarkdownView
      title={page?.title || "About Yash Yaduvanshi"}
      subtitle={page?.subtitle || "Digital knowledge crafted for ambitious learners"}
      contentMarkdown={
        page?.contentMarkdown ||
        "Yash Yaduvanshi builds practical e-books, engineering playbooks, and digital resources."
      }
      updatedAt={page?.updatedAt}
    />
  );
}

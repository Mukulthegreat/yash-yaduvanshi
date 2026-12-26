import React from "react";
import type { Metadata } from "next";
import { getCmsPageBySlug } from "@/lib/catalog";
import { CmsMarkdownView } from "@/components/cms/CmsMarkdownView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Disclaimer",
  description: "Educational disclaimer for books, study notes, and financial resources.",
};

export default async function DisclaimerPage() {
  const page = await getCmsPageBySlug("disclaimer");
  return (
    <CmsMarkdownView
      title={page?.title || "Disclaimer"}
      subtitle={page?.subtitle}
      contentMarkdown={page?.contentMarkdown || "Disclaimer details."}
      updatedAt={page?.updatedAt}
    />
  );
}

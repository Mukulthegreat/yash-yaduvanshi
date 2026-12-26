import React from "react";
import type { Metadata } from "next";
import { getCmsPageBySlug } from "@/lib/catalog";
import { CmsMarkdownView } from "@/components/cms/CmsMarkdownView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "Terms of service and personal digital license agreement.",
};

export default async function TermsPage() {
  const page = await getCmsPageBySlug("terms-and-conditions");
  return (
    <CmsMarkdownView
      title={page?.title || "Terms & Conditions"}
      subtitle={page?.subtitle}
      contentMarkdown={page?.contentMarkdown || "Terms and conditions."}
      updatedAt={page?.updatedAt}
    />
  );
}

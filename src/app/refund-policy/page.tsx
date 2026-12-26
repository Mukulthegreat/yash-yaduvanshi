import React from "react";
import type { Metadata } from "next";
import { getCmsPageBySlug } from "@/lib/catalog";
import { CmsMarkdownView } from "@/components/cms/CmsMarkdownView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Refund Policy",
  description: "Refund and cancellation policy for digital purchases.",
};

export default async function RefundPolicyPage() {
  const page = await getCmsPageBySlug("refund-policy");
  return (
    <CmsMarkdownView
      title={page?.title || "Refund & Cancellation Policy"}
      subtitle={page?.subtitle}
      contentMarkdown={page?.contentMarkdown || "Refund policy details."}
      updatedAt={page?.updatedAt}
    />
  );
}

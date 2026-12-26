import React from "react";
import type { Metadata } from "next";
import { getCmsPageBySlug } from "@/lib/catalog";
import { CmsMarkdownView } from "@/components/cms/CmsMarkdownView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Copyright Policy",
  description: "Copyright ownership and anti-redistribution license rules.",
};

export default async function CopyrightPolicyPage() {
  const page = await getCmsPageBySlug("copyright-policy");
  return (
    <CmsMarkdownView
      title={page?.title || "Copyright & Intellectual Property Policy"}
      subtitle={page?.subtitle}
      contentMarkdown={page?.contentMarkdown || "Copyright policy details."}
      updatedAt={page?.updatedAt}
    />
  );
}

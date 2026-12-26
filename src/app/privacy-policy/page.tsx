import React from "react";
import type { Metadata } from "next";
import { getCmsPageBySlug } from "@/lib/catalog";
import { CmsMarkdownView } from "@/components/cms/CmsMarkdownView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Yash Yaduvanshi collects, protects, and processes user data.",
};

export default async function PrivacyPolicyPage() {
  const page = await getCmsPageBySlug("privacy-policy");
  return (
    <CmsMarkdownView
      title={page?.title || "Privacy Policy"}
      subtitle={page?.subtitle}
      contentMarkdown={page?.contentMarkdown || "Privacy policy details."}
      updatedAt={page?.updatedAt}
    />
  );
}

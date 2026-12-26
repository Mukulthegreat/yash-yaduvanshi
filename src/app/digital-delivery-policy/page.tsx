import React from "react";
import type { Metadata } from "next";
import { getCmsPageBySlug } from "@/lib/catalog";
import { CmsMarkdownView } from "@/components/cms/CmsMarkdownView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Digital Product Delivery Policy",
  description: "How instant digital downloads, watermarked PDFs, and expiry limits work.",
};

export default async function DigitalDeliveryPolicyPage() {
  const page = await getCmsPageBySlug("digital-delivery-policy");
  return (
    <CmsMarkdownView
      title={page?.title || "Digital Product Delivery Policy"}
      subtitle={page?.subtitle}
      contentMarkdown={page?.contentMarkdown || "Digital product delivery policy."}
      updatedAt={page?.updatedAt}
    />
  );
}

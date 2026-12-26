import React from "react";
import type { Metadata } from "next";
import { getCmsPageBySlug } from "@/lib/catalog";
import { CmsMarkdownView } from "@/components/cms/CmsMarkdownView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description:
    "Answers on instant PDF downloads, Razorpay/Stripe payments, watermarking, and free previews.",
};

export default async function FaqPage() {
  const page = await getCmsPageBySlug("faq");
  return (
    <CmsMarkdownView
      title={page?.title || "Frequently Asked Questions"}
      subtitle={page?.subtitle}
      contentMarkdown={page?.contentMarkdown || "Frequently asked questions."}
      updatedAt={page?.updatedAt}
    />
  );
}

import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductDetailBySlug } from "@/lib/catalog";
import { BookDetailClient } from "@/components/store/BookDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getProductDetailBySlug(slug);
  if (!data) {
    return { title: "Book Not Found" };
  }
  return {
    title: data.product.title,
    description: data.product.shortDescription,
    openGraph: {
      title: `${data.product.title} | Yash Yaduvanshi`,
      description: data.product.shortDescription,
      type: "book",
    },
  };
}

export default async function BookDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getProductDetailBySlug(slug);
  if (!data) {
    notFound();
  }

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Book",
    name: data.product.title,
    author: {
      "@type": "Person",
      name: data.product.author,
    },
    bookFormat: "https://schema.org/EBook",
    numberOfPages: data.product.pagesCount,
    inLanguage: data.product.language,
    description: data.product.shortDescription,
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: data.product.priceInr,
      availability: "https://schema.org/InStock",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <BookDetailClient
        product={data.product}
        categoryName={data.categoryName}
        categorySlug={data.categorySlug}
        reviews={data.reviews}
        related={data.related}
      />
    </>
  );
}

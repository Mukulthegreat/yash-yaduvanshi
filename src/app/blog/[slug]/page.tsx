import React from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getBlogPostBySlug } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);
  if (!post) notFound();

  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <Link
        href="/blog"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Blog
      </Link>

      <h1 className="mt-4 font-[family-name:var(--font-display)] text-3xl font-bold text-white sm:text-4xl">
        {post.title}
      </h1>
      <p className="mt-3 text-xs text-slate-400">
        By {post.author} • {new Date(post.publishedAt).toLocaleDateString("en-IN")}
      </p>

      <div className="glass-panel mt-8 space-y-5 rounded-3xl p-6 text-base leading-relaxed text-slate-200 sm:p-10">
        {post.contentMarkdown.split(/\n\n+/).map((para, i) => (
          <p key={i}>{para}</p>
        ))}
      </div>
    </article>
  );
}

import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { getPublishedBlogPosts } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Blog & Insights",
  description: "Articles on deep work, digital publishing, learning systems, and engineering.",
};

export default async function BlogIndexPage() {
  const posts = await getPublishedBlogPosts();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="border-b border-white/10 pb-8">
        <span className="text-xs font-semibold uppercase tracking-widest text-sky-400">
          Editorial Journal
        </span>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold text-white sm:text-4xl">
          Blog & Insights
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Essays, frameworks, and behind-the-scenes publishing notes from Yash Yaduvanshi.
        </p>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {posts.map((post) => (
          <Link
            key={post.id}
            href={`/blog/${post.slug}`}
            className="glass-panel glass-card-hover flex flex-col justify-between rounded-3xl p-6"
          >
            <div>
              <div className="flex flex-wrap gap-2">
                {post.tags.map((t) => (
                  <span
                    key={t}
                    className="rounded-full bg-blue-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-sky-300"
                  >
                    {t}
                  </span>
                ))}
              </div>
              <h2 className="mt-4 text-xl font-bold text-white">{post.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                {post.excerpt}
              </p>
            </div>
            <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5 text-sky-400" /> {post.author}
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-sky-400">
                Read Article <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

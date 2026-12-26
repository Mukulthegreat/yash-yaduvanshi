import React from "react";
import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { AiBookFinderPanel } from "@/components/store/AiBookFinderModal";

export const metadata: Metadata = {
  title: "AI Book Finder",
  description:
    "Describe your learning goals and discover personalized book recommendations strictly from our live catalog.",
};

export default function AiFinderPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <div className="text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-purple-400/30 bg-purple-500/15 px-3.5 py-1 text-xs font-semibold text-purple-200">
          <Sparkles className="h-3.5 w-3.5" /> Catalog-Grounded AI Assistant
        </span>
        <h1 className="mt-4 font-[family-name:var(--font-display)] text-3xl font-bold text-white sm:text-4xl">
          AI Book Finder
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-300">
          Tell us what skill you want to master, your career focus, or study goal. We match you exclusively with real titles available in Yash Yaduvanshi&apos;s catalog.
        </p>
      </div>

      <div className="glass-panel mt-10 rounded-3xl p-6 sm:p-8">
        <AiBookFinderPanel />
      </div>
    </div>
  );
}

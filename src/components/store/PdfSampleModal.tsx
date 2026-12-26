"use client";

import React, { useState } from "react";
import { BookOpen, ExternalLink, Lock, X } from "lucide-react";

export function PdfSampleModal({
  slug,
  title,
  previewPageLimit,
}: {
  slug: string;
  title: string;
  previewPageLimit: number;
}) {
  const [open, setOpen] = useState(false);
  const sampleUrl = `/api/products/${encodeURIComponent(slug)}/sample`;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center justify-center gap-2 rounded-xl border border-sky-400/35 bg-sky-500/10 px-5 py-3 text-sm font-semibold text-sky-200 transition hover:bg-sky-500/20"
      >
        <BookOpen className="h-4 w-4" />
        Preview Free Sample ({previewPageLimit} Pages)
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
          <div
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />
          <div className="glass-panel relative z-10 flex h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-sky-400">
                  Free Sample Preview (First {previewPageLimit} Pages)
                </p>
                <h3 className="text-base font-bold text-white">{title}</h3>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={sampleUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Open PDF Tab
                </a>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-xl p-2 text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="relative flex-1 bg-slate-950">
              <iframe
                src={`${sampleUrl}#toolbar=0`}
                title={`${title} Free Sample`}
                className="h-full w-full border-0"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#070a14] px-5 py-3 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-emerald-400" />
                Remaining pages remain protected inside our private vault until purchase.
              </span>
              <span className="text-sky-300">Mobile-friendly PDF reader supported</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

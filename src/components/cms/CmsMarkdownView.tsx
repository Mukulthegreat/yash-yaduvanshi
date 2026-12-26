import React from "react";
import Link from "next/link";

function renderInlineFormatting(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function CmsMarkdownView({
  title,
  subtitle,
  contentMarkdown,
  updatedAt,
}: {
  title: string;
  subtitle?: string | null;
  contentMarkdown: string;
  updatedAt?: Date | null;
}) {
  const blocks = contentMarkdown.split(/\n\n+/);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="border-b border-white/10 pb-8">
        <span className="text-xs font-semibold uppercase tracking-widest text-sky-400">
          Yash Yaduvanshi • Official Policy & Info
        </span>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold text-white sm:text-4xl">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-2 text-base text-slate-300">{subtitle}</p>
        )}
        {updatedAt && (
          <p className="mt-3 text-xs text-slate-500">
            Last updated: {new Date(updatedAt).toLocaleDateString("en-IN")}
          </p>
        )}
      </div>

      <div className="glass-panel mt-8 space-y-5 rounded-3xl p-6 text-sm leading-relaxed text-slate-300 sm:p-10">
        {blocks.map((block, index) => {
          const trimmed = block.trim();
          if (trimmed.startsWith("### ")) {
            return (
              <h2
                key={index}
                className="pt-2 text-lg font-bold text-white"
              >
                {trimmed.replace("### ", "")}
              </h2>
            );
          }
          if (trimmed.startsWith("- ") || trimmed.startsWith("1. ")) {
            const lines = trimmed.split("\n");
            return (
              <ul key={index} className="space-y-2 pl-4">
                {lines.map((line, i) => (
                  <li key={i} className="list-disc text-slate-300">
                    {renderInlineFormatting(
                      line.replace(/^[-*]\s+/, "").replace(/^\d+\.\s+/, "")
                    )}
                  </li>
                ))}
              </ul>
            );
          }
          return (
            <p key={index} className="whitespace-pre-line">
              {renderInlineFormatting(trimmed)}
            </p>
          );
        })}

        <div className="border-t border-white/10 pt-6 text-xs text-slate-400">
          Need assistance?{" "}
          <Link href="/contact" className="text-sky-400 hover:underline">
            Contact our support team →
          </Link>
        </div>
      </div>
    </div>
  );
}

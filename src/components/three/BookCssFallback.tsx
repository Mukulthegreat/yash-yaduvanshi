"use client";

import React from "react";

export type Book3DVisualProps = {
  title: string;
  subtitle?: string | null;
  author?: string;
  accentColor?: string;
  secondaryColor?: string;
  badge?: string;
  className?: string;
};

export function BookCssFallback({
  title,
  subtitle,
  author = "Yash Yaduvanshi",
  accentColor = "#2563eb",
  secondaryColor = "#7c3aed",
  badge,
  className = "",
}: Book3DVisualProps) {
  return (
    <div
      className={`group relative mx-auto w-44 sm:w-52 select-none ${className}`}
      style={{ perspective: "1100px" }}
    >
      <div
        className="relative aspect-[3/4.2] w-full rounded-r-xl rounded-l-sm transition-transform duration-500 group-hover:[transform:rotateY(-14deg)_rotateX(4deg)_translateY(-6px)]"
        style={{
          transformStyle: "preserve-3d",
          transform: "rotateY(-20deg) rotateX(6deg)",
          background: `linear-gradient(145deg, #0b1124 0%, ${accentColor}35 55%, ${secondaryColor}45 100%)`,
          boxShadow: `-14px 24px 45px rgba(0,0,0,0.65), 0 0 28px ${accentColor}30`,
          border: "1px solid rgba(255,255,255,0.16)",
        }}
      >
        {/* Spine */}
        <div
          className="absolute inset-y-0 left-0 w-3.5 rounded-l-sm"
          style={{
            background: `linear-gradient(180deg, ${accentColor}, ${secondaryColor})`,
            boxShadow: "inset -2px 0 6px rgba(0,0,0,0.45)",
          }}
        />
        {/* Pages block illusion */}
        <div
          className="absolute top-1.5 bottom-1.5 -right-2 w-2 rounded-r-sm bg-gradient-to-r from-slate-200 via-slate-300 to-slate-400 opacity-90"
          style={{ transform: "translateZ(-6px)" }}
        />

        {/* Cover Content */}
        <div className="relative flex h-full flex-col justify-between p-5 pl-6">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[9px] font-semibold uppercase tracking-[0.22em] text-sky-300/90">
              Digital Edition
            </span>
            {badge && (
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-medium text-white">
                {badge}
              </span>
            )}
          </div>

          <div className="my-auto space-y-2">
            <div
              className="h-0.5 w-10 rounded-full"
              style={{
                background: `linear-gradient(90deg, ${accentColor}, ${secondaryColor})`,
              }}
            />
            <h3 className="line-clamp-3 text-base font-bold leading-snug tracking-tight text-white">
              {title}
            </h3>
            {subtitle && (
              <p className="line-clamp-2 text-[11px] leading-relaxed text-slate-300/85">
                {subtitle}
              </p>
            )}
          </div>

          <div className="border-t border-white/10 pt-2.5">
            <p className="text-[10px] font-medium tracking-wider text-slate-300">
              {author}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

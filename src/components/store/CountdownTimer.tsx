"use client";

import React, { useEffect, useState } from "react";

export function CountdownTimer({ endsAtIso }: { endsAtIso: string }) {
  const [remaining, setRemaining] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    expired: boolean;
  } | null>(null);

  useEffect(() => {
    function calc() {
      const diff = new Date(endsAtIso).getTime() - Date.now();
      if (diff <= 0) {
        return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
      }
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);
      return { days, hours, minutes, seconds, expired: false };
    }
    setRemaining(calc());
    const id = setInterval(() => setRemaining(calc()), 1000);
    return () => clearInterval(id);
  }, [endsAtIso]);

  if (!remaining || remaining.expired) return null;

  const units = [
    { label: "Days", val: remaining.days },
    { label: "Hrs", val: remaining.hours },
    { label: "Min", val: remaining.minutes },
    { label: "Sec", val: remaining.seconds },
  ];

  return (
    <div className="flex items-center gap-2">
      {units.map((u) => (
        <div
          key={u.label}
          className="flex min-w-[46px] flex-col items-center rounded-xl border border-white/15 bg-black/40 px-2 py-1.5"
        >
          <span className="font-mono text-sm font-bold text-white">
            {String(u.val).padStart(2, "0")}
          </span>
          <span className="text-[9px] uppercase tracking-wider text-slate-400">
            {u.label}
          </span>
        </div>
      ))}
    </div>
  );
}

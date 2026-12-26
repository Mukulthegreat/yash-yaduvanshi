"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

function VerifyInner() {
  const sp = useSearchParams();
  const token = sp.get("token") || "";
  const [status, setStatus] = useState("Verifying your email address...");

  useEffect(() => {
    if (!token) {
      setStatus("Verification token missing.");
      return;
    }
    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then((r) => r.json())
      .then((d: { message?: string; error?: string }) => {
        setStatus(d.message || d.error || "Verified.");
      })
      .catch(() => setStatus("Failed to verify email."));
  }, [token]);

  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <div className="glass-panel rounded-3xl p-8">
        <h1 className="text-xl font-bold text-white">Email Verification</h1>
        <p className="mt-3 text-sm text-sky-300">{status}</p>
        <Link
          href="/library"
          className="mt-6 inline-block rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white"
        >
          Go to My Digital Library
        </Link>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-sm">Verifying...</div>}>
      <VerifyInner />
    </Suspense>
  );
}

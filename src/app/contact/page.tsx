"use client";

import React, { useState } from "react";
import { CheckCircle2, Mail, MapPin, Send, ShieldCheck } from "lucide-react";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [websiteHoneypot, setWebsiteHoneypot] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          subject,
          message,
          website: websiteHoneypot,
        }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (res.ok) {
        setStatus({
          ok: true,
          text:
            data.message ||
            "Your message has been received. Our support team will respond shortly.",
        });
        setName("");
        setEmail("");
        setSubject("");
        setMessage("");
      } else {
        setStatus({
          ok: false,
          text: data.error || "Please check all fields and try again.",
        });
      }
    } catch {
      setStatus({ ok: false, text: "Network error sending message." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="border-b border-white/10 pb-8">
        <span className="text-xs font-semibold uppercase tracking-widest text-sky-400">
          Reader Support
        </span>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl font-bold text-white sm:text-4xl">
          Contact Us
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Questions about an order, download access, bulk/institutional licenses, or affiliate partnerships? Send us a message below.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <div className="glass-panel rounded-2xl p-6">
            <Mail className="h-5 w-5 text-sky-400" />
            <h2 className="mt-3 text-base font-bold text-white">
              Direct Digital Support
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Include your Order Number (e.g. YY-2026-...) for instant order lookup and download support.
            </p>
            <p className="mt-3 font-mono text-xs text-sky-300">
              support@yashyaduvanshi.com
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-6">
            <MapPin className="h-5 w-5 text-purple-400" />
            <h2 className="mt-3 text-base font-bold text-white">
              Global Digital Publishing
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Operating from India • Serving readers worldwide in INR (₹) & USD ($).
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-6">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
            <h2 className="mt-3 text-base font-bold text-white">
              Spam-Protected Form
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              All inquiries are saved directly in our support queue and reviewed in the Admin Dashboard.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="glass-panel space-y-4 rounded-3xl p-6 sm:p-8 lg:col-span-7"
        >
          {/* Honeypot field hidden from human users */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={websiteHoneypot}
            onChange={(e) => setWebsiteHoneypot(e.target.value)}
            className="hidden"
            aria-hidden="true"
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Full Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white focus:border-sky-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">
              Subject
            </label>
            <input
              type="text"
              required
              minLength={3}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Order inquiry, download help, partnership..."
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">
              Message
            </label>
            <textarea
              required
              minLength={10}
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us how we can assist..."
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-3.5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            {loading ? "Sending Message..." : "Send Message"}
          </button>

          {status && (
            <div
              className={`flex items-center gap-2 rounded-xl p-3 text-xs ${
                status.ok
                  ? "border border-emerald-400/30 bg-emerald-500/10 text-emerald-200"
                  : "border border-rose-400/30 bg-rose-500/10 text-rose-200"
              }`}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {status.text}
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

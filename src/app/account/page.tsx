"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Heart,
  Library,
  LogOut,
  Receipt,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";

export default function AccountPage() {
  const router = useRouter();
  const { user, userLoading, refreshUser, setCurrency } = useStore();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [preferredCurrency, setPreferredCurrency] = useState<"INR" | "USD">("INR");
  const [marketingOptIn, setMarketingOptIn] = useState(true);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passMsg, setPassMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPreferredCurrency(user.preferredCurrency);
    }
  }, [user]);

  async function updateProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileMsg(null);
    const res = await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "UPDATE_PROFILE",
        name,
        phone,
        preferredCurrency,
        marketingOptIn,
      }),
    });
    const d = (await res.json()) as { message?: string; error?: string };
    setProfileMsg(res.ok ? d.message || "Saved!" : d.error || "Failed");
    if (res.ok) {
      setCurrency(preferredCurrency);
      await refreshUser();
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setPassMsg(null);
    const res = await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CHANGE_PASSWORD",
        currentPassword,
        newPassword,
      }),
    });
    const d = (await res.json()) as { message?: string; error?: string };
    setPassMsg(res.ok ? d.message || "Password updated!" : d.error || "Failed");
    if (res.ok) {
      setCurrentPassword("");
      setNewPassword("");
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    await refreshUser();
    router.push("/");
  }

  if (!userLoading && !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="glass-panel rounded-3xl p-10">
          <User className="mx-auto h-10 w-10 text-sky-400" />
          <h1 className="mt-4 text-2xl font-bold text-white">My Account</h1>
          <p className="mt-2 text-sm text-slate-400">
            Sign in to manage your profile, password, orders, and digital library.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-block rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-3 text-sm font-semibold text-white"
          >
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-3xl font-bold text-white">
            My Account
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {user?.email} • Role: {user?.role}
          </p>
        </div>
        <div className="flex gap-2">
          {user?.role === "ADMIN" && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-xl bg-purple-600 px-4 py-2 text-xs font-semibold text-white"
            >
              <ShieldCheck className="h-4 w-4" /> Admin Dashboard
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </button>
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            href: "/library",
            icon: Library,
            title: "My Digital Library",
            desc: "Download purchased PDFs",
          },
          {
            href: "/orders",
            icon: Receipt,
            title: "Order History",
            desc: "Invoices & refund requests",
          },
          {
            href: "/wishlist",
            icon: Heart,
            title: "My Wishlist",
            desc: "Saved e-books & courses",
          },
          {
            href: "/affiliate",
            icon: Users,
            title: "Affiliate Program",
            desc: "Earn referral commissions",
          },
        ].map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="glass-panel glass-card-hover rounded-2xl p-5"
          >
            <card.icon className="h-5 w-5 text-sky-400" />
            <h2 className="mt-3 text-sm font-bold text-white">{card.title}</h2>
            <p className="mt-1 text-xs text-slate-400">{card.desc}</p>
          </Link>
        ))}
      </div>

      {/* Profile & Password Forms */}
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <form
          onSubmit={updateProfile}
          className="glass-panel space-y-4 rounded-3xl p-6"
        >
          <h2 className="text-lg font-bold text-white">
            Profile & Email Preferences
          </h2>
          <div>
            <label className="block text-xs text-slate-300">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-300">Phone</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 ..."
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-300">
              Preferred Currency
            </label>
            <select
              value={preferredCurrency}
              onChange={(e) =>
                setPreferredCurrency(e.target.value as "INR" | "USD")
              }
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#0b1124] px-4 py-2.5 text-sm text-white"
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <input
              type="checkbox"
              checked={marketingOptIn}
              onChange={(e) => setMarketingOptIn(e.target.checked)}
            />
            Receive new release emails & promotional updates
          </label>
          <button
            type="submit"
            className="rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-500"
          >
            Save Profile
          </button>
          {profileMsg && <p className="text-xs text-sky-300">{profileMsg}</p>}
        </form>

        <form
          onSubmit={changePassword}
          className="glass-panel space-y-4 rounded-3xl p-6"
        >
          <h2 className="text-lg font-bold text-white">Change Password</h2>
          <div>
            <label className="block text-xs text-slate-300">
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-300">
              New Password (min 8 characters)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm text-white"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-purple-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-purple-500"
          >
            Update Password
          </button>
          {passMsg && <p className="text-xs text-sky-300">{passMsg}</p>}
        </form>
      </div>
    </div>
  );
}

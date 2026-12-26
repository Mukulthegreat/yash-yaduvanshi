"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  FileText,
  Layers,
  Lock,
  Mail,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  ShieldAlert,
  Tag,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { formatMinorPrice, SupportedCurrency } from "@/lib/currency";

type AdminOverviewData = {
  metrics: {
    totalRevenueInr: number;
    totalRevenueUsd: number;
    totalPaidOrders: number;
    totalOrders: number;
    totalCustomers: number;
    totalProducts: number;
    pendingPaymentsCount: number;
    refundedCount: number;
    totalDownloadsCount: number;
  };
  monthlyRevenue: Array<{ month: string; amountInr: number }>;
  bestsellers: Array<{ itemTitle: string; salesCount: number }>;
  orders: Array<{
    id: string;
    orderNumber: string;
    customerName: string;
    customerEmail: string;
    currency: SupportedCurrency;
    totalMinor: number;
    paymentGateway: string;
    status: string;
    createdAt: string;
  }>;
  entitlements: Array<{
    id: string;
    orderId: string;
    recipientEmail: string;
    downloadCount: number;
    maxDownloads: number;
    isRevoked: boolean;
    revokedReason: string | null;
    expiresAt: string;
  }>;
  products: Array<{
    id: string;
    title: string;
    slug: string;
    subtitle: string | null;
    author: string;
    description: string;
    shortDescription: string;
    productType: "EBOOK" | "COURSE" | "RESOURCE" | "TEMPLATE" | "GUIDE";
    categoryId: string | null;
    priceInr: number;
    originalPriceInr: number | null;
    priceUsdCents: number;
    originalPriceUsdCents: number | null;
    language: string;
    fileFormat: string;
    pagesCount: number;
    previewPageLimit: number;
    maxDownloads: number;
    downloadExpiryDays: number;
    coverAccentColor: string;
    coverSecondaryColor: string;
    tableOfContents: string[];
    highlights: string[];
    tags: string[];
    privatePdfKey: string | null;
    samplePdfKey: string | null;
    isFeatured: boolean;
    isBestseller: boolean;
    isNewArrival: boolean;
    isPublished: boolean;
    isDemo: boolean;
  }>;
  categories: Array<{
    id: string;
    name: string;
    slug: string;
    description: string;
    accentColor: string;
    sortOrder: number;
    isActive: boolean;
  }>;
  customers: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    status: string;
    createdAt: string;
  }>;
  downloads: Array<{
    id: string;
    email: string;
    deliveryMethod: string;
    watermarkId: string;
    downloadedAt: string;
    productTitle: string | null;
  }>;
  refunds: Array<{
    id: string;
    orderId: string;
    email: string;
    reason: string;
    status: string;
    createdAt: string;
  }>;
  coupons: Array<{
    id: string;
    code: string;
    description: string;
    discountType: string;
    discountValue: number;
    usedCount: number;
    isActive: boolean;
  }>;
  campaigns: Array<{
    id: string;
    title: string;
    badgeText: string;
    discountPercent: number;
    endsAt: string;
    isActive: boolean;
  }>;
  affiliates: Array<{
    id: string;
    referralCode: string;
    commissionPercent: number;
    payoutDetails: string | null;
    status: string;
    userName: string;
    userEmail: string;
  }>;
  reviews: Array<{
    id: string;
    rating: number;
    title: string;
    comment: string;
    moderationStatus: string;
    productTitle: string;
    reviewerName: string;
  }>;
  subscribers: Array<{
    id: string;
    email: string;
    status: string;
    createdAt: string;
  }>;
  contacts: Array<{
    id: string;
    name: string;
    email: string;
    subject: string;
    message: string;
    status: string;
    createdAt: string;
  }>;
  cmsPages: Array<{
    id: string;
    slug: string;
    title: string;
    subtitle: string | null;
    contentMarkdown: string;
  }>;
  blogPosts: Array<{
    id: string;
    title: string;
    slug: string;
    publishedAt: string;
  }>;
  emailLogs: Array<{
    id: string;
    recipientEmail: string;
    subject: string;
    templateName: string;
    status: string;
    createdAt: string;
  }>;
  systemStatus: {
    database: string;
    storage: { provider: string; privatePathLabel: string };
    razorpayConfigured: boolean;
    stripeConfigured: boolean;
    emailConfigured: boolean;
    geminiConfigured: boolean;
  };
};

type AdminTab =
  | "overview"
  | "books"
  | "categories"
  | "orders"
  | "marketing"
  | "cms";

export default function AdminDashboardPage() {
  const { user, userLoading } = useStore();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // New Book Form
  const [bookTitle, setBookTitle] = useState("");
  const [bookSlug, setBookSlug] = useState("");
  const [bookShortDesc, setBookShortDesc] = useState("");
  const [bookDesc, setBookDesc] = useState("");
  const [bookType, setBookType] = useState<
    "EBOOK" | "COURSE" | "RESOURCE" | "TEMPLATE" | "GUIDE"
  >("EBOOK");
  const [bookCategoryId, setBookCategoryId] = useState("");
  const [bookPriceInr, setBookPriceInr] = useState(499);
  const [bookPriceUsdCents, setBookPriceUsdCents] = useState(900);
  const [bookIsDemo, setBookIsDemo] = useState(false);

  // Edit Book Modal State
  const [editingBook, setEditingBook] = useState<
    AdminOverviewData["products"][number] | null
  >(null);
  const [editTocText, setEditTocText] = useState("");
  const [editHighlightsText, setEditHighlightsText] = useState("");
  const [editTagsText, setEditTagsText] = useState("");

  // New / Edit Category Form
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [catName, setCatName] = useState("");
  const [catSlug, setCatSlug] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [catOrder, setCatOrder] = useState(11);

  // New Coupon Form
  const [couponCode, setCouponCode] = useState("");
  const [couponDiscount, setCouponDiscount] = useState(20);
  const [couponType, setCouponType] = useState<"PERCENT" | "FIXED_INR">(
    "PERCENT"
  );

  // New Campaign Form
  const [campTitle, setCampTitle] = useState("");
  const [campBadge, setCampBadge] = useState("LIMITED TIME OFFER");
  const [campDays, setCampDays] = useState(7);

  // CMS Editor
  const [selectedCmsSlug, setSelectedCmsSlug] = useState("about");
  const [cmsTitle, setCmsTitle] = useState("");
  const [cmsContent, setCmsContent] = useState("");

  // Blog Creator
  const [blogTitle, setBlogTitle] = useState("");
  const [blogExcerpt, setBlogExcerpt] = useState("");
  const [blogContent, setBlogContent] = useState("");

  const loadOverview = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (!res.ok) {
        const d = (await res.json()) as { error?: string };
        throw new Error(d.error || "Unauthorized");
      }
      const json = (await res.json()) as AdminOverviewData;
      setData(json);
      if (!bookCategoryId && json.categories[0]) {
        setBookCategoryId(json.categories[0].id);
      }
      const activeCms = json.cmsPages.find((p) => p.slug === selectedCmsSlug);
      if (activeCms && !cmsTitle) {
        setCmsTitle(activeCms.title);
        setCmsContent(activeCms.contentMarkdown);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load admin panel");
    }
  }, [bookCategoryId, selectedCmsSlug, cmsTitle]);

  useEffect(() => {
    if (!userLoading && user?.role === "ADMIN") {
      loadOverview();
    }
  }, [user, userLoading, loadOverview]);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }

  async function createBook(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/books", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: bookTitle,
        slug:
          bookSlug ||
          bookTitle
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, ""),
        shortDescription: bookShortDesc,
        description: bookDesc || bookShortDesc,
        productType: bookType,
        categoryId: bookCategoryId || null,
        priceInr: Number(bookPriceInr),
        priceUsdCents: Number(bookPriceUsdCents),
        isDemo: bookIsDemo,
        isPublished: true,
      }),
    });
    const d = (await res.json()) as { error?: string };
    if (res.ok) {
      notify("Book created! Now upload its PDF manuscript below.");
      setBookTitle("");
      setBookSlug("");
      setBookShortDesc("");
      setBookDesc("");
      loadOverview();
    } else {
      notify(d.error || "Error creating book");
    }
  }

  async function uploadBookFile(
    productId: string,
    fileKind: "ORIGINAL_PDF" | "SAMPLE_PDF" | "COVER_IMAGE",
    file: File
  ) {
    const fd = new FormData();
    fd.append("productId", productId);
    fd.append("fileKind", fileKind);
    fd.append("file", file);
    const res = await fetch("/api/admin/books", { method: "POST", body: fd });
    const d = (await res.json()) as { message?: string; error?: string };
    notify(res.ok ? d.message || "File uploaded!" : d.error || "Upload failed");
    loadOverview();
  }

  async function toggleBookFlag(
    product: AdminOverviewData["products"][number],
    field: "isPublished" | "isFeatured" | "isBestseller" | "isDemo"
  ) {
    await fetch("/api/admin/books", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...product,
        [field]: !product[field],
      }),
    });
    loadOverview();
  }

  function openEditBook(p: AdminOverviewData["products"][number]) {
    setEditingBook({ ...p });
    setEditTocText((p.tableOfContents || []).join("\n"));
    setEditHighlightsText((p.highlights || []).join("\n"));
    setEditTagsText((p.tags || []).join(", "));
  }

  async function saveEditedBook(e: React.FormEvent) {
    e.preventDefault();
    if (!editingBook) return;
    const res = await fetch("/api/admin/books", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editingBook.id,
        title: editingBook.title,
        slug: editingBook.slug,
        subtitle: editingBook.subtitle,
        author: editingBook.author,
        shortDescription: editingBook.shortDescription,
        description: editingBook.description,
        productType: editingBook.productType,
        categoryId: editingBook.categoryId,
        priceInr: Number(editingBook.priceInr),
        originalPriceInr: editingBook.originalPriceInr
          ? Number(editingBook.originalPriceInr)
          : null,
        priceUsdCents: Number(editingBook.priceUsdCents),
        originalPriceUsdCents: editingBook.originalPriceUsdCents
          ? Number(editingBook.originalPriceUsdCents)
          : null,
        language: editingBook.language,
        fileFormat: editingBook.fileFormat,
        pagesCount: Number(editingBook.pagesCount),
        previewPageLimit: Number(editingBook.previewPageLimit),
        maxDownloads: Number(editingBook.maxDownloads),
        downloadExpiryDays: Number(editingBook.downloadExpiryDays),
        coverAccentColor: editingBook.coverAccentColor,
        coverSecondaryColor: editingBook.coverSecondaryColor,
        tableOfContents: editTocText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        highlights: editHighlightsText
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
        tags: editTagsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        isFeatured: editingBook.isFeatured,
        isBestseller: editingBook.isBestseller,
        isNewArrival: editingBook.isNewArrival,
        isPublished: editingBook.isPublished,
        isDemo: editingBook.isDemo,
      }),
    });
    const d = (await res.json()) as { error?: string };
    if (res.ok) {
      notify("Book updated cleanly!");
      setEditingBook(null);
      loadOverview();
    } else {
      notify(d.error || "Failed to update book");
    }
  }

  async function deleteBook(id: string) {
    await fetch(`/api/admin/books?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    notify("Product deleted.");
    loadOverview();
  }

  async function createCategory(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...(editingCategoryId ? { id: editingCategoryId } : {}),
        name: catName,
        slug:
          catSlug ||
          catName
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, ""),
        description: catDesc,
        sortOrder: Number(catOrder),
        isActive: true,
      }),
    });
    if (res.ok) {
      setEditingCategoryId(null);
      setCatName("");
      setCatSlug("");
      setCatDesc("");
      notify("Category saved!");
      loadOverview();
    }
  }

  async function deleteCategory(id: string) {
    await fetch(`/api/admin/categories?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    notify("Category removed.");
    loadOverview();
  }

  async function adminOrderAction(payload: Record<string, unknown>) {
    const res = await fetch("/api/admin/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const d = (await res.json()) as { message?: string; error?: string };
    notify(d.message || d.error || "Order action updated.");
    loadOverview();
  }

  async function adminMarketingAction(payload: Record<string, unknown>) {
    const res = await fetch("/api/admin/marketing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      notify("Updated cleanly.");
      loadOverview();
    }
  }

  async function saveCmsPage(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/cms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "UPSERT_CMS_PAGE",
        slug: selectedCmsSlug,
        title: cmsTitle,
        contentMarkdown: cmsContent,
      }),
    });
    if (res.ok) {
      notify(`Updated /${selectedCmsSlug} page!`);
      loadOverview();
    }
  }

  async function publishBlogPost(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/cms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE_BLOG_POST",
        title: blogTitle,
        excerpt: blogExcerpt,
        contentMarkdown: blogContent,
        tags: ["Publishing", "Insights"],
      }),
    });
    if (res.ok) {
      setBlogTitle("");
      setBlogExcerpt("");
      setBlogContent("");
      notify("Blog post published!");
      loadOverview();
    }
  }

  if (!userLoading && (!user || user.role !== "ADMIN")) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="glass-panel rounded-3xl p-10">
          <Lock className="mx-auto h-10 w-10 text-rose-400" />
          <h1 className="mt-4 text-2xl font-bold text-white">
            Admin Access Restricted
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Sign in with your administrator credentials to manage products, private PDFs, orders, and analytics.
          </p>
          <Link
            href="/login"
            className="mt-6 inline-block rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white"
          >
            Sign In as Admin
          </Link>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-sm text-rose-300">
        {error}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-sm text-slate-400">
        Loading Admin Control Center...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-purple-400">
            Yash Yaduvanshi Operations
          </span>
          <h1 className="mt-1 font-[family-name:var(--font-display)] text-3xl font-bold text-white">
            Admin Dashboard
          </h1>
        </div>

        <button
          type="button"
          onClick={loadOverview}
          className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Data
        </button>
      </div>

      {toast && (
        <div className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-3 text-xs font-semibold text-emerald-200">
          <CheckCircle2 className="h-4 w-4" /> {toast}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {(
          [
            { id: "overview", label: "Analytics & System", icon: BarChart3 },
            { id: "books", label: "Books & PDF Vault", icon: BookOpen },
            { id: "categories", label: "Categories", icon: Layers },
            { id: "orders", label: "Orders & Downloads", icon: Package },
            { id: "marketing", label: "Customers, Coupons & Affiliates", icon: Tag },
            { id: "cms", label: "CMS, Legal & Support", icon: FileText },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
              tab === item.id
                ? "bg-gradient-to-r from-blue-600 to-purple-600 text-white"
                : "border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            <item.icon className="h-3.5 w-3.5" /> {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: OVERVIEW */}
      {tab === "overview" && (
        <div className="mt-8 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: "Verified Revenue (INR)",
                val: `₹${data.metrics.totalRevenueInr.toLocaleString("en-IN")}`,
                sub: `USD $${data.metrics.totalRevenueUsd}`,
              },
              {
                label: "Paid / Total Orders",
                val: `${data.metrics.totalPaidOrders} / ${data.metrics.totalOrders}`,
                sub: `Pending: ${data.metrics.pendingPaymentsCount} | Refunded: ${data.metrics.refundedCount}`,
              },
              {
                label: "Customers & Downloads",
                val: `${data.metrics.totalCustomers} Customers`,
                sub: `${data.metrics.totalDownloadsCount} Verified Downloads`,
              },
              {
                label: "Published Catalog",
                val: `${data.metrics.totalProducts} Products`,
                sub: `${data.categories.length} Active Categories`,
              },
            ].map((card) => (
              <div key={card.label} className="glass-panel rounded-2xl p-5">
                <p className="text-xs text-slate-400">{card.label}</p>
                <p className="mt-1 text-2xl font-bold text-white">{card.val}</p>
                <p className="mt-1 text-[11px] text-sky-400">{card.sub}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Monthly Revenue */}
            <div className="glass-panel rounded-2xl p-6">
              <h2 className="text-base font-bold text-white">
                Monthly Revenue (Real Paid Orders)
              </h2>
              {data.monthlyRevenue.length === 0 ? (
                <p className="mt-4 text-xs text-slate-400">
                  No verified paid orders recorded yet. Real revenue bars appear automatically as purchases complete.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {data.monthlyRevenue.map((m) => (
                    <div key={m.month} className="text-xs">
                      <div className="flex justify-between text-slate-300">
                        <span>{m.month}</span>
                        <span className="font-bold text-white">
                          ₹{m.amountInr.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-blue-500 to-purple-500"
                          style={{ width: "100%" }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* System & Integration Readiness */}
            <div className="glass-panel rounded-2xl p-6">
              <h2 className="text-base font-bold text-white">
                Production Integrations & Vault Status
              </h2>
              <div className="mt-4 space-y-2.5 text-xs">
                {[
                  {
                    label: `Database Engine (${data.systemStatus.database})`,
                    ok: true,
                    note:
                      data.systemStatus.database === "postgres"
                        ? "Connected to DATABASE_URL PostgreSQL"
                        : "Running local PGlite PostgreSQL; set DATABASE_URL for cloud Postgres",
                  },
                  {
                    label: `Private Digital Vault (${data.systemStatus.storage.provider})`,
                    ok: true,
                    note: data.systemStatus.storage.privatePathLabel,
                  },
                  {
                    label: "Razorpay Checkout & Signature Verification",
                    ok: data.systemStatus.razorpayConfigured,
                    note: data.systemStatus.razorpayConfigured
                      ? "Configured"
                      : "Set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, NEXT_PUBLIC_RAZORPAY_KEY_ID",
                  },
                  {
                    label: "Stripe International Payments",
                    ok: data.systemStatus.stripeConfigured,
                    note: data.systemStatus.stripeConfigured
                      ? "Configured"
                      : "Optional: set STRIPE_SECRET_KEY & NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY",
                  },
                  {
                    label: "Transactional Emails (Resend)",
                    ok: data.systemStatus.emailConfigured,
                    note: data.systemStatus.emailConfigured
                      ? "Configured"
                      : "Set RESEND_API_KEY in .env to deliver emails live",
                  },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-black/25 p-3"
                  >
                    <div>
                      <p className="font-semibold text-white">{s.label}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {s.note}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        s.ok
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      {s.ok ? "READY" : "NEEDS ENV"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: BOOKS MANAGEMENT & PDF UPLOAD */}
      {tab === "books" && (
        <div className="mt-8 space-y-8">
          <form
            onSubmit={createBook}
            className="glass-panel grid gap-4 rounded-3xl p-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            <h2 className="sm:col-span-2 lg:col-span-3 flex items-center gap-2 text-lg font-bold text-white">
              <Plus className="h-5 w-5 text-sky-400" /> Add New Digital Product
            </h2>
            <input
              type="text"
              required
              value={bookTitle}
              onChange={(e) => setBookTitle(e.target.value)}
              placeholder="Title"
              className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs text-white"
            />
            <input
              type="text"
              value={bookSlug}
              onChange={(e) => setBookSlug(e.target.value)}
              placeholder="Slug (auto if blank)"
              className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs text-white"
            />
            <select
              value={bookType}
              onChange={(e) =>
                setBookType(
                  e.target.value as
                    | "EBOOK"
                    | "COURSE"
                    | "RESOURCE"
                    | "TEMPLATE"
                    | "GUIDE"
                )
              }
              className="rounded-xl border border-white/15 bg-[#0b1124] px-3.5 py-2.5 text-xs text-white"
            >
              <option value="EBOOK">E-Book</option>
              <option value="COURSE">Course</option>
              <option value="GUIDE">Guide</option>
              <option value="TEMPLATE">Template</option>
              <option value="RESOURCE">Digital Resource</option>
            </select>
            <select
              value={bookCategoryId}
              onChange={(e) => setBookCategoryId(e.target.value)}
              className="rounded-xl border border-white/15 bg-[#0b1124] px-3.5 py-2.5 text-xs text-white"
            >
              {data.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="number"
              required
              min={0}
              value={bookPriceInr}
              onChange={(e) => setBookPriceInr(Number(e.target.value))}
              placeholder="Price INR (₹)"
              className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs text-white"
            />
            <input
              type="number"
              required
              min={0}
              value={bookPriceUsdCents}
              onChange={(e) => setBookPriceUsdCents(Number(e.target.value))}
              placeholder="Price USD Cents (e.g. 900)"
              className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs text-white"
            />
            <input
              type="text"
              required
              minLength={10}
              value={bookShortDesc}
              onChange={(e) => setBookShortDesc(e.target.value)}
              placeholder="Short description (min 10 chars)"
              className="sm:col-span-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs text-white"
            />
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={bookIsDemo}
                onChange={(e) => setBookIsDemo(e.target.checked)}
              />
              Mark as Demo Item
            </label>
            <textarea
              rows={2}
              value={bookDesc}
              onChange={(e) => setBookDesc(e.target.value)}
              placeholder="Full description..."
              className="sm:col-span-2 lg:col-span-3 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-xs text-white"
            />
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-2.5 text-xs font-semibold text-white"
            >
              Create Product
            </button>
          </form>

          <div className="space-y-3">
            {data.products.map((p) => (
              <div key={p.id} className="glass-panel rounded-2xl p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-white">{p.title}</h3>
                      <span className="rounded bg-white/10 px-2 py-0.5 text-[10px]">
                        {p.productType}
                      </span>
                      {p.isDemo && (
                        <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] text-amber-200">
                          Demo
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      ₹{p.priceInr} / ${(p.priceUsdCents / 100).toFixed(2)} • Private PDF:{" "}
                      {p.privatePdfKey ? "Uploaded ✓" : "Missing"} • Sample:{" "}
                      {p.samplePdfKey ? "Ready ✓" : "Missing"}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleBookFlag(p, "isPublished")}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                        p.isPublished
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-white/10 text-slate-400"
                      }`}
                    >
                      {p.isPublished ? "Published" : "Draft"}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleBookFlag(p, "isFeatured")}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                        p.isFeatured
                          ? "bg-sky-500/20 text-sky-300"
                          : "bg-white/10 text-slate-400"
                      }`}
                    >
                      Featured
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleBookFlag(p, "isBestseller")}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                        p.isBestseller
                          ? "bg-amber-500/20 text-amber-300"
                          : "bg-white/10 text-slate-400"
                      }`}
                    >
                      Bestseller
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleBookFlag(p, "isDemo")}
                      className="rounded-lg bg-white/10 px-2.5 py-1 text-[11px] text-slate-300"
                    >
                      {p.isDemo ? "Mark Real" : "Mark Demo"}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditBook(p)}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-600/20 px-2.5 py-1 text-[11px] font-semibold text-sky-300 hover:bg-blue-600/35"
                    >
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteBook(p.id)}
                      className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Secure PDF / Sample / Cover Upload Controls */}
                <div className="mt-4 flex flex-wrap gap-3 border-t border-white/10 pt-3 text-[11px]">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-slate-200 hover:bg-white/10">
                    <Upload className="h-3.5 w-3.5 text-sky-400" /> Upload Paid PDF
                    <input
                      type="file"
                      accept="application/pdf"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadBookFile(p.id, "ORIGINAL_PDF", f);
                      }}
                    />
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-slate-200 hover:bg-white/10">
                    <Upload className="h-3.5 w-3.5 text-purple-400" /> Upload Sample PDF
                    <input
                      type="file"
                      accept="application/pdf"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadBookFile(p.id, "SAMPLE_PDF", f);
                      }}
                    />
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-slate-200 hover:bg-white/10">
                    <Upload className="h-3.5 w-3.5 text-emerald-400" /> Upload Cover Image
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) uploadBookFile(p.id, "COVER_IMAGE", f);
                      }}
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: CATEGORIES */}
      {tab === "categories" && (
        <div className="mt-8 space-y-6">
          <form
            onSubmit={createCategory}
            className="glass-panel grid gap-3 rounded-3xl p-6 sm:grid-cols-4"
          >
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Category Name"
              className="rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs text-white"
            />
            <input
              type="text"
              value={catSlug}
              onChange={(e) => setCatSlug(e.target.value)}
              placeholder="Slug (auto)"
              className="rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs text-white"
            />
            <input
              type="number"
              value={catOrder}
              onChange={(e) => setCatOrder(Number(e.target.value))}
              placeholder="Sort order"
              className="rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs text-white"
            />
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white"
            >
              {editingCategoryId ? "Save Category" : "Add Category"}
            </button>
            {editingCategoryId && (
              <button
                type="button"
                onClick={() => {
                  setEditingCategoryId(null);
                  setCatName("");
                  setCatSlug("");
                  setCatDesc("");
                }}
                className="sm:col-span-4 text-left text-xs text-slate-400 hover:text-white"
              >
                Cancel editing category
              </button>
            )}
            <input
              type="text"
              required
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Category description..."
              className="sm:col-span-4 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs text-white"
            />
          </form>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.categories.map((cat) => (
              <div
                key={cat.id}
                className="glass-panel flex items-start justify-between gap-3 rounded-2xl p-4"
              >
                <div>
                  <p className="text-sm font-bold text-white">
                    #{cat.sortOrder} • {cat.name}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">{cat.description}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCategoryId(cat.id);
                      setCatName(cat.name);
                      setCatSlug(cat.slug);
                      setCatDesc(cat.description);
                      setCatOrder(cat.sortOrder);
                    }}
                    aria-label="Edit category"
                    className="rounded-lg p-1.5 text-sky-400 hover:bg-blue-500/15"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCategory(cat.id)}
                    aria-label="Delete category"
                    className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: ORDERS, DOWNLOADS & REFUNDS */}
      {tab === "orders" && (
        <div className="mt-8 space-y-8">
          <div className="glass-panel overflow-x-auto rounded-2xl p-5">
            <h2 className="mb-4 text-base font-bold text-white">
              Orders ({data.orders.length})
            </h2>
            {data.orders.length === 0 ? (
              <p className="text-xs text-slate-400">No orders placed yet.</p>
            ) : (
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="border-b border-white/10 text-slate-400">
                  <tr>
                    <th className="py-2">Order</th>
                    <th className="py-2">Customer</th>
                    <th className="py-2">Amount</th>
                    <th className="py-2">Gateway / Status</th>
                    <th className="py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.orders.map((ord) => (
                    <tr key={ord.id} className="border-b border-white/5">
                      <td className="py-3 font-mono text-white">
                        {ord.orderNumber}
                      </td>
                      <td className="py-3">
                        {ord.customerName}
                        <div className="text-[11px] text-slate-400">
                          {ord.customerEmail}
                        </div>
                      </td>
                      <td className="py-3 font-bold text-white">
                        {formatMinorPrice(ord.totalMinor, ord.currency)}
                      </td>
                      <td className="py-3">
                        {ord.paymentGateway} •{" "}
                        <span className="font-semibold text-sky-300">
                          {ord.status}
                        </span>
                      </td>
                      <td className="py-3">
                        {ord.status === "PAID" && (
                          <button
                            type="button"
                            onClick={() =>
                              adminOrderAction({
                                action: "RESEND_EMAIL",
                                orderId: ord.id,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] text-white hover:bg-white/15"
                          >
                            <Mail className="h-3 w-3" /> Resend Email
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Entitlements Revocation Control */}
          <div className="glass-panel overflow-x-auto rounded-2xl p-5">
            <h2 className="mb-4 text-base font-bold text-white">
              Digital Access Entitlements ({data.entitlements.length})
            </h2>
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="border-b border-white/10 text-slate-400">
                <tr>
                  <th className="py-2">Recipient</th>
                  <th className="py-2">Usage</th>
                  <th className="py-2">Status</th>
                  <th className="py-2">Control</th>
                </tr>
              </thead>
              <tbody>
                {data.entitlements.map((e) => (
                  <tr key={e.id} className="border-b border-white/5">
                    <td className="py-2.5">{e.recipientEmail}</td>
                    <td className="py-2.5">
                      {e.downloadCount} / {e.maxDownloads}
                    </td>
                    <td className="py-2.5">
                      {e.isRevoked ? "REVOKED" : "ACTIVE"}
                    </td>
                    <td className="py-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          adminOrderAction({
                            action: "TOGGLE_REVOKE",
                            entitlementId: e.id,
                            revoke: !e.isRevoked,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] text-white"
                      >
                        <ShieldAlert className="h-3 w-3 text-amber-300" />
                        {e.isRevoked ? "Restore Access" : "Revoke Access"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Refund Requests */}
          {data.refunds.length > 0 && (
            <div className="glass-panel rounded-2xl p-5">
              <h2 className="mb-3 text-base font-bold text-white">
                Refund Requests
              </h2>
              <div className="space-y-3">
                {data.refunds.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 p-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-white">{r.email}</p>
                      <p className="text-slate-300">{r.reason}</p>
                    </div>
                    <div className="flex gap-2">
                      {r.status === "PENDING" ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              adminOrderAction({
                                action: "RESOLVE_REFUND",
                                refundId: r.id,
                                refundStatus: "APPROVED",
                              })
                            }
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-white"
                          >
                            Approve & Revoke
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              adminOrderAction({
                                action: "RESOLVE_REFUND",
                                refundId: r.id,
                                refundStatus: "REJECTED",
                              })
                            }
                            className="rounded-lg bg-rose-600 px-3 py-1.5 text-white"
                          >
                            Reject
                          </button>
                        </>
                      ) : (
                        <span className="font-semibold text-sky-300">
                          {r.status}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: MARKETING, CUSTOMERS, AFFILIATES & REVIEWS */}
      {tab === "marketing" && (
        <div className="mt-8 space-y-8">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Coupons */}
            <div className="glass-panel rounded-2xl p-5">
              <h2 className="text-base font-bold text-white">Coupons</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  adminMarketingAction({
                    action: "CREATE_COUPON",
                    code: couponCode,
                    discountType: couponType,
                    discountValue: couponDiscount,
                  });
                  setCouponCode("");
                }}
                className="mt-3 flex flex-wrap gap-2"
              >
                <input
                  type="text"
                  required
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="CODE"
                  className="w-28 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs uppercase text-white"
                />
                <select
                  value={couponType}
                  onChange={(e) =>
                    setCouponType(e.target.value as "PERCENT" | "FIXED_INR")
                  }
                  className="rounded-xl border border-white/15 bg-[#0b1124] px-2.5 py-2 text-xs text-white"
                >
                  <option value="PERCENT">% Off</option>
                  <option value="FIXED_INR">₹ Flat</option>
                </select>
                <input
                  type="number"
                  required
                  value={couponDiscount}
                  onChange={(e) => setCouponDiscount(Number(e.target.value))}
                  className="w-20 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white"
                >
                  Create
                </button>
              </form>
              <div className="mt-4 space-y-2 text-xs">
                {data.coupons.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-xl border border-white/10 p-2.5"
                  >
                    <span>
                      <strong className="font-mono text-sky-300">{c.code}</strong>{" "}
                      ({c.discountValue}
                      {c.discountType === "PERCENT" ? "%" : "₹"}) • Used {c.usedCount}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        adminMarketingAction({
                          action: "TOGGLE_COUPON",
                          couponId: c.id,
                          isActive: !c.isActive,
                        })
                      }
                      className="rounded bg-white/10 px-2 py-1 text-[11px]"
                    >
                      {c.isActive ? "Active" : "Paused"}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Campaigns */}
            <div className="glass-panel rounded-2xl p-5">
              <h2 className="text-base font-bold text-white">
                Promotional Campaigns
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const endsAt = new Date(
                    Date.now() + campDays * 24 * 60 * 60 * 1000
                  ).toISOString();
                  adminMarketingAction({
                    action: "CREATE_CAMPAIGN",
                    title: campTitle,
                    badgeText: campBadge,
                    endsAt,
                  });
                  setCampTitle("");
                }}
                className="mt-3 flex flex-wrap gap-2"
              >
                <input
                  type="text"
                  required
                  value={campTitle}
                  onChange={(e) => setCampTitle(e.target.value)}
                  placeholder="Campaign Title"
                  className="flex-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white"
                />
                <input
                  type="number"
                  value={campDays}
                  onChange={(e) => setCampDays(Number(e.target.value))}
                  placeholder="Days"
                  className="w-16 rounded-xl border border-white/15 bg-white/5 px-2.5 py-2 text-xs text-white"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-purple-600 px-3.5 py-2 text-xs font-semibold text-white"
                >
                  Launch
                </button>
              </form>
              <div className="mt-4 space-y-2 text-xs">
                {data.campaigns.map((camp) => (
                  <div
                    key={camp.id}
                    className="rounded-xl border border-white/10 p-2.5"
                  >
                    <p className="font-semibold text-white">{camp.title}</p>
                    <p className="text-[11px] text-slate-400">
                      Ends {new Date(camp.endsAt).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Affiliates & Reviews */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="glass-panel rounded-2xl p-5">
              <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-white">
                <Users className="h-4 w-4 text-sky-400" /> Affiliate Partners
              </h2>
              {data.affiliates.length === 0 ? (
                <p className="text-xs text-slate-400">No affiliate applications yet.</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {data.affiliates.map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between rounded-xl border border-white/10 p-3"
                    >
                      <div>
                        <p className="font-bold text-white">
                          {a.referralCode} • {a.userName}
                        </p>
                        <p className="text-slate-400">
                          {a.commissionPercent}% • {a.status}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          adminMarketingAction({
                            action: "UPDATE_AFFILIATE",
                            affiliateId: a.id,
                            affiliateStatus:
                              a.status === "APPROVED" ? "SUSPENDED" : "APPROVED",
                          })
                        }
                        className="rounded-lg bg-blue-600 px-3 py-1 text-[11px] text-white"
                      >
                        {a.status === "APPROVED" ? "Suspend" : "Approve"}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="glass-panel rounded-2xl p-5">
              <h2 className="mb-3 text-base font-bold text-white">
                Verified Review Moderation
              </h2>
              {data.reviews.length === 0 ? (
                <p className="text-xs text-slate-400">No customer reviews pending.</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {data.reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-xl border border-white/10 p-3"
                    >
                      <p className="font-semibold text-white">
                        {rev.title} ({rev.rating}★) — {rev.moderationStatus}
                      </p>
                      <p className="mt-1 text-slate-300">{rev.comment}</p>
                      <div className="mt-2 flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            adminMarketingAction({
                              action: "MODERATE_REVIEW",
                              reviewId: rev.id,
                              moderationStatus: "APPROVED",
                            })
                          }
                          className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] text-white"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            adminMarketingAction({
                              action: "MODERATE_REVIEW",
                              reviewId: rev.id,
                              moderationStatus: "REJECTED",
                            })
                          }
                          className="rounded bg-rose-600 px-2.5 py-1 text-[11px] text-white"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Customers & Newsletter */}
          <div className="glass-panel rounded-2xl p-5">
            <h2 className="mb-3 text-base font-bold text-white">
              Customers ({data.customers.length}) & Subscribers ({data.subscribers.length})
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
              {data.customers.map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between rounded-xl border border-white/10 p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-white">{u.name}</p>
                    <p className="truncate text-slate-400">{u.email}</p>
                  </div>
                  {u.role !== "ADMIN" && (
                    <button
                      type="button"
                      onClick={() =>
                        adminMarketingAction({
                          action: "UPDATE_CUSTOMER_STATUS",
                          userId: u.id,
                          userStatus:
                            u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE",
                        })
                      }
                      className="rounded bg-white/10 px-2.5 py-1 text-[11px]"
                    >
                      {u.status}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: CMS, LEGAL POLICIES, BLOG & SUPPORT */}
      {tab === "cms" && (
        <div className="mt-8 space-y-8">
          <div className="grid gap-6 lg:grid-cols-2">
            <form
              onSubmit={saveCmsPage}
              className="glass-panel space-y-3 rounded-2xl p-5"
            >
              <h2 className="text-base font-bold text-white">
                Edit CMS & Legal Policy Pages
              </h2>
              <select
                value={selectedCmsSlug}
                onChange={(e) => {
                  const slug = e.target.value;
                  setSelectedCmsSlug(slug);
                  const found = data.cmsPages.find((p) => p.slug === slug);
                  if (found) {
                    setCmsTitle(found.title);
                    setCmsContent(found.contentMarkdown);
                  }
                }}
                className="w-full rounded-xl border border-white/15 bg-[#0b1124] px-3 py-2 text-xs text-white"
              >
                {data.cmsPages.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    /{p.slug} — {p.title}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={cmsTitle}
                onChange={(e) => setCmsTitle(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white"
              />
              <textarea
                rows={7}
                required
                value={cmsContent}
                onChange={(e) => setCmsContent(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-white/5 p-3 text-xs text-white"
              />
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Save Policy / Page
              </button>
            </form>

            <form
              onSubmit={publishBlogPost}
              className="glass-panel space-y-3 rounded-2xl p-5"
            >
              <h2 className="text-base font-bold text-white">
                Publish New Blog Post
              </h2>
              <input
                type="text"
                required
                value={blogTitle}
                onChange={(e) => setBlogTitle(e.target.value)}
                placeholder="Blog title"
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                required
                value={blogExcerpt}
                onChange={(e) => setBlogExcerpt(e.target.value)}
                placeholder="Short excerpt"
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white"
              />
              <textarea
                rows={6}
                required
                value={blogContent}
                onChange={(e) => setBlogContent(e.target.value)}
                placeholder="Article paragraphs..."
                className="w-full rounded-xl border border-white/15 bg-white/5 p-3 text-xs text-white"
              />
              <button
                type="submit"
                className="rounded-xl bg-purple-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Publish Blog Post
              </button>
            </form>
          </div>

          <div className="glass-panel rounded-2xl p-5">
            <h2 className="mb-3 text-base font-bold text-white">
              Contact & Support Messages ({data.contacts.length})
            </h2>
            {data.contacts.length === 0 ? (
              <p className="text-xs text-slate-400">No support inquiries yet.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {data.contacts.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 p-3"
                  >
                    <div>
                      <p className="font-bold text-white">
                        {c.subject} — {c.name} ({c.email})
                      </p>
                      <p className="mt-1 text-slate-300">{c.message}</p>
                    </div>
                    <span className="rounded bg-white/10 px-2.5 py-1 text-[11px] text-sky-300">
                      {c.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* EDIT BOOK MODAL */}
      {editingBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form
            onSubmit={saveEditedBook}
            className="glass-panel max-h-[90vh] w-full max-w-3xl space-y-4 overflow-y-auto rounded-3xl p-6"
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="text-lg font-bold text-white">
                Edit Digital Product
              </h2>
              <button
                type="button"
                onClick={() => setEditingBook(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] text-slate-300">Title</label>
                <input
                  type="text"
                  required
                  value={editingBook.title}
                  onChange={(e) =>
                    setEditingBook({ ...editingBook, title: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-300">Slug</label>
                <input
                  type="text"
                  required
                  value={editingBook.slug}
                  onChange={(e) =>
                    setEditingBook({ ...editingBook, slug: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-300">Subtitle</label>
                <input
                  type="text"
                  value={editingBook.subtitle || ""}
                  onChange={(e) =>
                    setEditingBook({ ...editingBook, subtitle: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-300">Author</label>
                <input
                  type="text"
                  required
                  value={editingBook.author}
                  onChange={(e) =>
                    setEditingBook({ ...editingBook, author: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-300">Format Type</label>
                <select
                  value={editingBook.productType}
                  onChange={(e) =>
                    setEditingBook({
                      ...editingBook,
                      productType: e.target.value as AdminOverviewData["products"][number]["productType"],
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b1124] px-3 py-2 text-xs text-white"
                >
                  <option value="EBOOK">E-Book</option>
                  <option value="COURSE">Course</option>
                  <option value="GUIDE">Guide</option>
                  <option value="TEMPLATE">Template</option>
                  <option value="RESOURCE">Digital Resource</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-300">Category</label>
                <select
                  value={editingBook.categoryId || ""}
                  onChange={(e) =>
                    setEditingBook({
                      ...editingBook,
                      categoryId: e.target.value || null,
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-[#0b1124] px-3 py-2 text-xs text-white"
                >
                  {data.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-slate-300">Price INR (₹)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={editingBook.priceInr}
                  onChange={(e) =>
                    setEditingBook({
                      ...editingBook,
                      priceInr: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-300">
                  Original Price INR (₹, optional)
                </label>
                <input
                  type="number"
                  min={0}
                  value={editingBook.originalPriceInr ?? ""}
                  onChange={(e) =>
                    setEditingBook({
                      ...editingBook,
                      originalPriceInr: e.target.value
                        ? Number(e.target.value)
                        : null,
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-300">
                  Price USD Cents (900 = $9)
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={editingBook.priceUsdCents}
                  onChange={(e) =>
                    setEditingBook({
                      ...editingBook,
                      priceUsdCents: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-300">
                  Preview Pages Limit
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={editingBook.previewPageLimit}
                  onChange={(e) =>
                    setEditingBook({
                      ...editingBook,
                      previewPageLimit: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-300">
                  Pages Count
                </label>
                <input
                  type="number"
                  min={1}
                  value={editingBook.pagesCount}
                  onChange={(e) =>
                    setEditingBook({
                      ...editingBook,
                      pagesCount: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-300">
                  Max Downloads Per Buyer
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={editingBook.maxDownloads}
                  onChange={(e) =>
                    setEditingBook({
                      ...editingBook,
                      maxDownloads: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-slate-300">
                Short Description
              </label>
              <input
                type="text"
                required
                minLength={10}
                value={editingBook.shortDescription}
                onChange={(e) =>
                  setEditingBook({
                    ...editingBook,
                    shortDescription: e.target.value,
                  })
                }
                className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white"
              />
            </div>

            <div>
              <label className="block text-[11px] text-slate-300">
                Full Description
              </label>
              <textarea
                rows={3}
                required
                minLength={10}
                value={editingBook.description}
                onChange={(e) =>
                  setEditingBook({
                    ...editingBook,
                    description: e.target.value,
                  })
                }
                className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 p-3 text-xs text-white"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] text-slate-300">
                  Table of Contents (one chapter per line)
                </label>
                <textarea
                  rows={4}
                  value={editTocText}
                  onChange={(e) => setEditTocText(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 p-2.5 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-300">
                  Key Highlights (one per line)
                </label>
                <textarea
                  rows={4}
                  value={editHighlightsText}
                  onChange={(e) => setEditHighlightsText(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 p-2.5 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-slate-300">
                Tags (comma separated)
              </label>
              <input
                type="text"
                value={editTagsText}
                onChange={(e) => setEditTagsText(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-white/10 pt-3">
              <button
                type="button"
                onClick={() => setEditingBook(null)}
                className="rounded-xl border border-white/15 px-4 py-2 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-5 py-2 text-xs font-semibold text-white"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

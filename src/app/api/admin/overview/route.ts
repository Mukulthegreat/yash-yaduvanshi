import { NextResponse } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { ensureDbReady, getDatabaseMode } from "@/db";
import {
  affiliates,
  blogPosts,
  campaigns,
  categories,
  cmsPages,
  contactMessages,
  coupons,
  downloadEntitlements,
  downloadLogs,
  emailLogs,
  newsletterSubscribers,
  orderItems,
  orders,
  products,
  refundRequests,
  reviews,
  users,
} from "@/db/schema";
import { requireAdminUser } from "@/lib/auth";
import { getStorageModeInfo } from "@/lib/storage";
import { isRazorpayConfigured } from "@/lib/payments/razorpay";
import { isStripeConfigured } from "@/lib/payments/stripe";
import { isEmailProviderConfigured } from "@/lib/email";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const db = await ensureDbReady();

  const [
    allOrders,
    allProducts,
    allCategories,
    allCustomers,
    allDownloads,
    allEntitlements,
    allRefunds,
    allCoupons,
    allCampaigns,
    allAffiliates,
    allReviews,
    allSubscribers,
    allContacts,
    allCms,
    allBlogs,
    recentEmails,
    bestsellerRows,
  ] = await Promise.all([
    db.select().from(orders).orderBy(desc(orders.createdAt)).limit(100),
    db.select().from(products).orderBy(desc(products.createdAt)),
    db.select().from(categories).orderBy(categories.sortOrder),
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        status: users.status,
        emailVerifiedAt: users.emailVerifiedAt,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(desc(users.createdAt))
      .limit(100),
    db
      .select({
        id: downloadLogs.id,
        email: downloadLogs.email,
        deliveryMethod: downloadLogs.deliveryMethod,
        watermarkId: downloadLogs.watermarkId,
        downloadedAt: downloadLogs.downloadedAt,
        productTitle: products.title,
      })
      .from(downloadLogs)
      .leftJoin(products, eq(downloadLogs.productId, products.id))
      .orderBy(desc(downloadLogs.downloadedAt))
      .limit(50),
    db.select().from(downloadEntitlements).orderBy(desc(downloadEntitlements.createdAt)).limit(100),
    db.select().from(refundRequests).orderBy(desc(refundRequests.createdAt)),
    db.select().from(coupons).orderBy(desc(coupons.createdAt)),
    db.select().from(campaigns).orderBy(desc(campaigns.createdAt)),
    db
      .select({
        id: affiliates.id,
        userId: affiliates.userId,
        referralCode: affiliates.referralCode,
        commissionPercent: affiliates.commissionPercent,
        payoutDetails: affiliates.payoutDetails,
        status: affiliates.status,
        createdAt: affiliates.createdAt,
        userName: users.name,
        userEmail: users.email,
      })
      .from(affiliates)
      .innerJoin(users, eq(affiliates.userId, users.id))
      .orderBy(desc(affiliates.createdAt)),
    db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        title: reviews.title,
        comment: reviews.comment,
        moderationStatus: reviews.moderationStatus,
        createdAt: reviews.createdAt,
        productTitle: products.title,
        reviewerName: users.name,
      })
      .from(reviews)
      .innerJoin(products, eq(reviews.productId, products.id))
      .innerJoin(users, eq(reviews.userId, users.id))
      .orderBy(desc(reviews.createdAt)),
    db.select().from(newsletterSubscribers).orderBy(desc(newsletterSubscribers.createdAt)).limit(100),
    db.select().from(contactMessages).orderBy(desc(contactMessages.createdAt)).limit(100),
    db.select().from(cmsPages),
    db.select().from(blogPosts).orderBy(desc(blogPosts.publishedAt)),
    db.select().from(emailLogs).orderBy(desc(emailLogs.createdAt)).limit(40),
    db
      .select({
        itemTitle: orderItems.itemTitle,
        salesCount: sql<number>`count(*)::int`,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(eq(orders.status, "PAID"))
      .groupBy(orderItems.itemTitle)
      .orderBy(desc(sql`count(*)`))
      .limit(5),
  ]);

  const paidOrders = allOrders.filter((o) => o.status === "PAID");
  const totalRevenueInrMinor = paidOrders
    .filter((o) => o.currency === "INR")
    .reduce((sum, o) => sum + o.totalMinor, 0);
  const totalRevenueUsdMinor = paidOrders
    .filter((o) => o.currency === "USD")
    .reduce((sum, o) => sum + o.totalMinor, 0);
  const pendingPaymentsCount = allOrders.filter(
    (o) => o.status === "PENDING"
  ).length;
  const refundedCount = allOrders.filter((o) => o.status === "REFUNDED").length;

  // Monthly revenue chart series computed strictly from real paid orders
  const monthlyMap = new Map<string, number>();
  for (const ord of paidOrders) {
    const key = (ord.paidAt ?? ord.createdAt).toISOString().slice(0, 7);
    const inrEquiv =
      ord.currency === "INR" ? ord.totalMinor / 100 : (ord.totalMinor / 100) * 84;
    monthlyMap.set(key, (monthlyMap.get(key) ?? 0) + Math.round(inrEquiv));
  }
  const monthlyRevenue = Array.from(monthlyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, amountInr]) => ({ month, amountInr }));

  return NextResponse.json({
    metrics: {
      totalRevenueInr: Math.round(totalRevenueInrMinor / 100),
      totalRevenueUsd: Number((totalRevenueUsdMinor / 100).toFixed(2)),
      totalPaidOrders: paidOrders.length,
      totalOrders: allOrders.length,
      totalCustomers: allCustomers.filter((c) => c.role !== "ADMIN").length,
      totalProducts: allProducts.length,
      pendingPaymentsCount,
      refundedCount,
      totalDownloadsCount: allDownloads.length,
    },
    monthlyRevenue,
    bestsellers: bestsellerRows,
    orders: allOrders,
    entitlements: allEntitlements,
    products: allProducts,
    categories: allCategories,
    customers: allCustomers,
    downloads: allDownloads,
    refunds: allRefunds,
    coupons: allCoupons,
    campaigns: allCampaigns,
    affiliates: allAffiliates,
    reviews: allReviews,
    subscribers: allSubscribers,
    contacts: allContacts,
    cmsPages: allCms,
    blogPosts: allBlogs,
    emailLogs: recentEmails,
    systemStatus: {
      database: getDatabaseMode(),
      storage: getStorageModeInfo(),
      razorpayConfigured: isRazorpayConfigured(),
      stripeConfigured: isStripeConfigured(),
      emailConfigured: isEmailProviderConfigured(),
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    },
  });
}

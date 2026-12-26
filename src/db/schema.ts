import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    role: text("role").notNull().default("CUSTOMER"), // CUSTOMER | AFFILIATE | ADMIN
    emailVerifiedAt: timestamp("email_verified_at"),
    phone: text("phone"),
    preferredCurrency: text("preferred_currency").notNull().default("INR"),
    marketingOptIn: boolean("marketing_opt_in").notNull().default(true),
    status: text("status").notNull().default("ACTIVE"), // ACTIVE | SUSPENDED
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [index("users_email_idx").on(table.email)]
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("sessions_user_idx").on(table.userId),
    index("sessions_token_idx").on(table.tokenHash),
  ]
);

export const authTokens = pgTable(
  "auth_tokens",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(), // VERIFY_EMAIL | RESET_PASSWORD
    tokenHash: text("token_hash").notNull().unique(),
    expiresAt: timestamp("expires_at").notNull(),
    usedAt: timestamp("used_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("auth_tokens_hash_idx").on(table.tokenHash)]
);

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull().unique(),
    description: text("description").notNull(),
    imageUrl: text("image_url"),
    accentColor: text("accent_color").notNull().default("#3b82f6"),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [index("categories_slug_idx").on(table.slug)]
);

export const products = pgTable(
  "products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull(),
    slug: text("slug").notNull().unique(),
    subtitle: text("subtitle"),
    author: text("author").notNull().default("Yash Yaduvanshi"),
    description: text("description").notNull(),
    shortDescription: text("short_description").notNull(),
    productType: text("product_type").notNull().default("EBOOK"), // EBOOK | COURSE | RESOURCE | TEMPLATE | GUIDE
    categoryId: uuid("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    priceInr: integer("price_inr").notNull(), // Whole INR e.g. 499
    originalPriceInr: integer("original_price_inr"),
    priceUsdCents: integer("price_usd_cents").notNull(), // Cents e.g. 900 ($9.00)
    originalPriceUsdCents: integer("original_price_usd_cents"),
    language: text("language").notNull().default("English"),
    pagesCount: integer("pages_count").notNull().default(120),
    fileFormat: text("file_format").notNull().default("PDF"),
    fileSizeLabel: text("file_size_label").notNull().default("8.5 MB"),
    coverImageUrl: text("cover_image_url"),
    coverAccentColor: text("cover_accent_color").notNull().default("#2563eb"),
    coverSecondaryColor: text("cover_secondary_color").notNull().default("#7c3aed"),
    spineText: text("spine_text"),
    tableOfContents: jsonb("table_of_contents").$type<string[]>().notNull().default([]),
    highlights: jsonb("highlights").$type<string[]>().notNull().default([]),
    specifications: jsonb("specifications").$type<Record<string, string>>().notNull().default({}),
    tags: jsonb("tags").$type<string[]>().notNull().default([]),
    privatePdfKey: text("private_pdf_key"),
    samplePdfKey: text("sample_pdf_key"),
    previewPageLimit: integer("preview_page_limit").notNull().default(3),
    maxDownloads: integer("max_downloads").notNull().default(5),
    downloadExpiryDays: integer("download_expiry_days").notNull().default(365),
    isFeatured: boolean("is_featured").notNull().default(false),
    isBestseller: boolean("is_bestseller").notNull().default(false),
    isNewArrival: boolean("is_new_arrival").notNull().default(false),
    isPublished: boolean("is_published").notNull().default(true),
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("products_slug_idx").on(table.slug),
    index("products_category_idx").on(table.categoryId),
    index("products_type_idx").on(table.productType),
  ]
);

export const bundles = pgTable("bundles", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull(),
  coverImageUrl: text("cover_image_url"),
  accentColor: text("accent_color").notNull().default("#7c3aed"),
  bundlePriceInr: integer("bundle_price_inr").notNull(),
  bundlePriceUsdCents: integer("bundle_price_usd_cents").notNull(),
  isPublished: boolean("is_published").notNull().default(true),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const bundleItems = pgTable(
  "bundle_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    bundleId: uuid("bundle_id")
      .notNull()
      .references(() => bundles.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
  },
  (table) => [
    uniqueIndex("bundle_items_unique_idx").on(table.bundleId, table.productId),
  ]
);

export const campaigns = pgTable("campaigns", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  badgeText: text("badge_text").notNull(),
  description: text("description").notNull(),
  discountPercent: integer("discount_percent").notNull().default(20),
  bannerGradient: text("banner_gradient")
    .notNull()
    .default("from-blue-600/30 via-purple-600/20 to-indigo-900/40"),
  startsAt: timestamp("starts_at").notNull(),
  endsAt: timestamp("ends_at").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const coupons = pgTable("coupons", {
  id: uuid("id").defaultRandom().primaryKey(),
  code: text("code").notNull().unique(),
  description: text("description").notNull(),
  discountType: text("discount_type").notNull().default("PERCENT"), // PERCENT | FIXED_INR
  discountValue: integer("discount_value").notNull(),
  minOrderInr: integer("min_order_inr").notNull().default(0),
  maxUses: integer("max_uses"),
  usedCount: integer("used_count").notNull().default(0),
  startsAt: timestamp("starts_at").defaultNow().notNull(),
  expiresAt: timestamp("expires_at"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const wishlists = pgTable(
  "wishlists",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("wishlists_user_product_idx").on(table.userId, table.productId)]
);

export const recentlyViewed = pgTable(
  "recently_viewed",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    visitorId: text("visitor_id"),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    viewedAt: timestamp("viewed_at").defaultNow().notNull(),
  },
  (table) => [index("recently_viewed_user_idx").on(table.userId, table.visitorId)]
);

export const abandonedCarts = pgTable("abandoned_carts", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  email: text("email").notNull(),
  currency: text("currency").notNull().default("INR"),
  itemsJson: jsonb("items_json")
    .$type<Array<{ productId?: string; bundleId?: string; title: string; priceInr: number }>>()
    .notNull()
    .default([]),
  subtotalInr: integer("subtotal_inr").notNull().default(0),
  consentGiven: boolean("consent_given").notNull().default(false),
  reminderSentAt: timestamp("reminder_sent_at"),
  recoveredAt: timestamp("recovered_at"),
  unsubscribeToken: text("unsubscribe_token").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderNumber: text("order_number").notNull().unique(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    customerEmail: text("customer_email").notNull(),
    customerName: text("customer_name").notNull(),
    customerPhone: text("customer_phone"),
    currency: text("currency").notNull().default("INR"), // INR | USD
    subtotalMinor: integer("subtotal_minor").notNull(), // Paise for INR, Cents for USD
    discountMinor: integer("discount_minor").notNull().default(0),
    totalMinor: integer("total_minor").notNull(),
    couponCode: text("coupon_code"),
    affiliateCode: text("affiliate_code"),
    paymentGateway: text("payment_gateway").notNull(), // RAZORPAY | STRIPE | FREE
    gatewayOrderId: text("gateway_order_id"),
    gatewayPaymentId: text("gateway_payment_id"),
    gatewaySignature: text("gateway_signature"),
    idempotencyKey: text("idempotency_key").notNull().unique(),
    status: text("status").notNull().default("PENDING"), // PENDING | PAID | FAILED | REFUNDED
    isGift: boolean("is_gift").notNull().default(false),
    giftRecipientEmail: text("gift_recipient_email"),
    giftRecipientName: text("gift_recipient_name"),
    giftMessage: text("gift_message"),
    giftClaimToken: text("gift_claim_token").unique(),
    giftClaimedAt: timestamp("gift_claimed_at"),
    paidAt: timestamp("paid_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("orders_user_idx").on(table.userId),
    index("orders_email_idx").on(table.customerEmail),
    index("orders_gateway_order_idx").on(table.gatewayOrderId),
  ]
);

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => products.id, {
      onDelete: "set null",
    }),
    bundleId: uuid("bundle_id").references(() => bundles.id, {
      onDelete: "set null",
    }),
    itemTitle: text("item_title").notNull(),
    unitPriceMinor: integer("unit_price_minor").notNull(),
    quantity: integer("quantity").notNull().default(1),
  },
  (table) => [index("order_items_order_idx").on(table.orderId)]
);

export const downloadEntitlements = pgTable(
  "download_entitlements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    orderItemId: uuid("order_item_id")
      .notNull()
      .references(() => orderItems.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    recipientEmail: text("recipient_email").notNull(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    downloadTokenHash: text("download_token_hash").notNull().unique(),
    downloadCount: integer("download_count").notNull().default(0),
    maxDownloads: integer("max_downloads").notNull().default(5),
    expiresAt: timestamp("expires_at").notNull(),
    isRevoked: boolean("is_revoked").notNull().default(false),
    revokedReason: text("revoked_reason"),
    watermarkedKey: text("watermarked_key"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [
    index("entitlements_user_idx").on(table.userId),
    index("entitlements_email_idx").on(table.recipientEmail),
    index("entitlements_order_idx").on(table.orderId),
  ]
);

export const downloadLogs = pgTable(
  "download_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    entitlementId: uuid("entitlement_id")
      .notNull()
      .references(() => downloadEntitlements.id, { onDelete: "cascade" }),
    productId: uuid("product_id").references(() => products.id, {
      onDelete: "set null",
    }),
    userId: uuid("user_id"),
    email: text("email").notNull(),
    ipHash: text("ip_hash"),
    userAgent: text("user_agent"),
    deliveryMethod: text("delivery_method").notNull().default("LIBRARY"),
    watermarkId: text("watermark_id").notNull(),
    downloadedAt: timestamp("downloaded_at").defaultNow().notNull(),
  },
  (table) => [index("download_logs_entitlement_idx").on(table.entitlementId)]
);

export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    rating: integer("rating").notNull(),
    title: text("title").notNull(),
    comment: text("comment").notNull(),
    isVerifiedPurchase: boolean("is_verified_purchase").notNull().default(true),
    moderationStatus: text("moderation_status").notNull().default("PENDING"), // PENDING | APPROVED | REJECTED
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
  },
  (table) => [uniqueIndex("reviews_user_product_idx").on(table.userId, table.productId)]
);

export const affiliates = pgTable("affiliates", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .unique()
    .references(() => users.id, { onDelete: "cascade" }),
  referralCode: text("referral_code").notNull().unique(),
  commissionPercent: integer("commission_percent").notNull().default(20),
  payoutDetails: text("payout_details"),
  status: text("status").notNull().default("PENDING"), // PENDING | APPROVED | SUSPENDED
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const affiliateClicks = pgTable("affiliate_clicks", {
  id: uuid("id").defaultRandom().primaryKey(),
  affiliateId: uuid("affiliate_id")
    .notNull()
    .references(() => affiliates.id, { onDelete: "cascade" }),
  landingPath: text("landing_path"),
  referrer: text("referrer"),
  ipHash: text("ip_hash"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const affiliateCommissions = pgTable("affiliate_commissions", {
  id: uuid("id").defaultRandom().primaryKey(),
  affiliateId: uuid("affiliate_id")
    .notNull()
    .references(() => affiliates.id, { onDelete: "cascade" }),
  orderId: uuid("order_id")
    .notNull()
    .unique()
    .references(() => orders.id, { onDelete: "cascade" }),
  orderTotalMinor: integer("order_total_minor").notNull(),
  currency: text("currency").notNull().default("INR"),
  commissionMinor: integer("commission_minor").notNull(),
  status: text("status").notNull().default("PENDING"), // PENDING | APPROVED | PAID | REVERSED
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const refundRequests = pgTable("refund_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  email: text("email").notNull(),
  reason: text("reason").notNull(),
  status: text("status").notNull().default("PENDING"), // PENDING | APPROVED | REJECTED
  adminNote: text("admin_note"),
  resolvedAt: timestamp("resolved_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const newsletterSubscribers = pgTable("newsletter_subscribers", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  status: text("status").notNull().default("ACTIVE"), // ACTIVE | UNSUBSCRIBED
  unsubscribeToken: text("unsubscribe_token").notNull().unique(),
  source: text("source").default("website"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  unsubscribedAt: timestamp("unsubscribed_at"),
});

export const contactMessages = pgTable("contact_messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  ipHash: text("ip_hash"),
  status: text("status").notNull().default("NEW"), // NEW | IN_PROGRESS | RESOLVED
  adminReplyNote: text("admin_reply_note"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const cmsPages = pgTable("cms_pages", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  subtitle: text("subtitle"),
  contentMarkdown: text("content_markdown").notNull(),
  seoTitle: text("seo_title"),
  seoDescription: text("seo_description"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const blogPosts = pgTable("blog_posts", {
  id: uuid("id").defaultRandom().primaryKey(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  excerpt: text("excerpt").notNull(),
  contentMarkdown: text("content_markdown").notNull(),
  coverImageUrl: text("cover_image_url"),
  author: text("author").notNull().default("Yash Yaduvanshi"),
  tags: jsonb("tags").$type<string[]>().notNull().default([]),
  isPublished: boolean("is_published").notNull().default(true),
  publishedAt: timestamp("published_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  valueJson: jsonb("value_json").$type<Record<string, unknown>>().notNull().default({}),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const webhookEvents = pgTable("webhook_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  provider: text("provider").notNull(),
  eventId: text("event_id").notNull().unique(),
  eventType: text("event_type").notNull(),
  payloadJson: jsonb("payload_json").$type<Record<string, unknown>>().notNull().default({}),
  processedAt: timestamp("processed_at").defaultNow().notNull(),
});

export const emailLogs = pgTable("email_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  recipientEmail: text("recipient_email").notNull(),
  subject: text("subject").notNull(),
  templateName: text("template_name").notNull(),
  status: text("status").notNull(), // SENT | SKIPPED_NOT_CONFIGURED | FAILED
  providerMessageId: text("provider_message_id"),
  errorMessage: text("error_message"),
  metadataJson: jsonb("metadata_json").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

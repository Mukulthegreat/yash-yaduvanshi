import { AppDb, ensureDbReady, getRawPgPool, getRawPglite } from "./index";
import {
  blogPosts,
  bundleItems,
  bundles,
  campaigns,
  categories,
  cmsPages,
  coupons,
  products,
  users,
} from "./schema";
import { hashPassword } from "../lib/security";
import {
  extractSamplePdfBytes,
  generateStarterPdfBook,
} from "../lib/pdf-watermark";
import { putObjectBytes } from "../lib/storage";
import { eq } from "drizzle-orm";

const SEED_CATEGORIES = [
  {
    name: "Personal Development",
    slug: "personal-development",
    description:
      "Mindset architecture, deep focus systems, and foundational life frameworks for ambitious thinkers.",
    accentColor: "#3b82f6",
    sortOrder: 1,
  },
  {
    name: "Business & Entrepreneurship",
    slug: "business-entrepreneurship",
    description:
      "Playbooks on bootstrapped digital startups, pricing psychology, distribution, and lean execution.",
    accentColor: "#7c3aed",
    sortOrder: 2,
  },
  {
    name: "Technology & Programming",
    slug: "technology-programming",
    description:
      "Full-stack engineering blueprints, AI workflow automation, system design, and TypeScript mastery.",
    accentColor: "#0ea5e9",
    sortOrder: 3,
  },
  {
    name: "Education & Study Notes",
    slug: "education-study-notes",
    description:
      "High-retention structured notes, exam strategy workbooks, and concise visual cheat sheets.",
    accentColor: "#6366f1",
    sortOrder: 4,
  },
  {
    name: "Self Improvement",
    slug: "self-improvement",
    description:
      "Habit engineering, clarity rituals, and practical frameworks for compounding personal discipline.",
    accentColor: "#8b5cf6",
    sortOrder: 5,
  },
  {
    name: "Productivity",
    slug: "productivity",
    description:
      "Time-blocking blueprints, second-brain templates, and distraction-free execution guides.",
    accentColor: "#2563eb",
    sortOrder: 6,
  },
  {
    name: "Finance & Money",
    slug: "finance-money",
    description:
      "Practical wealth building, cashflow discipline, compounding basics, and modern creator economics.",
    accentColor: "#14b8a6",
    sortOrder: 7,
  },
  {
    name: "Fiction & Stories",
    slug: "fiction-stories",
    description:
      "Immersive sci-fi, modern philosophical fiction, and compelling digital novellas.",
    accentColor: "#a855f7",
    sortOrder: 8,
  },
  {
    name: "Guides & Tutorials",
    slug: "guides-tutorials",
    description:
      "Step-by-step tactical manuals covering design, publishing, digital products, and productivity.",
    accentColor: "#38bdf8",
    sortOrder: 9,
  },
  {
    name: "Other Digital Resources",
    slug: "other-digital-resources",
    description:
      "Notion systems, digital planners, creator toolkits, and downloadable starter kits.",
    accentColor: "#4f46e5",
    sortOrder: 10,
  },
];

type SeedProductInput = {
  title: string;
  slug: string;
  subtitle: string;
  author: string;
  shortDescription: string;
  description: string;
  productType: "EBOOK" | "COURSE" | "RESOURCE" | "TEMPLATE" | "GUIDE";
  categorySlug: string;
  priceInr: number;
  originalPriceInr: number | null;
  priceUsdCents: number;
  originalPriceUsdCents: number | null;
  language: string;
  pagesCount: number;
  fileFormat: string;
  fileSizeLabel: string;
  coverAccentColor: string;
  coverSecondaryColor: string;
  tableOfContents: string[];
  highlights: string[];
  specifications: Record<string, string>;
  tags: string[];
  previewPageLimit: number;
  isFeatured: boolean;
  isBestseller: boolean;
  isNewArrival: boolean;
};

const SEED_PRODUCTS: SeedProductInput[] = [
  {
    title: "The Sovereign Focus Blueprint",
    slug: "sovereign-focus-blueprint",
    subtitle: "Reclaiming Deep Attention in an Age of Algorithmic Noise",
    author: "Yash Yaduvanshi",
    shortDescription:
      "A complete operating system for eliminating distraction, structuring 4-hour deep work sprints, and shipping meaningful work daily.",
    description:
      "Modern knowledge workers rarely suffer from a lack of information — they suffer from fractured attention. The Sovereign Focus Blueprint breaks down practical neuroscience, environmental design, and daily time-boxing systems tailored for builders, students, and solo founders.",
    productType: "EBOOK",
    categorySlug: "personal-development",
    priceInr: 499,
    originalPriceInr: 899,
    priceUsdCents: 900,
    originalPriceUsdCents: 1500,
    language: "English",
    pagesCount: 168,
    fileFormat: "PDF (Interactive + Printable)",
    fileSizeLabel: "11.4 MB",
    coverAccentColor: "#2563eb",
    coverSecondaryColor: "#7c3aed",
    tableOfContents: [
      "The Attention Economy & Cognitive Debt",
      "Designing a Zero-Friction Deep Work Sanctuary",
      "The 90-Minute Neural Sprint Protocol",
      "Weekly Clarity Audits & Energy Mapping",
      "Building Unbreakable Digital Boundaries",
      "30-Day Deep Focus Execution Tracker",
    ],
    highlights: [
      "Includes printable 30-day sprint planner pages",
      "Actionable end-of-chapter checklists",
      "Lifetime digital updates included",
      "Instant personalized watermarked PDF delivery",
    ],
    specifications: {
      Edition: "2026 Digital First Edition (Demo)",
      Compatibility: "Desktop, Tablet, Kindle PDF, Mobile",
      Delivery: "Instant Watermarked Download",
      License: "Single Reader Personal License",
    },
    tags: ["focus", "deep work", "habits", "mindset", "productivity"],
    previewPageLimit: 3,
    isFeatured: true,
    isBestseller: true,
    isNewArrival: false,
  },
  {
    title: "Zero-to-One Digital Empire",
    slug: "zero-to-one-digital-empire",
    subtitle: "How Solo Creators Architect, Launch & Scale High-Margin Digital Products",
    author: "Yash Yaduvanshi",
    shortDescription:
      "Step-by-step architecture for validating digital products, setting dual INR/USD pricing, automating delivery, and compounding organic traffic.",
    description:
      "Digital products offer zero inventory overhead and global distribution — yet most launches fail due to weak positioning and broken funnels. This flagship manual covers audience research, productization, conversion copywriting, and global checkout engineering.",
    productType: "EBOOK",
    categorySlug: "business-entrepreneurship",
    priceInr: 699,
    originalPriceInr: 1299,
    priceUsdCents: 1200,
    originalPriceUsdCents: 1900,
    language: "English",
    pagesCount: 214,
    fileFormat: "PDF + Launch Checklist",
    fileSizeLabel: "14.8 MB",
    coverAccentColor: "#7c3aed",
    coverSecondaryColor: "#2563eb",
    tableOfContents: [
      "Finding Painful Problems Worth Solving",
      "Designing High-Perceived-Value Digital Assets",
      "Pricing Psychology for India & Global Markets",
      "High-Converting Storefront & Checkout Flow",
      "Automated Delivery & Piracy Deterrence",
      "Affiliate Loops & Evergreen Growth Engines",
    ],
    highlights: [
      "Complete India + Global pricing matrix",
      "Pre-launch & launch week day-by-day checklist",
      "Real unit economics breakdown",
    ],
    specifications: {
      Edition: "2026 Executive Edition (Demo)",
      Compatibility: "All PDF Readers",
      Delivery: "Instant Watermarked Download",
    },
    tags: ["business", "digital products", "startup", "marketing", "creator"],
    previewPageLimit: 3,
    isFeatured: true,
    isBestseller: true,
    isNewArrival: false,
  },
  {
    title: "Full-Stack TypeScript & AI Systems",
    slug: "full-stack-typescript-ai-systems",
    subtitle: "Production Architectures with Next.js, PostgreSQL & LLM Orchestration",
    author: "Yash Yaduvanshi",
    shortDescription:
      "Deep engineering handbook covering type-safe APIs, PostgreSQL indexing, authentication security, payment webhooks, and grounded AI retrieval.",
    description:
      "Move beyond toy tutorials. This practical engineering manual teaches you how real production web platforms are structured: schema modeling, idempotent webhooks, session cryptography, rate limiting, and reliable AI assistants anchored to your database.",
    productType: "EBOOK",
    categorySlug: "technology-programming",
    priceInr: 799,
    originalPriceInr: 1499,
    priceUsdCents: 1400,
    originalPriceUsdCents: 2400,
    language: "English",
    pagesCount: 260,
    fileFormat: "PDF (Code-Annotated Edition)",
    fileSizeLabel: "18.2 MB",
    coverAccentColor: "#0ea5e9",
    coverSecondaryColor: "#4f46e5",
    tableOfContents: [
      "Modern Next.js App Router Architecture",
      "PostgreSQL Schema Design & Migrations",
      "Cryptography, Sessions & RBAC Security",
      "Idempotent Payment Verification & Webhooks",
      "Building Grounded AI Assistants Without Hallucinations",
      "Core Web Vitals & Edge Caching",
    ],
    highlights: [
      "Production security & webhook verification patterns",
      "Clean architecture diagrams & checklists",
      "Zero-fluff code explanations",
    ],
    specifications: {
      Edition: "Developer Edition v2 (Demo)",
      Level: "Intermediate to Senior",
      Delivery: "Instant Watermarked PDF",
    },
    tags: ["programming", "typescript", "nextjs", "postgresql", "ai", "webdev"],
    previewPageLimit: 3,
    isFeatured: true,
    isBestseller: true,
    isNewArrival: true,
  },
  {
    title: "Compound Wealth & Creator Economics",
    slug: "compound-wealth-creator-economics",
    subtitle: "Personal Cashflow, Tax-Aware Investing & Asymmetric Side Income",
    author: "Yash Yaduvanshi",
    shortDescription:
      "Clarity-first guide to managing personal finances, building an emergency runway, and reinvesting digital income into compounding assets.",
    description:
      "Financial freedom is built through systems, not luck. Written specifically for young professionals, students, and independent creators, this handbook turns messy financial advice into a clean allocation dashboard.",
    productType: "EBOOK",
    categorySlug: "finance-money",
    priceInr: 449,
    originalPriceInr: 799,
    priceUsdCents: 800,
    originalPriceUsdCents: 1400,
    language: "English",
    pagesCount: 142,
    fileFormat: "PDF",
    fileSizeLabel: "9.1 MB",
    coverAccentColor: "#14b8a6",
    coverSecondaryColor: "#2563eb",
    tableOfContents: [
      "The 4-Bucket Cashflow Architecture",
      "Building a 12-Month Sovereign Runway",
      "Understanding Compounding & Risk Asymmetry",
      "Reinvesting Skill Income into Scalable Assets",
      "Common Money Traps to Avoid in Your 20s & 30s",
    ],
    highlights: [
      "Simple visual allocation frameworks",
      "Zero hype — purely mathematical discipline",
    ],
    specifications: {
      Edition: "2026 Revised Edition (Demo)",
      Compatibility: "All PDF Readers",
    },
    tags: ["finance", "money", "investing", "wealth", "cashflow"],
    previewPageLimit: 3,
    isFeatured: false,
    isBestseller: true,
    isNewArrival: false,
  },
  {
    title: "Nebula Minds — 2099",
    slug: "nebula-minds-2099",
    subtitle: "A Sci-Fi Novella on Synthetic Memory & Human Will",
    author: "Yash Yaduvanshi",
    shortDescription:
      "When human memories become downloadable currency, an archivist in Orbital New Delhi discovers a forgotten chapter of unedited history.",
    description:
      "Blending atmospheric cyberpunk world-building with philosophical depth, Nebula Minds — 2099 explores what remains uniquely human when knowledge can be copied instantly across minds.",
    productType: "EBOOK",
    categorySlug: "fiction-stories",
    priceInr: 299,
    originalPriceInr: 499,
    priceUsdCents: 500,
    originalPriceUsdCents: 900,
    language: "English",
    pagesCount: 132,
    fileFormat: "PDF (Illustrated Novel Format)",
    fileSizeLabel: "7.4 MB",
    coverAccentColor: "#a855f7",
    coverSecondaryColor: "#ec4899",
    tableOfContents: [
      "Part I: The Glass Archive",
      "Part II: Signal Beneath the Monsoon",
      "Part III: The Unwatermarked Memory",
      "Part IV: Horizon Protocol",
    ],
    highlights: [
      "Atmospheric dark-mode friendly typography",
      "Original futuristic short novel",
    ],
    specifications: {
      Genre: "Philosophical Sci-Fi (Demo)",
      ReadingTime: "~3.5 Hours",
    },
    tags: ["fiction", "sci-fi", "story", "novel"],
    previewPageLimit: 3,
    isFeatured: false,
    isBestseller: false,
    isNewArrival: true,
  },
  {
    title: "Mastery Cohort: AI Automation & WebGL",
    slug: "mastery-cohort-ai-webgl",
    subtitle: "Complete Structured Course Manual + Architecture Workbooks",
    author: "Yash Yaduvanshi",
    shortDescription:
      "Self-paced curriculum workbook teaching interactive 3D web experiences with Three.js alongside production AI workflow design.",
    description:
      "Designed as an intensive self-paced course guide, this package walks through building immersive 3D browser storefronts, shader optimization, mobile fallbacks, and real AI feature integration.",
    productType: "COURSE",
    categorySlug: "technology-programming",
    priceInr: 1299,
    originalPriceInr: 2499,
    priceUsdCents: 1900,
    originalPriceUsdCents: 3500,
    language: "English",
    pagesCount: 310,
    fileFormat: "PDF Course Pack + Lab Notes",
    fileSizeLabel: "24.5 MB",
    coverAccentColor: "#38bdf8",
    coverSecondaryColor: "#7c3aed",
    tableOfContents: [
      "Module 1: Three.js Scene Graph & Studio Lighting",
      "Module 2: React Three Fiber Performance Patterns",
      "Module 3: Mobile Fallbacks & Reduced Motion",
      "Module 4: Secure Backend & Webhook Design",
      "Module 5: Capstone Launch Checklist",
    ],
    highlights: [
      "5 structured modules with hands-on labs",
      "Performance budgeting cheat sheets",
    ],
    specifications: {
      Format: "Self-Paced Course Workbook PDF (Demo)",
      Modules: "5 Core Modules",
    },
    tags: ["course", "threejs", "webgl", "ai", "3d", "react"],
    previewPageLimit: 3,
    isFeatured: true,
    isBestseller: false,
    isNewArrival: true,
  },
  {
    title: "Executive Second Brain & OS Kit",
    slug: "executive-second-brain-os-kit",
    subtitle: "Printable & Digital Productivity Templates, Weekly Reviews & Goal Maps",
    author: "Yash Yaduvanshi",
    shortDescription:
      "Ready-to-use digital planning frameworks, OKR templates, habit scorecards, and project trackers in a high-contrast PDF suite.",
    description:
      "Stop spending weekends tweaking tools and start executing. The Executive Second Brain & OS Kit provides battle-tested weekly review prompts, quarterly planning matrices, and study sprint trackers.",
    productType: "TEMPLATE",
    categorySlug: "other-digital-resources",
    priceInr: 349,
    originalPriceInr: 599,
    priceUsdCents: 600,
    originalPriceUsdCents: 1000,
    language: "English",
    pagesCount: 84,
    fileFormat: "Interactive PDF Toolkit",
    fileSizeLabel: "6.2 MB",
    coverAccentColor: "#4f46e5",
    coverSecondaryColor: "#0ea5e9",
    tableOfContents: [
      "Annual Vision & Anti-Goals Canvas",
      "90-Day Milestone Decomposition Grid",
      "Daily Time-Block & Energy Log",
      "Weekly Retrospective Scorecard",
    ],
    highlights: [
      "Works on iPad/GoodNotes, desktop, or print",
      "Immediate plug-and-play structure",
    ],
    specifications: {
      Format: "Interactive PDF Templates (Demo)",
      Pages: "84 Structured Sheets",
    },
    tags: ["templates", "notion", "productivity", "planner", "resources"],
    previewPageLimit: 3,
    isFeatured: false,
    isBestseller: false,
    isNewArrival: true,
  },
  {
    title: "Algorithmic Study & Exam Retention Notes",
    slug: "algorithmic-study-exam-retention-notes",
    subtitle: "Spaced Repetition, Active Recall & Visual Synthesis for Students",
    author: "Yash Yaduvanshi",
    shortDescription:
      "Science-backed study playbook and structured visual note templates designed to halve revision time while boosting long-term recall.",
    description:
      "Built for competitive exam aspirants, university learners, and lifelong self-learners. Learn how to compress dense textbooks into high-yield recall sheets.",
    productType: "GUIDE",
    categorySlug: "education-study-notes",
    priceInr: 249,
    originalPriceInr: 449,
    priceUsdCents: 500,
    originalPriceUsdCents: 800,
    language: "English",
    pagesCount: 112,
    fileFormat: "PDF Study Workbook",
    fileSizeLabel: "8.0 MB",
    coverAccentColor: "#6366f1",
    coverSecondaryColor: "#38bdf8",
    tableOfContents: [
      "Why Passive Re-Reading Fails",
      "Feynman Compression Method",
      "Spaced Repetition Scheduling Matrix",
      "Pre-Exam 7-Day Consolidation Sprint",
    ],
    highlights: [
      "Printable Cornell & synthesis templates",
      "Ideal for college & competitive exams",
    ],
    specifications: {
      Format: "Study Guide PDF (Demo)",
      Audience: "Students & Self-Learners",
    },
    tags: ["study", "notes", "students", "memory", "learning", "education"],
    previewPageLimit: 3,
    isFeatured: false,
    isBestseller: true,
    isNewArrival: false,
  },
  {
    title: "Starter Digital Creator Manifesto",
    slug: "starter-digital-creator-manifesto",
    subtitle: "Complimentary Starter Edition — Build Your First Knowledge Asset",
    author: "Yash Yaduvanshi",
    shortDescription:
      "A concise free starter PDF guide to test instant watermarked delivery and kickstart your digital publishing journey.",
    description:
      "Completely complimentary digital resource designed to help new readers experience instant watermarked delivery and learn the core mindset of digital knowledge creation.",
    productType: "RESOURCE",
    categorySlug: "guides-tutorials",
    priceInr: 0,
    originalPriceInr: 199,
    priceUsdCents: 0,
    originalPriceUsdCents: 400,
    language: "English",
    pagesCount: 42,
    fileFormat: "PDF",
    fileSizeLabel: "3.1 MB",
    coverAccentColor: "#2563eb",
    coverSecondaryColor: "#14b8a6",
    tableOfContents: [
      "Why Digital Knowledge Compounds",
      "Choosing Your First Mini-Guide Topic",
      "Shipping Without Perfectionism",
    ],
    highlights: [
      "100% Free instant digital delivery",
      "Personalized watermark included",
    ],
    specifications: {
      Format: "Complimentary PDF Guide (Demo)",
      License: "Personal Use",
    },
    tags: ["free", "guide", "starter", "creator", "tutorial"],
    previewPageLimit: 2,
    isFeatured: false,
    isBestseller: false,
    isNewArrival: true,
  },
];

export async function runSeed(existingDb?: AppDb) {
  const db = existingDb ?? (await ensureDbReady({ skipBootstrap: true }));

  // 1. Admin Account
  const adminEmail = (
    process.env.SEED_ADMIN_EMAIL || "admin@yashyaduvanshi.com"
  ).toLowerCase();
  const adminPass = process.env.SEED_ADMIN_PASSWORD || "ChangeMe!YashAdmin2026";
  const existingAdmin = await db
    .select()
    .from(users)
    .where(eq(users.email, adminEmail))
    .limit(1);

  if (existingAdmin.length === 0) {
    await db.insert(users).values({
      name: "Yash Yaduvanshi (Admin)",
      email: adminEmail,
      passwordHash: await hashPassword(adminPass),
      role: "ADMIN",
      emailVerifiedAt: new Date(),
      preferredCurrency: "INR",
      marketingOptIn: true,
      status: "ACTIVE",
    });
  }

  // 2. Categories
  const categoryMap = new Map<string, string>();
  for (const cat of SEED_CATEGORIES) {
    const existing = await db
      .select()
      .from(categories)
      .where(eq(categories.slug, cat.slug))
      .limit(1);

    if (existing[0]) {
      categoryMap.set(cat.slug, existing[0].id);
    } else {
      const inserted = await db.insert(categories).values(cat).returning();
      categoryMap.set(cat.slug, inserted[0].id);
    }
  }

  // 3. Products + Real Starter PDFs & Samples stored in Private Vault
  const productIdMap = new Map<string, string>();
  for (const item of SEED_PRODUCTS) {
    const existing = await db
      .select()
      .from(products)
      .where(eq(products.slug, item.slug))
      .limit(1);

    const privatePdfKey = `pdfs/${item.slug}.pdf`;
    const samplePdfKey = `samples/${item.slug}-sample.pdf`;

    const fullPdfBytes = await generateStarterPdfBook({
      title: item.title,
      subtitle: item.subtitle,
      author: item.author,
      categoryName: item.categorySlug.replaceAll("-", " "),
      chapters: item.tableOfContents,
      description: item.description,
      isDemo: true,
    });
    const sampleBytes = await extractSamplePdfBytes(
      fullPdfBytes,
      item.previewPageLimit
    );

    await putObjectBytes({
      visibility: "private",
      key: privatePdfKey,
      body: fullPdfBytes,
      contentType: "application/pdf",
    });
    await putObjectBytes({
      visibility: "private",
      key: samplePdfKey,
      body: sampleBytes,
      contentType: "application/pdf",
    });

    if (existing[0]) {
      productIdMap.set(item.slug, existing[0].id);
      if (!existing[0].privatePdfKey) {
        await db
          .update(products)
          .set({ privatePdfKey, samplePdfKey })
          .where(eq(products.id, existing[0].id));
      }
    } else {
      const inserted = await db
        .insert(products)
        .values({
          title: item.title,
          slug: item.slug,
          subtitle: item.subtitle,
          author: item.author,
          description: item.description,
          shortDescription: item.shortDescription,
          productType: item.productType,
          categoryId: categoryMap.get(item.categorySlug) ?? null,
          priceInr: item.priceInr,
          originalPriceInr: item.originalPriceInr,
          priceUsdCents: item.priceUsdCents,
          originalPriceUsdCents: item.originalPriceUsdCents,
          language: item.language,
          pagesCount: item.pagesCount,
          fileFormat: item.fileFormat,
          fileSizeLabel: item.fileSizeLabel,
          coverAccentColor: item.coverAccentColor,
          coverSecondaryColor: item.coverSecondaryColor,
          spineText: item.title,
          tableOfContents: item.tableOfContents,
          highlights: item.highlights,
          specifications: item.specifications,
          tags: item.tags,
          privatePdfKey,
          samplePdfKey,
          previewPageLimit: item.previewPageLimit,
          maxDownloads: 5,
          downloadExpiryDays: 365,
          isFeatured: item.isFeatured,
          isBestseller: item.isBestseller,
          isNewArrival: item.isNewArrival,
          isPublished: true,
          isDemo: true,
        })
        .returning();
      productIdMap.set(item.slug, inserted[0].id);
    }
  }

  // 4. Bundles
  const existingBundle = await db
    .select()
    .from(bundles)
    .where(eq(bundles.slug, "ultimate-builder-trilogy"))
    .limit(1);

  if (existingBundle.length === 0) {
    const b = await db
      .insert(bundles)
      .values({
        title: "The Ultimate Builder & Focus Trilogy",
        slug: "ultimate-builder-trilogy",
        description:
          "Bundle our 3 flagship titles — Sovereign Focus Blueprint, Zero-to-One Digital Empire, and Full-Stack TypeScript & AI Systems — and save over 25%.",
        accentColor: "#7c3aed",
        bundlePriceInr: 1499,
        bundlePriceUsdCents: 2400,
        isPublished: true,
        isDemo: true,
      })
      .returning();

    const bundleSlugs = [
      "sovereign-focus-blueprint",
      "zero-to-one-digital-empire",
      "full-stack-typescript-ai-systems",
    ];
    for (const s of bundleSlugs) {
      const pId = productIdMap.get(s);
      if (pId) {
        await db
          .insert(bundleItems)
          .values({ bundleId: b[0].id, productId: pId })
          .onConflictDoNothing();
      }
    }
  }

  // 5. Genuine Time-Bound Campaign & Coupons
  const existingCampaign = await db
    .select()
    .from(campaigns)
    .where(eq(campaigns.slug, "winter-knowledge-festival-2026"))
    .limit(1);

  if (existingCampaign.length === 0) {
    const startsAt = new Date();
    const endsAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
    await db.insert(campaigns).values({
      title: "Knowledge Launch Collection Offer",
      slug: "winter-knowledge-festival-2026",
      badgeText: "LIMITED TIME • 15% EXTRA OFF",
      description:
        "Use coupon code YASH15 at checkout for 15% instant savings on orders above ₹399.",
      discountPercent: 15,
      startsAt,
      endsAt,
      isActive: true,
    });
  }

  const seedCoupons = [
    {
      code: "YASH15",
      description: "15% off storewide on orders ₹399+",
      discountType: "PERCENT",
      discountValue: 15,
      minOrderInr: 399,
      maxUses: 500,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      isActive: true,
    },
    {
      code: "WELCOME100",
      description: "Flat ₹100 off on orders ₹699+",
      discountType: "FIXED_INR",
      discountValue: 100,
      minOrderInr: 699,
      maxUses: 300,
      expiresAt: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000),
      isActive: true,
    },
  ];
  for (const c of seedCoupons) {
    await db.insert(coupons).values(c).onConflictDoNothing();
  }

  // 6. CMS Legal & Informational Pages
  const defaultCmsPages = [
    {
      slug: "about",
      title: "About Yash Yaduvanshi",
      subtitle: "Engineering clarity, knowledge & digital craftsmanship",
      contentMarkdown: `### Our Publishing Philosophy\n\n**Yash Yaduvanshi** is a modern digital publishing house and learning platform dedicated to turning complex ideas into deeply practical e-books, engineering playbooks, study systems, and interactive learning resources.\n\n### Built for Global Self-Learners\n\nWhether you are a student preparing for ambitious milestones, an engineer architecting modern software, or an entrepreneur launching digital products from India to the world, every title in our library is crafted to deliver clear, actionable insight with zero fluff.\n\n### Instant & Protected Digital Delivery\n\nEvery purchase is verified server-side and delivered immediately as a personalized watermarked PDF edition inside your private Digital Library.`,
      seoTitle: "About Us | Yash Yaduvanshi Digital Bookstore",
      seoDescription:
        "Learn about Yash Yaduvanshi's mission to build high-craft digital books, study resources, and courses for India and global learners.",
    },
    {
      slug: "faq",
      title: "Frequently Asked Questions",
      subtitle: "Everything you need to know about purchases, downloads, and licensing",
      contentMarkdown: `**How do I receive my e-book after payment?**\nImmediately after payment verification, your order confirmation screen unlocks instant download buttons, a confirmation email is sent with secure download links, and the book is added to your Digital Library.\n\n**What payment methods are accepted?**\nIndian customers can pay via UPI, Debit/Credit Cards, and Net Banking through Razorpay. International customers can pay in USD when international card checkout is configured.\n\n**Can I preview a book before buying?**\nYes! Every paid e-book features a Free Sample Preview displaying selected initial pages directly on the book page.\n\n**Why are PDFs watermarked?**\nTo protect independent authors and discourage unauthorized sharing, each purchased PDF carries a subtle personalized license stamp with your email and order ID while keeping reading crystal clear.\n\n**What is the download limit?**\nBy default, each purchase allows up to 5 secure downloads within 365 days from your Digital Library.`,
      seoTitle: "FAQ | Yash Yaduvanshi Digital Bookstore",
      seoDescription: "Answers on instant PDF delivery, Razorpay payments, free samples, and watermarking.",
    },
    {
      slug: "refund-policy",
      title: "Refund & Cancellation Policy",
      subtitle: "Transparent terms for digital downloads",
      contentMarkdown: `Because our products are instant-access downloadable digital files, all completed downloads are generally non-refundable once accessed.\n\n### Eligible Refund Scenarios\n1. **Duplicate Charge:** If your payment was debited twice for the same order, the duplicate charge will be refunded in full within 5–7 business days.\n2. **Corrupted or Undelivered File:** If a technical issue prevents access to your file and our support team cannot resolve it within 48 hours.\n3. **Unaccessed Purchase:** Requests made within 48 hours of purchase where **zero downloads** have been initiated.\n\n*Note: Please review and update legal business entity address and GST details before production launch.*`,
      seoTitle: "Refund Policy | Yash Yaduvanshi",
      seoDescription: "Refund and cancellation terms for digital books and resources.",
    },
    {
      slug: "privacy-policy",
      title: "Privacy Policy",
      subtitle: "How we protect your data and privacy",
      contentMarkdown: `We collect only the information required to process your order, deliver your personalized watermarked PDF, prevent fraud, and support your account.\n\n- **Personal Details:** Name, email address, and optional phone number for order receipts and library access.\n- **Payment Security:** We never store card numbers, CVVs, or UPI PINs. Payments are processed over encrypted connections by Razorpay / Stripe.\n- **Email Consent:** Marketing newsletters and cart recovery reminders are sent only when you opt in, and every email includes a one-click unsubscribe link.\n\n*Review with legal counsel for compliance with India's Digital Personal Data Protection (DPDP) Act and applicable international privacy laws before launch.*`,
      seoTitle: "Privacy Policy | Yash Yaduvanshi",
      seoDescription: "Privacy practices and data protection policy.",
    },
    {
      slug: "terms-and-conditions",
      title: "Terms & Conditions",
      subtitle: "Terms governing use of the Yash Yaduvanshi platform",
      contentMarkdown: `By accessing or purchasing from Yash Yaduvanshi Digital Bookstore, you agree to the following terms:\n\n1. **Personal License:** Purchases grant a non-transferable, single-user personal license unless explicitly specified.\n2. **No Unauthorized Redistribution:** Reselling, uploading to public file-sharing portals, or removing license watermarks is strictly prohibited.\n3. **Pricing & Offers:** Prices may be displayed in INR (₹) or USD ($). Discounts and coupons apply strictly within stated validity windows.\n4. **Account Security:** You are responsible for keeping your account credentials confidential.`,
      seoTitle: "Terms & Conditions | Yash Yaduvanshi",
      seoDescription: "Platform terms of service and license conditions.",
    },
    {
      slug: "digital-delivery-policy",
      title: "Digital Product Delivery Policy",
      subtitle: "How instant automated digital delivery works",
      contentMarkdown: `All products sold on Yash Yaduvanshi are **100% digital downloadable products** — no physical shipping is involved.\n\n- **Delivery Time:** Instantaneous upon server-side payment verification (typically under 5 seconds).\n- **Delivery Channels:** Order confirmation screen, confirmation email download link, and your persistent **My Digital Library** dashboard.\n- **Guest Checkout:** Guest buyers receive encrypted expiring download links via email and can create an account later using the same email to centralize access.`,
      seoTitle: "Digital Delivery Policy | Yash Yaduvanshi",
      seoDescription: "Instant digital delivery details, download limits, and expiry terms.",
    },
    {
      slug: "copyright-policy",
      title: "Copyright & Intellectual Property Policy",
      subtitle: "Protection of original authored works",
      contentMarkdown: `All e-books, study notes, templates, graphics, 3D cover presentations, and course manuals published on this platform are the intellectual property of Yash Yaduvanshi or licensed contributors.\n\nPersonalized PDF watermarking embeds buyer order metadata to deter unauthorized redistribution. Sharing copyrighted PDFs publicly may result in immediate revocation of download privileges and legal remedies under applicable copyright law.`,
      seoTitle: "Copyright Policy | Yash Yaduvanshi",
      seoDescription: "Copyright ownership and personal license rules.",
    },
    {
      slug: "disclaimer",
      title: "Disclaimer",
      subtitle: "Educational purpose and liability notice",
      contentMarkdown: `All books, guides, courses, and templates provided by Yash Yaduvanshi are for **educational and informational purposes only**.\n\nNothing in our finance, business, or productivity titles constitutes personalized legal, tax, medical, or investment advice. Individual outcomes depend on personal effort, market conditions, and independent judgment.`,
      seoTitle: "Disclaimer | Yash Yaduvanshi",
      seoDescription: "Educational disclaimer for books and resources.",
    },
  ];

  for (const page of defaultCmsPages) {
    await db.insert(cmsPages).values(page).onConflictDoNothing();
  }

  // 7. Blog Posts
  const seedBlogs = [
    {
      slug: "how-to-build-a-deep-focus-system",
      title: "How to Build a 4-Hour Daily Deep Focus System",
      excerpt:
        "Why willpower fails by 11 AM and how environmental triggers make deep focus automatic.",
      contentMarkdown:
        "Deep work is less about heroic discipline and more about eliminating decision fatigue before your first sprint starts.\n\nStart by separating capture from execution: keep a single inbox for stray ideas so you never switch browser tabs mid-session.",
      tags: ["Focus", "Productivity", "Systems"],
      isPublished: true,
    },
    {
      slug: "why-digital-products-need-personalized-delivery",
      title: "Designing Trustworthy Digital Bookstores in 2026",
      excerpt:
        "Behind the scenes of instant PDF watermarking, private cloud vaults, and frictionless checkout.",
      contentMarkdown:
        "Customers love instant digital delivery, while authors need reliable protection against casual link sharing.\n\nServer-verified payments combined with subtle buyer watermarks create the ideal balance between reader convenience and creator protection.",
      tags: ["Digital Publishing", "Security", "Architecture"],
      isPublished: true,
    },
  ];
  for (const post of seedBlogs) {
    await db.insert(blogPosts).values(post).onConflictDoNothing();
  }
}

if (require.main === module) {
  runSeed()
    .then(async () => {
      console.log("Database seed completed cleanly.");
      await getRawPglite()?.close();
      await getRawPgPool()?.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error("Seed failed:", err);
      await getRawPglite()?.close();
      await getRawPgPool()?.end();
      process.exit(1);
    });
}

import { eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { categories, products } from "@/db/schema";

export type AiBookRecommendation = {
  product: {
    id: string;
    title: string;
    slug: string;
    subtitle: string | null;
    author: string;
    shortDescription: string;
    productType: string;
    categoryName: string;
    priceInr: number;
    originalPriceInr: number | null;
    priceUsdCents: number;
    coverAccentColor: string;
    coverSecondaryColor: string;
    isDemo: boolean;
  };
  matchReason: string;
  relevanceScore: number;
};

export type AiFinderResponse = {
  mode: "gemini" | "openai" | "smart_catalog";
  summary: string;
  recommendations: AiBookRecommendation[];
};

export async function findBooksForUserGoal(
  query: string
): Promise<AiFinderResponse> {
  const db = await ensureDbReady();
  const rows = await db
    .select({
      id: products.id,
      title: products.title,
      slug: products.slug,
      subtitle: products.subtitle,
      author: products.author,
      shortDescription: products.shortDescription,
      description: products.description,
      productType: products.productType,
      categoryName: categories.name,
      priceInr: products.priceInr,
      originalPriceInr: products.originalPriceInr,
      priceUsdCents: products.priceUsdCents,
      coverAccentColor: products.coverAccentColor,
      coverSecondaryColor: products.coverSecondaryColor,
      tags: products.tags,
      isDemo: products.isDemo,
      isBestseller: products.isBestseller,
    })
    .from(products)
    .leftJoin(categories, eq(products.categoryId, categories.id))
    .where(eq(products.isPublished, true));

  if (rows.length === 0) {
    return {
      mode: "smart_catalog",
      summary: "No published products are currently available in the catalog.",
      recommendations: [],
    };
  }

  const catalogContext = rows.map((r) => ({
    id: r.id,
    title: r.title,
    category: r.categoryName || "Digital Resource",
    type: r.productType,
    shortDescription: r.shortDescription,
    tags: r.tags,
    priceInr: r.priceInr,
  }));

  // Optional LLM ranking grounded strictly to real catalog IDs
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const prompt = `You are the AI Book Finder for Yash Yaduvanshi Digital Bookstore.
User request: "${query}"
Available real catalog JSON (NEVER invent any book outside these exact IDs):
${JSON.stringify(catalogContext)}

Return valid JSON only in this exact shape:
{"summary":"1-2 concise sentences tailored to the user","picks":[{"id":"exact-uuid","reason":"1 crisp sentence why it fits"}]}`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json" },
          }),
        }
      );

      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawText) {
          const parsed = JSON.parse(rawText) as {
            summary?: string;
            picks?: Array<{ id: string; reason: string }>;
          };
          const rowById = new Map(rows.map((r) => [r.id, r]));
          const validPicks: AiBookRecommendation[] = [];
          for (const pick of parsed.picks ?? []) {
            const matched = rowById.get(pick.id);
            if (matched) {
              validPicks.push({
                product: {
                  ...matched,
                  categoryName: matched.categoryName || "Digital Resource",
                },
                matchReason: pick.reason,
                relevanceScore: 98 - validPicks.length * 5,
              });
            }
          }
          if (validPicks.length > 0) {
            return {
              mode: "gemini",
              summary:
                parsed.summary ||
                "Curated matches from our live catalog based on your goals.",
              recommendations: validPicks.slice(0, 4),
            };
          }
        }
      }
    } catch {
      // Fall through cleanly to deterministic catalog matcher
    }
  }

  // Deterministic BM25-style multi-signal catalog matcher (zero hallucination)
  const tokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  const scored = rows.map((row) => {
    const titleText = `${row.title} ${row.subtitle || ""}`.toLowerCase();
    const catText = `${row.categoryName || ""} ${row.productType}`.toLowerCase();
    const tagsText = (row.tags || []).join(" ").toLowerCase();
    const bodyText = `${row.shortDescription} ${row.description}`.toLowerCase();

    let score = row.isBestseller ? 4 : 0;
    const matchedTerms = new Set<string>();

    for (const token of tokens) {
      if (titleText.includes(token)) {
        score += 18;
        matchedTerms.add(token);
      }
      if (tagsText.includes(token)) {
        score += 15;
        matchedTerms.add(token);
      }
      if (catText.includes(token)) {
        score += 12;
        matchedTerms.add(token);
      }
      if (bodyText.includes(token)) {
        score += 6;
        matchedTerms.add(token);
      }
    }

    const termsList = Array.from(matchedTerms).slice(0, 3);
    const reason =
      termsList.length > 0
        ? `Strong alignment with your focus on ${termsList.join(", ")} in ${row.categoryName || row.productType}.`
        : `Recommended ${row.productType.toLowerCase()} in ${row.categoryName || "our featured collection"} to accelerate your learning.`;

    return {
      product: {
        id: row.id,
        title: row.title,
        slug: row.slug,
        subtitle: row.subtitle,
        author: row.author,
        shortDescription: row.shortDescription,
        productType: row.productType,
        categoryName: row.categoryName || "Digital Resource",
        priceInr: row.priceInr,
        originalPriceInr: row.originalPriceInr,
        priceUsdCents: row.priceUsdCents,
        coverAccentColor: row.coverAccentColor,
        coverSecondaryColor: row.coverSecondaryColor,
        isDemo: row.isDemo,
      },
      matchReason: reason,
      relevanceScore: score,
    };
  });

  scored.sort((a, b) => b.relevanceScore - a.relevanceScore);
  const top = scored.slice(0, 4);

  return {
    mode: "smart_catalog",
    summary:
      tokens.length > 0
        ? `Matched top real titles from Yash Yaduvanshi's live catalog for "${query}".`
        : "Top recommended editions from our live catalog.",
    recommendations: top,
  };
}

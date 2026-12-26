import { PDFDocument, StandardFonts, rgb, degrees } from "pdf-lib";

export async function extractSamplePdfBytes(
  originalPdfBytes: Uint8Array | Buffer,
  previewPageLimit: number
): Promise<Uint8Array> {
  const srcDoc = await PDFDocument.load(originalPdfBytes);
  const totalPages = srcDoc.getPageCount();
  const limit = Math.max(1, Math.min(previewPageLimit, totalPages));

  const sampleDoc = await PDFDocument.create();
  const pageIndices = Array.from({ length: limit }, (_, i) => i);
  const copiedPages = await sampleDoc.copyPages(srcDoc, pageIndices);
  const font = await sampleDoc.embedFont(StandardFonts.Helvetica);

  for (const page of copiedPages) {
    sampleDoc.addPage(page);
    const { width } = page.getSize();
    page.drawText(
      "FREE SAMPLE PREVIEW — Yash Yaduvanshi Digital Store (Full edition unlocked after purchase)",
      {
        x: 32,
        y: 16,
        size: 8,
        font,
        color: rgb(0.35, 0.45, 0.7),
        opacity: 0.75,
        maxWidth: Math.max(200, width - 64),
      }
    );
  }

  sampleDoc.setTitle("Free Sample Preview — Yash Yaduvanshi");
  sampleDoc.setProducer("Yash Yaduvanshi Digital Vault");
  return sampleDoc.save();
}

export async function watermarkPdfForBuyer(opts: {
  originalPdfBytes: Uint8Array | Buffer;
  buyerEmail: string;
  orderNumber: string;
  purchaseDateIso: string;
  productTitle: string;
}): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.load(opts.originalPdfBytes);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const dateLabel = opts.purchaseDateIso.slice(0, 10);
  const diagonalLine = `LICENSED TO ${opts.buyerEmail.toUpperCase()} • ${opts.orderNumber}`;
  const footerLine = `Personal Licensed Copy | Buyer: ${opts.buyerEmail} | Order: ${opts.orderNumber} | Date: ${dateLabel} | Yash Yaduvanshi`;

  const pages = pdfDoc.getPages();
  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    const { width, height } = page.getSize();

    // Subtle non-intrusive diagonal watermark across page center
    page.drawText(diagonalLine, {
      x: Math.max(36, width * 0.14),
      y: height * 0.36,
      size: 16,
      font: fontBold,
      color: rgb(0.28, 0.42, 0.78),
      opacity: 0.11,
      rotate: degrees(34),
    });

    // Subtle crisp footer license strip
    page.drawText(footerLine, {
      x: 28,
      y: 14,
      size: 7.5,
      font: fontRegular,
      color: rgb(0.32, 0.38, 0.52),
      opacity: 0.58,
      maxWidth: Math.max(240, width - 56),
    });
  }

  pdfDoc.setTitle(`${opts.productTitle} — Licensed to ${opts.buyerEmail}`);
  pdfDoc.setSubject(`Order ${opts.orderNumber} | Purchased ${dateLabel}`);
  pdfDoc.setCreator("Yash Yaduvanshi Digital Publishing");
  pdfDoc.setProducer("Yash Yaduvanshi Watermark Engine");

  return pdfDoc.save();
}

export async function generateStarterPdfBook(opts: {
  title: string;
  subtitle?: string | null;
  author: string;
  categoryName: string;
  chapters: string[];
  description: string;
  isDemo: boolean;
}): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const fontTitle = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontBody = await doc.embedFont(StandardFonts.Helvetica);

  // Page 1: Cover Page
  const cover = doc.addPage([595, 842]);
  cover.drawRectangle({
    x: 0,
    y: 0,
    width: 595,
    height: 842,
    color: rgb(0.03, 0.05, 0.11),
  });
  cover.drawRectangle({
    x: 36,
    y: 36,
    width: 523,
    height: 770,
    borderColor: rgb(0.22, 0.47, 0.96),
    borderWidth: 1.5,
  });

  cover.drawText("YASH YADUVANSHI DIGITAL PUBLISHING", {
    x: 64,
    y: 745,
    size: 11,
    font: fontTitle,
    color: rgb(0.45, 0.72, 1),
  });

  cover.drawText(opts.categoryName.toUpperCase(), {
    x: 64,
    y: 715,
    size: 10,
    font: fontBody,
    color: rgb(0.68, 0.56, 0.98),
  });

  cover.drawText(opts.title, {
    x: 64,
    y: 610,
    size: 26,
    font: fontTitle,
    color: rgb(0.96, 0.98, 1),
    maxWidth: 465,
    lineHeight: 34,
  });

  if (opts.subtitle) {
    cover.drawText(opts.subtitle, {
      x: 64,
      y: 480,
      size: 14,
      font: fontBody,
      color: rgb(0.75, 0.82, 0.93),
      maxWidth: 465,
      lineHeight: 20,
    });
  }

  cover.drawText(`Written by ${opts.author}`, {
    x: 64,
    y: 120,
    size: 13,
    font: fontTitle,
    color: rgb(0.9, 0.94, 1),
  });

  if (opts.isDemo) {
    cover.drawText("DEMO SAMPLE EDITION — Replace with final client manuscript before launch", {
      x: 64,
      y: 80,
      size: 9,
      font: fontBody,
      color: rgb(0.62, 0.69, 0.82),
    });
  }

  // Page 2: Overview & Table of Contents
  const tocPage = doc.addPage([595, 842]);
  tocPage.drawText("About This Edition", {
    x: 56,
    y: 775,
    size: 18,
    font: fontTitle,
    color: rgb(0.08, 0.12, 0.24),
  });
  tocPage.drawText(opts.description, {
    x: 56,
    y: 740,
    size: 11,
    font: fontBody,
    color: rgb(0.2, 0.24, 0.34),
    maxWidth: 483,
    lineHeight: 16,
  });
  tocPage.drawText("Table of Contents", {
    x: 56,
    y: 590,
    size: 16,
    font: fontTitle,
    color: rgb(0.08, 0.12, 0.24),
  });
  const chapterList = opts.chapters.length > 0 ? opts.chapters : ["Chapter 1: Foundations", "Chapter 2: Core Frameworks", "Chapter 3: Implementation Playbook", "Chapter 4: Mastery & Review"];
  chapterList.slice(0, 10).forEach((ch, idx) => {
    tocPage.drawText(`${idx + 1}. ${ch}`, {
      x: 64,
      y: 555 - idx * 26,
      size: 11,
      font: fontBody,
      color: rgb(0.16, 0.22, 0.36),
      maxWidth: 470,
    });
  });

  // Pages 3..6: Chapter Pages
  const chaptersToRender = chapterList.slice(0, 4);
  chaptersToRender.forEach((chapter, idx) => {
    const p = doc.addPage([595, 842]);
    p.drawText(`CHAPTER ${idx + 1}`, {
      x: 56,
      y: 780,
      size: 10,
      font: fontTitle,
      color: rgb(0.2, 0.42, 0.85),
    });
    p.drawText(chapter, {
      x: 56,
      y: 752,
      size: 19,
      font: fontTitle,
      color: rgb(0.08, 0.12, 0.22),
      maxWidth: 480,
    });
    const bodyParagraph =
      `This section of "${opts.title}" explores practical principles, mental models, and real-world workflows around ${chapter}. ` +
      `Designed by ${opts.author} for readers who prefer structured clarity over fluff, every chapter turns complex concepts into repeatable execution steps.\n\n` +
      `Key Takeaways:\n` +
      `• Clarify the core objective before adding complexity.\n` +
      `• Build measurable daily systems that compound across weeks.\n` +
      `• Audit execution weekly using concrete checklists and feedback loops.\n\n` +
      `Protected Digital Edition — Sample & full watermark verification enabled for Yash Yaduvanshi Store.`;

    p.drawText(bodyParagraph, {
      x: 56,
      y: 690,
      size: 11.5,
      font: fontBody,
      color: rgb(0.18, 0.22, 0.3),
      maxWidth: 480,
      lineHeight: 18,
    });
  });

  doc.setTitle(opts.title);
  doc.setAuthor(opts.author);
  return doc.save();
}

import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CartDrawer } from "@/components/store/CartDrawer";
import { AiBookFinderModal } from "@/components/store/AiBookFinderModal";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Yash Yaduvanshi — Premium 3D Digital Bookstore",
    template: "%s | Yash Yaduvanshi Digital Bookstore",
  },
  description:
    "Discover Knowledge. Unlock Possibilities. Explore premium e-books, study guides, digital courses, and learning resources with instant watermarked delivery.",
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "Yash Yaduvanshi",
    title: "Yash Yaduvanshi — Premium 3D Digital Bookstore",
    description:
      "Immersive 3D bookstore for premium e-books, guides, courses, and digital resources.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Yash Yaduvanshi — Premium 3D Digital Bookstore",
    description:
      "Premium e-books, study notes, courses, and digital resources with instant protected delivery.",
  },
};

export const viewport: Viewport = {
  themeColor: "#05070e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${spaceGrotesk.variable} dark`}
    >
      <body className="min-h-screen bg-[#05070e] font-sans text-slate-50 antialiased">
        <StoreProvider>
          <div className="relative flex min-h-screen flex-col">
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
            <CartDrawer />
            <AiBookFinderModal />
          </div>
        </StoreProvider>
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "../styles/menu.css";
import "../styles/admin.css";
import { getPublicSettings } from "@/lib/data";

const vazirmatn = localFont({
  src: "../../public/fonts/Vazirmatn.woff2",
  variable: "--font-vazirmatn",
  weight: "100 900",
  display: "swap",
  preload: true,
  fallback: ["Segoe UI", "Tahoma", "sans-serif"],
});

export async function generateMetadata(): Promise<Metadata> {
  let settings: Record<string, string> = {};
  try {
    settings = getPublicSettings();
  } catch {
    settings = {};
  }
  const name = settings.name || "منوی دیجیتال";
  const description =
    settings.about ||
    "منوی دیجیتال رستوران؛ دسته‌بندی، جست‌وجو و جزئیات کامل هر غذا.";

  return {
    metadataBase: new URL(
      process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"
    ),
    title: {
      default: `${name} — منو`,
      template: `%s | ${name}`,
    },
    description,
    applicationName: name,
    keywords: [name, "منو", "رستوران", "منوی دیجیتال", settings.tagline || ""].filter(
      Boolean
    ),
    icons: {
      icon: "/brand.svg",
      shortcut: "/brand.svg",
      apple: "/brand.svg",
    },
    manifest: "/manifest.webmanifest",
    openGraph: {
      type: "website",
      locale: "fa_IR",
      siteName: name,
      title: `${name} — منو`,
      description,
    },
    twitter: {
      card: "summary",
      title: `${name} — منو`,
      description,
    },
    robots: {
      index: true,
      follow: true,
    },
    formatDetection: {
      telephone: false,
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#0a0806",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" className={vazirmatn.variable}>
      <body>{children}</body>
    </html>
  );
}

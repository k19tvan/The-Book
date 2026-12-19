import type { Metadata, Viewport } from "next";
import { Inter, Literata, Newsreader, Crimson_Pro } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const literata = Literata({
  variable: "--font-literata",
  subsets: ["latin"],
  display: "swap",
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  display: "swap",
});

const crimson = Crimson_Pro({
  variable: "--font-crimson",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "The Book — Minimalist Digital Reader",
  description:
    "A minimalist, distraction-free EPUB e-reader with side-by-side bilingual Google Translate and Bionic Reading.",
  appleWebApp: { capable: true, title: "The Book", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F8F7F4",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${literata.variable} ${newsreader.variable} ${crimson.variable} h-full antialiased`}
    >
      <body className="min-h-dvh bg-[#F8F7F4] text-[#292824] font-sans selection:bg-[#F5E6A8] selection:text-[#292824]">
        {children}
      </body>
    </html>
  );
}

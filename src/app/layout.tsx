import type { Metadata } from "next";
import { Kanit, Oxanium } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { SiteImageEffects } from "@/components/site-image-effects";

const kanit = Kanit({
  variable: "--font-kanit",
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["thai", "latin"],
});

const oxanium = Oxanium({ variable: "--font-brand", weight: ["600", "700", "800"], subsets: ["latin"] });


export const metadata: Metadata = {
  title: "LrapX Store — ร้านขายไอดีเกมและเติมเกมออนไลน์",
  description:
    "ศูนย์รวมไอดีเกมสำเร็จรูป Free Fire, Roblox และบริการเติมเกมราคาดี ส่งไว ปลอดภัย มีประกัน เปิดให้บริการ 24 ชั่วโมง",
  keywords: ["LrapX Store", "ไอดีเกม", "เติมเกม", "Free Fire", "Roblox", "Robux", "เพชร Free Fire", "Gift Game Pass"],
  authors: [{ name: "LrapX Store" }],
  icons: {
    icon: [{ url: "/logo.svg?v=2", type: "image/svg+xml" }],
    shortcut: "/logo.svg?v=2",
    apple: "/logo.svg?v=2",
  },
  openGraph: {
    title: "LrapX Store — ร้านขายไอดีเกมและเติมเกมออนไลน์",
    description: "ไอดีเกมคุณภาพ เติมเกมราคาดี ส่งไวปลอดภัย มีประกัน",
    siteName: "LrapX Store",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" suppressHydrationWarning className="dark">
      <head>
        <link rel="preload" as="image" href="/images/store-motion-background.jpg" />
        <link rel="preload" as="image" href="/images/store-motion-composite.jpg" />
        <link rel="preload" as="image" href="/images/store-row-1.png" />
        <link rel="preload" as="image" href="/images/store-row-2.png" />
        <link rel="preload" as="image" href="/images/store-row-3.png" />
      </head>
      <body
        className={`${kanit.variable} ${oxanium.variable} antialiased bg-background text-foreground`}
      >
        <SiteImageEffects />
        {children}
        <Toaster />
      </body>
    </html>
  );
}

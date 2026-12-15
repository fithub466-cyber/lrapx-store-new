import type { Metadata } from "next";
import "@fontsource/kanit/400.css";
import "@fontsource/kanit/500.css";
import "@fontsource/kanit/600.css";
import "@fontsource/kanit/700.css";
import "@fontsource/oxanium/600.css";
import "@fontsource/oxanium/700.css";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { SiteImageEffects } from "@/components/site-image-effects";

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
      <body className="antialiased bg-background text-foreground">
        <SiteImageEffects />
        {children}
        <Toaster />
      </body>
    </html>
  );
}

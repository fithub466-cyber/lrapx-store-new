import type { Metadata } from "next";
import { Bungee, Kanit, Mitr, Oxanium } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { SiteImageEffects } from "@/components/site-image-effects";

const bungee = Bungee({ variable: "--font-bungee", weight: "400", subsets: ["latin"], display: "swap" });

const kanit = Kanit({
  variable: "--font-kanit",
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["thai", "latin"],
});

const mitr = Mitr({ variable: "--font-mitr", weight: ["400", "500", "600", "700"], subsets: ["thai", "latin"], display: "swap" });

const oxanium = Oxanium({ variable: "--font-brand", weight: ["600", "700", "800"], subsets: ["latin"] });


export const metadata: Metadata = {
  title: "LrapX Store — ร้านขายไอดีเกมและเติมเกมออนไลน์",
  description:
    "ศูนย์รวมไอดีเกมสำเร็จรูป Free Fire, Roblox และบริการเติมเกมราคาดี ส่งไว ปลอดภัย มีประกัน เปิดให้บริการ 24 ชั่วโมง",
  keywords: ["LrapX Store", "ไอดีเกม", "เติมเกม", "Free Fire", "Roblox", "Robux", "เพชร Free Fire", "Gift Game Pass"],
  authors: [{ name: "LrapX Store" }],
  icons: {
    icon: [{ url: "/images/lrapx-new-logo.png", type: "image/png" }],
    shortcut: "/images/lrapx-new-logo.png",
    apple: "/images/lrapx-new-logo.png",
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
      <body
        className={`${bungee.variable} ${kanit.variable} ${mitr.variable} ${oxanium.variable} antialiased bg-background text-foreground`}
      >
        <SiteImageEffects />
        {children}
        <Toaster />
      </body>
    </html>
  );
}

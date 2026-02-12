import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "GeoCat Compass - AI-Powered Support",
  description: "Advanced support ticket system optimized for GeoCat. Powered by GeoCat Compass Assistant.",
  keywords: ["GeoCat", "Compass", "Support", "Helpdesk", "AI", "Odoo"],
  authors: [{ name: "GeoCat Team" }],
  icons: {
    icon: "/favicon.ico", // Assuming default or we keep existing if not sure, but removing z-cdn link
  },
  openGraph: {
    title: "GeoCat Compass",
    description: "AI-powered support ticket management",
    url: "https://geocat.net", // Placeholder or local
    siteName: "GeoCat Compass",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "GeoCat Compass",
    description: "AI-powered support ticket management",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}

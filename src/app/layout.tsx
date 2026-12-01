import type { Metadata, Viewport } from "next";
import { uk } from "@/i18n/uk";
import "./globals.css";

export const metadata: Metadata = {
  title: uk.appName,
  description: "Трекер годин у іграх",
  appleWebApp: { capable: true, title: uk.appName, statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#0E1116", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uk">
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}

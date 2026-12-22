import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { isTheme, THEME_COOKIE, type Theme } from "@/features/settings/theme";
import { uk } from "@/i18n/uk";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: uk.appName, template: `%s · ${uk.appName}` },
  description: "Трекер годин у іграх",
  appleWebApp: { capable: true, title: uk.appName, statusBarStyle: "black-translucent" },
};

async function currentTheme(): Promise<Theme> {
  const v = (await cookies()).get(THEME_COOKIE)?.value;
  return isTheme(v) ? v : "system";
}

export async function generateViewport(): Promise<Viewport> {
  const theme = await currentTheme();
  const themeColor =
    theme === "dark"
      ? "#0E1116"
      : theme === "light"
        ? "#F3F5F9"
        : [
            { media: "(prefers-color-scheme: light)", color: "#F3F5F9" },
            { media: "(prefers-color-scheme: dark)", color: "#0E1116" },
          ];
  return { themeColor, width: "device-width", initialScale: 1 };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const theme = await currentTheme();
  return (
    <html lang="uk" data-theme={theme}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}

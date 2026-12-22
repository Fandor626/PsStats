import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PsStats",
    short_name: "PsStats",
    description: "Трекер годин у іграх",
    start_url: "/",
    display: "standalone",
    background_color: "#0E1116",
    theme_color: "#0E1116",
    lang: "uk",
    shortcuts: [
      { name: "Додати сесію", short_name: "Сесія", url: "/continue" },
      { name: "Нова гра", short_name: "Нова гра", url: "/games/new" },
      { name: "Статистика", short_name: "Статистика", url: "/stats" },
    ],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

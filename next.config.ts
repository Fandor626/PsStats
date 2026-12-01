import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Фото стискається в браузері до ~1200 px; Vercel обмежує тіло запиту 4,5 МБ.
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;

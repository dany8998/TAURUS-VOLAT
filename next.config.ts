import type { NextConfig } from "next";

// Cache Components are intentionally disabled for the MVP: every page reads the
// Supabase session cookie, so the classic dynamic rendering model is simpler.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

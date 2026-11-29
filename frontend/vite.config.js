import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import fs from "fs";
import path from "path";

const envDirCandidates = [
  path.resolve(__dirname, "."),
  path.resolve(__dirname, ".."),
  path.resolve(__dirname, "../.."),
];
const resolvedEnvDir =
  envDirCandidates.find((dir) => fs.existsSync(path.join(dir, ".env"))) || path.resolve(__dirname, "..");

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, resolvedEnvDir, ["VITE_", "NEXT_PUBLIC_CLERK_", "CLERK_PUBLISHABLE_KEY"]);
  const clerkPublishableKey =
    env.VITE_CLERK_PUBLISHABLE_KEY ||
    env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ||
    env.CLERK_PUBLISHABLE_KEY ||
    "";

  return {
    envDir: resolvedEnvDir,
    envPrefix: ["VITE_", "NEXT_PUBLIC_"],
    plugins: [react()],
    define: clerkPublishableKey && !env.VITE_CLERK_PUBLISHABLE_KEY
      ? {
          "import.meta.env.VITE_CLERK_PUBLISHABLE_KEY": JSON.stringify(clerkPublishableKey),
        }
      : undefined,
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes("node_modules")) return;
            if (id.includes("@clerk")) return "clerk-vendor";
            if (id.includes("@supabase")) return "supabase-vendor";
            if (id.includes("@sentry")) return "sentry-vendor";
            if (id.includes("react-dom") || id.includes("react-router") || id.includes(`${path.sep}react${path.sep}`) || id.includes("/react/")) {
              return "react-vendor";
            }
          },
        },
      },
    },
    server: {
      port: 5173,
      proxy: {
        "/api": {
          target: "http://localhost:3001",
          changeOrigin: true,
          secure: false,
        },
      },
    },
  };
});

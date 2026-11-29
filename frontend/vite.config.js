import { defineConfig } from "vite";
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

export default defineConfig({
  envDir: resolvedEnvDir,
  plugins: [react()],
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
});

import { defineConfig, type UserConfig } from "tsdown";

const shared = {
  format: ["esm", "cjs"],
  dts: true,
  treeshake: true,
  sourcemap: true,
  target: "es2022",
  deps: { neverBundle: ["react", "next", /^next\//, "@timonwa/app-utilities"] },
} satisfies UserConfig;

export default defineConfig([
  {
    ...shared,
    entry: { index: "src/index.ts", next: "src/next/index.ts" },
    // Each build cleans only its own files — the two run in parallel.
    clean: ["dist/index.*", "dist/next.*"],
    // Every hook here is client-side; without this banner a Next.js consumer
    // importing from a Server Component gets a cryptic hooks error instead of
    // the framework's clear "use client" guidance.
    banner: { js: '"use client";' },
  },
  {
    ...shared,
    // No banner: Server Components must be able to call these, and a
    // "use client" module would hand them client references instead.
    entry: { "next-server": "src/next/server.ts" },
    clean: ["dist/next-server.*"],
  },
]);

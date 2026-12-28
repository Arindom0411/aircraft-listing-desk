import type { NextConfig } from "next";

const config: NextConfig = {
  // PGlite loads its own WASM file, so Next.js must not bundle it.
  serverExternalPackages: ["@electric-sql/pglite"],
};

export default config;

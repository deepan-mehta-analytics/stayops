// ── Vitest configuration ──────────────────────────────────
import { defineConfig } from "vitest/config";              // typed config helper
import { fileURLToPath } from "node:url";                  // resolve project root for the @/ alias

export default defineConfig({
  test: {                                                  // test runner options
    environment: "node",                                   // pure logic — no DOM needed
    testTimeout: 20_000,                                   // the first load of the Google library can take 9 s on a busy PC
    exclude: ["node_modules/**", ".next/**", "e2e/**"],    // browser tests run with `npm run e2e`
  },
  resolve: {                                               // module resolution options
    alias: {                                               // path alias map
      "@": fileURLToPath(new URL(".", import.meta.url)),   // map @/ to the project root (mirrors tsconfig paths)
    },
  },
});

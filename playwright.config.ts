// ── Browser tests ─────────────────────────────────────────
// Own port, own in-memory database, made-up keys: live data, accounts and money are out of reach.
import { defineConfig, devices } from "@playwright/test";                // test runner

const DATABASE_PORT = 5441;                                              // in-memory test database
const APP_PORT = 3112;                                                   // test copy of the app

export default defineConfig({
  testDir: "e2e",                                                        // the test files
  workers: 1,                                                            // the test database answers one question at a time
  retries: process.env.CI ? 1 : 0,                                       // one more try on GitHub
  reporter: [["list"], ["html", { open: "never" }]],                     // text, and a report to download
  use: { baseURL: `http://localhost:${APP_PORT}`, trace: "on-first-retry" }, // details for a failed test
  projects: [
    { name: "computer", use: { ...devices["Desktop Chrome"] } },         // wide screen
    { name: "phone", use: { ...devices["Pixel 7"] }, grep: /every page/ }, // narrow screen, layout only
  ],
  webServer: [
    { command: "npx tsx e2e/serve-throwaway-database.ts", port: DATABASE_PORT, reuseExistingServer: false, env: { TEST_DATABASE_PORT: String(DATABASE_PORT) } }, // fresh demo data
    {
      command: `npm run build && npx next start -p ${APP_PORT}`,         // the real production build
      url: `http://localhost:${APP_PORT}/login`,                         // ready when this answers
      timeout: 240_000,                                                  // time to build
      reuseExistingServer: false,                                        // never test an old copy
      env: {
        TEST_BUILD_FOLDER: ".next/browser-tests",                        // leaves the normal build alone
        DATABASE_URL: `postgres://postgres:postgres@127.0.0.1:${DATABASE_PORT}/postgres`, // test database only
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:9",                  // nobody can sign in
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-only",                      // made up
        NEXT_PUBLIC_ENABLE_AI_AGENT: "true",                             // show the Analyze button
        NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN: "",                           // no visitor statistics
        ANTHROPIC_API_KEY: "",                                           // no paid calls
        CRON_SECRET: "",                                                 // no scheduled jobs
      },
    },
  ],
});

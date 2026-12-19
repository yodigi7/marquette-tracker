import { defineConfig, devices } from "@playwright/test";

// Vite preview binds to localhost (IPv6 here), not 127.0.0.1.
const baseURL = "http://localhost:4173/marquette-tracker";

export default defineConfig({
  testDir: "./e2e",
  reporter: "list",
  use: {
    baseURL,
    ...devices["Desktop Chrome"],
  },
  webServer: {
    // The offline check needs the service worker, which only exists in a build.
    command: "pnpm build && pnpm preview --port 4173 --strictPort",
    url: `${baseURL}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});

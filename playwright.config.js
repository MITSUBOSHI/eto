import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:8765",
    browserName: process.env.BROWSER || "chromium",
    launchOptions: process.env.BROWSER !== "webkit" && process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {},
  },
  webServer: {
    command: "python3 -m http.server 8765 --bind 127.0.0.1 --directory docs",
    url: "http://127.0.0.1:8765",
  },
});

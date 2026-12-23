import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/unit",
  // Browser tests bundle and mount real components, which takes several seconds
  // on a slow CI runner.
  timeout: 20_000,
  // A committed `test.only` would skip the rest of the suite and still pass.
  forbidOnly: Boolean(process.env.CI),
  fullyParallel: false,
  workers: 1,
  reporter: "list",
});

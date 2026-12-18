import { defineConfig, devices } from "@playwright/test";

/** Pruebas E2E de los flujos (Fase 4). Requiere la app en marcha: npm run build && npm start */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 30_000,
  fullyParallel: false,
  use: {
    baseURL: process.env.E2E_URL ?? "http://localhost:3000",
    locale: "es-PE",
    timezoneId: "America/Lima",
  },
  projects: [
    { name: "escritorio", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 860 } } },
    { name: "movil", use: { ...devices["Pixel 7"], viewport: { width: 375, height: 812 } } },
  ],
});

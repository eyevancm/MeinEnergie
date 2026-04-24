import { test, expect } from "@playwright/test";

test("dashboard loads without error", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator("[data-testid=grid-signal-banner]")).toBeVisible();
});

test("consumption chart canvas is rendered", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("canvas")).toBeVisible();
});

test("grid signal banner shows a valid signal", async ({ page }) => {
  await page.goto("/");
  const banner = page.locator("[data-testid=grid-signal-banner]");
  await expect(banner).toBeVisible();
  const text = await banner.innerText();
  expect(["green", "amber", "red"].some(s => text.toLowerCase().includes(s))).toBe(true);
});

test("negative hours stat card is visible", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("[data-testid=negative-hours-stat]")).toBeVisible();
});

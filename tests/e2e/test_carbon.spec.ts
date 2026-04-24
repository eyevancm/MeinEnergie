import { test, expect } from "@playwright/test";

test("carbon page loads all three domain tiles", async ({ page }) => {
  await page.goto("/carbon");
  await expect(page.locator("[data-testid=domain-electricity]")).toBeVisible();
  await expect(page.locator("[data-testid=domain-transport]")).toBeVisible();
  await expect(page.locator("[data-testid=domain-heating]")).toBeVisible();
});

test("shows estimated tags for transport and heating", async ({ page }) => {
  await page.goto("/carbon");
  // wait for data to load
  await expect(page.locator("[data-testid=domain-electricity]")).toBeVisible();
  const tags = page.locator("[data-testid=estimated-tag]");
  await expect(tags).toHaveCount(2);
});

test("benchmark bars are rendered", async ({ page }) => {
  await page.goto("/carbon");
  await expect(page.locator("[data-testid=bench-bar-vienna]")).toBeVisible();
  await expect(page.locator("[data-testid=bench-bar-2040]")).toBeVisible();
});

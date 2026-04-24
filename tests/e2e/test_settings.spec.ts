import { test, expect } from "@playwright/test";

test("settings pre-populate from API", async ({ page }) => {
  await page.goto("/settings");
  const persons = await page.inputValue("[data-testid=persons-input]");
  expect(parseInt(persons)).toBeGreaterThan(0);
});

test("car mode shows vehicle type field", async ({ page }) => {
  await page.goto("/settings");
  await page.selectOption("[data-testid=commute-mode-select]", "car");
  await expect(page.locator("[data-testid=vehicle-type-select]")).toBeVisible();
});

test("transit mode hides vehicle type field", async ({ page }) => {
  await page.goto("/settings");
  await page.selectOption("[data-testid=commute-mode-select]", "transit");
  await expect(page.locator("[data-testid=vehicle-type-select]")).not.toBeVisible();
});

test("save persists across navigation", async ({ page }) => {
  await page.goto("/settings");
  await page.fill("[data-testid=apartment-m2-input]", "90");
  await page.click("[data-testid=settings-save-btn]");
  // Wait for save confirmation
  await expect(page.locator("[data-testid=settings-save-btn]")).toContainText("Saved");
  await page.goto("/carbon");
  await page.goto("/settings");
  expect(await page.inputValue("[data-testid=apartment-m2-input]")).toBe("90");
});

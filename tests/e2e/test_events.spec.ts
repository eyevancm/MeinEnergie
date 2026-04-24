import { test, expect } from "@playwright/test";

test("events page shows empty state on fresh load", async ({ page }) => {
  // Clean up any pre-existing events first
  const events = await page.request.get("/api/events");
  const list = await events.json();
  for (const ev of list) {
    await page.request.delete(`/api/events/${ev.id}`);
  }

  await page.goto("/events");
  await expect(page.locator("[data-testid=events-empty-state]")).toBeVisible();
});

test("can create a new event", async ({ page }) => {
  // Seed clean state
  const existing = await (await page.request.get("/api/events")).json();
  for (const ev of existing) {
    await page.request.delete(`/api/events/${ev.id}`);
  }

  await page.goto("/events");
  await page.fill("[data-testid=event-date-input]", "2025-11-03");
  await page.selectOption("[data-testid=event-type-select]", "new_appliance");
  await page.fill("[data-testid=event-description-input]", "Dishwasher");
  await page.click("[data-testid=event-submit-btn]");
  await expect(page.locator("[data-testid=event-row]")).toHaveCount(1);
});

test("clicking event row shows analysis panel", async ({ page }) => {
  await page.request.post("/api/events", {
    data: { date: "2025-06-15", event_type: "new_appliance", description: "Test" },
  });
  await page.goto("/events");
  await page.click("[data-testid=event-row]");
  await expect(page.locator("[data-testid=analysis-panel]")).toBeVisible();
});

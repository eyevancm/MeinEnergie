// Scenario: Full dashboard load
// Simulates a user opening the dashboard and browsing different time ranges.
const scenario = async (page) => {
    // Load the dashboard (triggers consumption, benchmarks, cost, ceiling, CFE)
    await page.goto("http://host.docker.internal:8000");
    await page.waitForTimeout(5000);

    // Switch to 30-day view
    const btn30d = await page.$('button.range-btn:has-text("30d")');
    if (btn30d) {
        await btn30d.click();
        await page.waitForTimeout(3000);
    }

    // Change CFE threshold to 70%
    const select = await page.$("#cfeThreshold");
    if (select) {
        await select.selectOption("70");
        await page.waitForTimeout(3000);
    }

    // Switch to weekly granularity
    const weekBtn = await page.$('button.gran-btn:has-text("Week")');
    if (weekBtn) {
        await weekBtn.click();
        await page.waitForTimeout(3000);
    }
};

module.exports = scenario;

// Scenario: Simulator interaction
// Simulates a user selecting energy-saving scenarios and running a simulation.
const scenario = async (page) => {
    await page.goto("http://host.docker.internal:8000");
    await page.waitForTimeout(5000);

    // Select first two scenarios (standby + LED)
    const checkboxes = await page.$$("#scenarioList input[type=checkbox]");
    if (checkboxes.length >= 2) {
        await checkboxes[0].click();
        await page.waitForTimeout(500);
        await checkboxes[1].click();
        await page.waitForTimeout(500);
    }

    // Run the simulation
    const runBtn = await page.$("#simRunBtn");
    if (runBtn) {
        await runBtn.click();
        await page.waitForTimeout(5000);
    }

    // Select all scenarios and re-run
    for (const cb of checkboxes) {
        const checked = await cb.isChecked();
        if (!checked) {
            await cb.click();
            await page.waitForTimeout(300);
        }
    }

    if (runBtn) {
        await runBtn.click();
        await page.waitForTimeout(5000);
    }
};

module.exports = scenario;

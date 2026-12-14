import { expect, test, type Locator } from '@playwright/test';
import { prepare, version } from './harness.ts';

// Issue #21: the open-needs disclosure beside the progress bar and patient needs as pills. Markup as in the live
// German game (December 2026), texts synthetic.
for (const theme of ['light', 'dark']) test(`mission cards put the needs toggle beside the bar and patient needs in one row (${theme})`, async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved['https://game.test:changelogVersion'] = version;
    await page.goto(`https://game.test/?lang=de&theme=${theme}`);
    const card = page.locator('.missionSideBarEntry').first();
    await card.locator('.col-xs-11').evaluate(column => column.insertAdjacentHTML('beforeend', `
        <div id="mission_missing_1" class="alert alert-danger">
            <div data-requirement-type="vehicles"><b>Fehlende Fahrzeuge:</b> 2 Löschfahrzeuge, 1 ELW 1</div>
        </div>
        <div id="mission_missing_short_1" class=""></div>
        <div id="mission_patients_1" class="row"><div class="col-md-12" id="mission_patient_summary_1">
            <img src="/images/fire_rot.png" class="mission_list_patient_icon"><strong>10 Patienten</strong> - 9 unbehandelte Patienten
            <div class="alert alert-danger"><strong>1x</strong> Wir benötigen: LNA</div>
            <div class="alert alert-danger"><strong>3x</strong> Wir benötigen: RTW</div>
        </div></div>`));
    const bar = card.locator('.mission_progress');
    const toggle = card.locator('.lssw-card-needs > summary');
    await expect(toggle).toBeVisible();
    const box = (locator: Locator) => locator.evaluate(node => node.getBoundingClientRect().toJSON());
    // Beside the bar: the toggle starts right of the bar and overlaps it vertically.
    let [barBox, toggleBox] = [await box(bar), await box(toggle)];
    expect(toggleBox.left).toBeGreaterThanOrEqual(barBox.right);
    expect(toggleBox.top).toBeLessThan(barBox.bottom);
    expect(barBox.width).toBeGreaterThan(100);
    // Opened, the needs take the full width below the bar.
    await toggle.click();
    await expect(card.locator('.lssw-card-needs dd')).toHaveText(['2', '1']);
    [barBox, toggleBox] = [await box(bar), await box(toggle)];
    expect(toggleBox.top).toBeGreaterThanOrEqual(barBox.bottom);
    await toggle.click();
    // Two patient needs share one line.
    const pills = card.locator('[id^="mission_patient_summary_"] > .alert');
    const tops = await pills.evaluateAll(list => new Set(list.map(node => Math.round(node.getBoundingClientRect().top))).size);
    expect(tops).toBe(1);
    // Needs the layout does not group keep the full-width box below the bar.
    await card.locator('#mission_missing_1').evaluate(box => box.insertAdjacentHTML('beforeend',
        '<div data-requirement-type="other"><a href="#x">Sonderbedarf</a></div>'));
    await expect(card.locator('[data-requirement-type="other"]')).toBeVisible();
    [barBox, toggleBox] = [await box(bar), await box(toggle)];
    expect(toggleBox.top).toBeGreaterThanOrEqual(barBox.bottom);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(harness.errors).toEqual([]);
});

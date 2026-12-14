import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { prepare } from './harness.ts';

// Issue #23: one family of surfaces in the dark mission window.
test('the dark mission window uses one family of surfaces and readable notices', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('https://game.test/missions/1?kind=alliance&lang=de&theme=dark');
    await expect(page.locator('body')).toHaveClass(/lssw-mission/);
    await page.locator('#col_left').evaluate(column => column.insertAdjacentHTML('afterbegin',
        '<div class="alert alert-danger fixture-patient-need">Wir benötigen: RTW</div>'));
    const token = (name: string) => page.evaluate(name => {
        const probe = document.createElement('i');
        probe.style.color = getComputedStyle(document.body).getPropertyValue(name);
        document.body.append(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
    }, name);
    await expect(page.locator('body')).toHaveCSS('background-color', await token('--lssw-soft'));
    const rows = page.locator('#mission_vehicle_at_mission > tbody > tr');
    const colors = await rows.evaluateAll(list => list.map(row => getComputedStyle(row).backgroundColor));
    expect(colors).not.toContain('rgb(80, 80, 80)');
    expect(colors).not.toContain('rgb(50, 50, 50)');
    await expect(page.locator('#mission_reply_content')).toHaveCSS('background-color', await token('--lssw-surface'));
    await expect(page.locator('.fixture-patient-need')).toHaveCSS('background-color', await token('--lssw-off-surface'));
    const scan = await new AxeBuilder({ page }).include('#col_left').include('#new_mission_reply').withRules(['color-contrast']).analyze();
    expect(scan.violations.flatMap(violation => violation.nodes.map(node => node.target.join(' ')))).toEqual([]);
    // Light mode keeps the game's surfaces.
    await page.evaluate(() => GM_setValue(`${location.origin}:einsatzfensterOptik`, false));
    await expect(page.locator('#mission_reply_content')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    expect(harness.errors).toEqual([]);
});

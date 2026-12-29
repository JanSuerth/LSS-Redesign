import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

let script: string;
test.beforeAll(async () => { script = await buildV2(); });
test.use({ viewport: { width: 1208, height: 747 } });
test.beforeEach(async ({ context }) => {
    await context.route('https://game.test/**', route =>
        fulfillFixture(route, new URL(route.request().url()).pathname, { '/missions/1': 'mission.html' }));
    await context.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, script);
});

for (const theme of ['light', 'dark']) {
    test('dense mission headers, tab indicators and assigned rows remain accessible in ' + theme, async ({ page }) => {
        await page.goto('https://game.test/missions/1?kind=alliance&lang=de&missionType=1&vehicleTable&distance&aaoGrid&unitTables&patients=16&manyVehicles&theme=' + theme);
        for (const id of ['native', 'sim', 'compact', 'overview']) {
            await page.selectOption('#mw-layout', id);
            await expect(page.locator('.mw-unit-source th[data-mwa-column=status]')).toHaveCount(2);
            await expect(page.locator('#h2_write_feedback')).toHaveAttribute('aria-level', '3');
            if (id === 'sim') await page.locator('#mission-form #tabs a:visible').first().hover({ timeout: 3000 });
            const audit = await new AxeBuilder({ page }).include('#mw-area')
                .withRules(['color-contrast', 'empty-table-header', 'heading-order', 'label-content-name-mismatch']).analyze();
            expect.soft(audit.violations.map(rule => [rule.id, rule.nodes[0].target]), id).toEqual([]);
        }
    });
}

test('native skin keeps readable unit links and announces changing counts on icon tabs', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('lssr2:game.test:skin', '"game"'));
    await page.goto('https://game.test/missions/1?kind=alliance&lang=de&unitTables&patients=16&theme=dark');
    await expect(page.locator('body')).toHaveAttribute('data-lssr-skin', 'game');
    const audit = await new AxeBuilder({ page }).include('.mw-units').withRules(['color-contrast']).analyze();
    expect(audit.violations).toEqual([]);
    await expect(page.locator('#mission_vehicle_driving thead th').first()).toHaveAccessibleName('Status');
    await expect(page.locator('#mission_vehicle_driving thead th').last()).toHaveAccessibleName('Aktionen');
    await page.selectOption('#mw-layout', 'sim');
    await page.setViewportSize({ width: 900, height: 747 });
    const people = page.getByRole('tab', { name: /Personen/ });
    await expect(people).toHaveAccessibleName('Personen 16');
    await expect(people).toHaveAccessibleDescription('Patienten');
    await page.locator('.mission_patient').first().evaluate(node => node.remove());
    await expect(people).toHaveAccessibleName('Personen 15');
    await expect(people).toHaveAccessibleDescription('Patienten');
    await page.locator('.mission_patient').evaluateAll(nodes => nodes.forEach(node => node.remove()));
    await expect(people).toHaveAccessibleName('Personen');
    await expect(people).not.toHaveAttribute('aria-description');
});

for (const [skin, theme] of [['game', 'light'], ['drk', 'dark']]) {
    test('mission state, response control and rule filter targets in ' + skin + ' ' + theme, async ({ page }) => {
        await page.setViewportSize({ width: 960, height: 720 });
        await page.addInitScript(id => localStorage.setItem('lssr2:game.test:skin', JSON.stringify(id)), skin);
        await page.goto('https://game.test/missions/1?kind=own&lang=de&vehicleNeeds&vehicleTable&unitTables&patients=8&gameFrame&theme=' + theme);
        await expect(page.locator('body')).toHaveAttribute('data-lssr-skin', skin);
        await page.locator('.mw-filters').getByRole('checkbox', { name: 'Passend', exact: true }).check();
        const audit = await new AxeBuilder({ page }).include('.mw-response').include('.mw-filters')
            .withRules(['color-contrast', 'target-size']).analyze();
        expect.soft(audit.violations.map(rule => [rule.id, rule.nodes[0].target]), skin).toEqual([]);
        await page.selectOption('#mw-layout', 'sim');
        const status = await new AxeBuilder({ page }).include('.mw-sim-state').include('.mw-sim-rail')
            .withRules(['color-contrast']).analyze();
        expect.soft(status.violations.map(rule => [rule.id, rule.nodes[0].target]), skin).toEqual([]);
    });
}

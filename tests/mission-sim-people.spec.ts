import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture, readFixture } from './read-fixture.ts';

let source: string;
test.beforeAll(async () => { source = await buildV2(); });
test.beforeEach(async ({ context }) => {
    await context.route('**/*', route => {
        const { pathname } = new URL(route.request().url());
        if (pathname !== '/missions/1') return fulfillFixture(route, pathname, {});
        const body = readFixture('mission.html').replace('id="col_left" class="col-lg-6">',
            'id="col_left" class="col-lg-6"><div id="prisoner_full_view"><div class="mission_prisoner">'
            + '<span class="prisoner_name">Sample prisoner</span> <button class="btn btn-default" type="button"'
            + ' onclick="this.dataset.pressed = Number(this.dataset.pressed || 0) + 1">Open native transport</button>'
            + '</div></div>');
        return route.fulfill({ contentType: 'text/html', body });
    });
    await context.addInitScript(script => { window.unsafeWindow = window; new Function(script)(); }, source);
});

for (const [theme, width] of [['light', 1280], ['dark', 760]] as const) {
    test(`SimModus keeps patient rows and native transport usable in ${theme} at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`https://game.test/missions/1?kind=own&lang=en&theme=${theme}&patients=31`);
        const transport = page.getByRole('button', { name: 'Open native transport', includeHidden: true });
        const original = await transport.elementHandle();
        const originalToggle = await page.locator('#toggle_button').elementHandle();
        await page.selectOption('#mw-layout', 'sim');
        await page.getByRole('tab', { name: /^People/u }).click();

        const patients = page.locator('.mw-live[data-panel=patients]');
        const cards = patients.locator('.mission_patient');
        await expect(cards).toHaveCount(31);
        await expect(cards.first()).toBeHidden();
        await expect(patients.getByRole('button', { name: 'Total 31' })).toBeVisible();
        const search = patients.getByRole('searchbox');
        await search.fill('Sample A.');
        await expect(patients.locator('.mission_patient:visible')).toHaveCount(1);
        await expect(cards.first()).toContainText('NEF');
        await expect(cards.first()).toContainText('Transport');
        await expect(cards.first().locator('.mwp-percent')).toHaveText('40%');
        await expect(cards.first().locator('.patient_progress')).toBeVisible();
        for (const selector of ['.mw-live[data-panel=patients]', '.mwp-controls', '.mission_patient:visible', '.mission_prisoner']) {
            const row = page.locator(selector).first();
            expect(await row.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
        }

        await transport.click();
        await expect(transport).toHaveAttribute('data-pressed', '1');
        expect(await transport.evaluate((node, native) => node === native, original)).toBe(true);
        expect(await page.locator('#toggle_button').evaluate((node, native) => node === native, originalToggle)).toBe(true);
        expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
        await search.fill('');
        await expect(cards.first()).toBeHidden();
    });
}

test('the SimModus editor illustrates both people panels with scoped game hooks', async ({ page }) => {
    await page.goto('https://game.test/missions/1?kind=own&lang=en&patients');
    await page.selectOption('#mw-layout', 'sim');
    await page.locator('#mw-edit').click();
    const editor = page.locator('dialog.lssr-mw-editor');
    await editor.locator('.mwe-advanced').click();
    const patients = editor.locator('.mwe-card[data-panel=patients]');
    const prisoners = editor.locator('.mwe-card[data-panel=prisoners]');
    await expect(patients.locator('[data-mwe-node=patient_full_view] .mission_patient')).toHaveCount(3);
    await expect(patients.locator('.mwp-percent').first()).toHaveText('27%');
    await expect(prisoners.locator('[data-mwe-node=prisoner_full_view] .mission_prisoner')).toHaveCount(2);
    await expect(editor.locator('#patient_full_view,#toggle_button,#prisoner_full_view')).toHaveCount(0);
    await expect(patients.locator('.mwp-controls input')).toHaveJSProperty('inert', true);
    await editor.locator('.mwe-scenario').selectOption('mass');
    await expect(patients.locator('.mission_patient')).toHaveCount(16);
    await expect(prisoners.locator('.mw-empty')).toBeAttached();
});

test('patient preview only illustrates the enabled suggestion scopes and keeps them inert', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('lssr2:game.test:feature.vehicleSuggestion', 'true'));
    await page.goto('https://game.test/missions/1?kind=own&lang=en&patients');
    await page.selectOption('#mw-layout', 'sim');
    await page.locator('#mw-edit').click();
    const editor = page.locator('dialog.lssr-mw-editor');
    await editor.locator('.mwe-advanced').click();
    const patients = editor.locator('.mwe-card[data-panel=patients]');
    for (const scope of ['all', 'single']) {
        await expect(patients.locator('.mwp-suggest[data-scope=' + scope + ']')).toHaveJSProperty('inert', true);
    }
    await editor.getByRole('tab', { name: /^People/u }).click();
    await editor.getByRole('button', { name: 'Properties · Patients' }).click();
    await editor.getByRole('combobox', { name: 'Grouping', exact: true }).selectOption('group');
    await expect(patients.locator('.mwp-group .mwp-suggest')).toHaveJSProperty('inert', true);
    await expect(patients.locator('.mwp-group [data-scope=group]')).toHaveCount(1);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

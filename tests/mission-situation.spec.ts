import { expect, test, type Page } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture, readFixture } from './read-fixture.ts';

const origin = 'https://game.test';
const situation = '.mw-live[data-panel=situation]';
const waterHolder = '#mission_water_holder_1';
const fields = ['water', 'foam', 'pump', 'personnel'] as const;
let script: string;

function supply(kind: 'foam' | 'pump', have: number, need: number) {
    const width = have / need * 100;
    return `<div id="mission_${kind}_holder_1"><div class="progress">
        <div class="mission_${kind}_bar_at_mission_1 progress-bar" role="progressbar"
            data-water-has="${have}" data-need_water="${need}" style="width:${width}%"></div>
    </div></div>`;
}

test.beforeAll(async () => { script = await buildV2(); });
test.beforeEach(async ({ context }) => {
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== origin) return route.abort();
        if (url.pathname !== '/missions/1' || !url.searchParams.has('supplies')) {
            return fulfillFixture(route, url.pathname, { '/missions/1': 'mission.html' });
        }
        const body = readFixture('mission.html').replace('<div id="col_left" class="col-lg-6"></div>',
            `<div id="col_left" class="col-lg-6">${supply('foam', 150, 300)}${supply('pump', 4_000, 8_000)}</div>`);
        return route.fulfill({ contentType: 'text/html', body });
    });
    await context.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, script);
});

async function openMission(page: Page, flags = 'supplies') {
    await page.goto(`${origin}/missions/1?kind=own&lang=de&vehicleNeeds&vehicleTable&${flags}`);
}

test('SimModus situation follows native supply attributes and personnel counters', async ({ page }) => {
    await openMission(page);
    await page.locator('#mw-layout').selectOption('sim');
    const panel = page.locator('#mw-area .mw-panel[data-panel=situation]');
    const live = panel.locator(situation);
    const water = live.locator('[data-field=water]');
    const personnel = live.locator('[data-field=personnel]');

    await expect(panel.getByText('Lage', { exact: true })).toBeVisible();
    for (const field of fields) await expect(live.locator(`[data-field=${field}]`)).toBeVisible();
    await expect(water).toContainText(/(?<![\d.])9\.600\s*\/\s*12\.000(?![\d.])/u);
    await expect(water).toContainText(/(?<![\d.])2\.400(?![\d.])/u);
    await expect(live.locator('[data-field=foam]')).toContainText(/(?<![\d.])150\s*\/\s*300(?![\d.])/u);
    await expect(live.locator('[data-field=pump]')).toContainText(/(?<![\d.])4\.000\s*\/\s*8\.000(?![\d.])/u);
    await expect(water.locator('[data-part=at]')).toBeVisible();
    await expect(water.locator('[data-part=driving]')).toBeVisible();
    await expect(water.locator('[data-part=selected]')).toBeHidden();

    // The game can change its data before it changes the bar text or widths.
    const at = page.locator(`${waterHolder} .mission_water_bar_at_mission_1`);
    await at.evaluate(el => el.setAttribute('data-water-has', '7000'));
    await expect(water).toContainText(/(?<![\d.])10\.600\s*\/\s*12\.000(?![\d.])/u);
    await expect(water).toContainText(/(?<![\d.])1\.400(?![\d.])/u);

    const selected = page.locator(`${waterHolder} .mission_water_bar_selected_1`);
    await selected.evaluate((el: HTMLElement) => {
        el.setAttribute('data-water-has', '1000');
        el.style.width = '8%';
        el.style.display = '';
    });
    await expect(water.locator('[data-part=selected]')).toBeVisible();
    await expect(water).toContainText(/(?<![\d.])10\.600\s*\/\s*12\.000(?![\d.])/u);
    await expect(water).toContainText(/(?<![\d.])1\.400(?![\d.])/u);

    await page.locator(`${waterHolder} .progress-bar`).evaluateAll(bars => {
        for (const bar of bars) bar.setAttribute('data-need_water', '14000');
    });
    await expect(water).toContainText(/(?<![\d.])10\.600\s*\/\s*14\.000(?![\d.])/u);
    await expect(water).toContainText(/(?<![\d.])3\.400(?![\d.])/u);

    await expect(personnel).toContainText(/(?<![\d.])0(?![\d.])/u);
    const crew = page.locator('#amount_of_people .amount_of_people_label').first().locator('.label');
    await crew.evaluate(el => {
        el.textContent = '17';
        el.classList.replace('label-danger', 'label-success');
    });
    await expect(personnel).toContainText(/(?<![\d.])17(?![\d.])/u);
    await expect(personnel).not.toContainText(/(?<![\d.])0(?![\d.])/u);
});

test('switching layouts preserves the native supply holder and dispatch control', async ({ page }) => {
    await openMission(page, 'supplies&liveBar');
    const layout = page.locator('#mw-layout');
    await layout.selectOption('native');
    const holder = page.locator(waterHolder);
    const alarm = page.locator('#mission_alarm_btn');
    const originalHolder = await holder.elementHandle();
    const originalAlarm = await alarm.elementHandle();

    await layout.selectOption('sim');
    const missing = page.locator('#mw-area .mw-live[data-panel=missing]');
    await expect(missing.locator(waterHolder)).toBeVisible();
    await expect(page.locator(situation).locator(waterHolder)).toHaveCount(0);
    await expect(holder).toHaveCount(1);
    expect(await holder.evaluate((node, original) => node === original, originalHolder)).toBe(true);
    expect(await alarm.evaluate((node, original) => node === original, originalAlarm)).toBe(true);

    await layout.selectOption('native');
    await expect(page.locator(situation)).toHaveCount(0);
    await expect(holder).toBeVisible();
    await expect(alarm).toBeVisible();
    expect(await holder.evaluate((node, original) => node === original, originalHolder)).toBe(true);
    expect(await alarm.evaluate((node, original) => node === original, originalAlarm)).toBe(true);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    await alarm.click();
    expect(await page.evaluate(() => window.__nativeActions)).toBe(1);
});

test('the 960px SimModus drawer opens and closes the situation panel', async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 730 });
    await openMission(page, 'supplies&theme=dark');
    await page.locator('#mw-layout').selectOption('sim');
    const drawer = page.locator('#mw-area .mw-sim-left');
    const live = drawer.locator(situation);
    const toggle = page.locator('#mw-area .mw-sim-rail').getByRole('button', { name: 'Lage', exact: true });

    await expect(live).toBeHidden();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(live.locator('[data-field=water]')).toBeInViewport();
    await expect.poll(() => drawer.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await page.keyboard.press('Escape');
    await expect(live).toBeHidden();
    await expect(toggle).toBeFocused();
});

test('the full SimModus editor example previews all situation fields', async ({ page }) => {
    await openMission(page, '');
    await page.locator('#mw-layout').selectOption('sim');
    await page.locator('#mw-edit').click();
    const editor = page.locator('.lssr-mw-editor');
    await editor.locator('.mwe-advanced').click();
    await expect(editor.locator('.mwe-scenario')).toHaveValue('full');
    const preview = editor.locator('.mw-sim-left .mwe-card[data-panel=situation]');
    await expect(preview.getByText('Lage', { exact: true })).toBeVisible();
    for (const field of fields) await expect(preview.locator(`[data-field=${field}]`)).toBeVisible();
});

test('Lage keeps its empty slot and follows supply holders added, replaced and removed later', async ({ page }) => {
    await openMission(page, '');
    await page.locator('#amount_of_people').evaluate(node => node.replaceChildren());
    await page.selectOption('#mw-layout', 'sim');
    const live = page.locator(situation);
    await expect(live.locator('.mw-empty')).toHaveText('Lage N/A');
    await expect(live.locator('.mw-empty')).toBeVisible();
    await page.locator('#col_left').evaluate((node, html) => node.insertAdjacentHTML('beforeend', html), supply('foam', 150, 300));
    await expect(live.locator('[data-field=foam]')).toContainText('150 / 300');
    await expect(live.locator('.mw-empty')).toBeHidden();
    await page.locator('#mission_foam_holder_1').evaluate((node, html) => { node.outerHTML = html; }, supply('foam', 250, 300));
    await expect(live.locator('[data-field=foam]')).toContainText('250 / 300');
    await page.locator('#mission_foam_holder_1').evaluate(node => node.remove());
    await expect(live.locator('.mw-empty')).toBeVisible();
});

test('personal layout keeps field order, visibility and open disclosures across updates', async ({ page }) => {
    await page.addInitScript(() => {
        const root = { kind: 'column', children: [
            { kind: 'panel', panel: 'situation', order: ['foam', 'water', 'personnel'], hidden: ['pump'], collapsed: ['water'] },
            { kind: 'panel', panel: 'vehicles' },
            { kind: 'panel', panel: 'dispatch' },
        ] };
        localStorage.setItem('lssr2:game.test:mission.presets', JSON.stringify({ version: 1, active: 'own-scene',
            personal: [{ name: 'Scene', id: 'own-scene', root, navigation: 'footer' }] }));
    });
    await page.goto(origin + '/missions/1?kind=own&lang=en&supplies&vehicleTable');
    const live = page.locator(situation);
    await expect(page.locator('#mw-layout')).toHaveValue('own-scene');
    expect(await live.locator('[data-field]:not(.mw-suppressed)').evaluateAll(els => els.map(el => el.getAttribute('data-field'))))
        .toEqual(['foam', 'water', 'personnel']);
    await expect(live.locator('[data-field=pump]')).toBeHidden();
    const water = live.locator('[data-field=water]');
    await expect(water).toBeHidden();
    await live.locator('summary', { hasText: 'Water' }).click();
    await page.locator(waterHolder + ' .mission_water_bar_at_mission_1').evaluate(node => node.setAttribute('data-water-has', '7000'));
    await expect(water).toBeVisible();
    await expect(water).toContainText('10,600 / 12,000');
});

test('unreadable amounts keep the game text without a fabricated shortfall', async ({ page }) => {
    await openMission(page);
    await page.selectOption('#mw-layout', 'sim');
    const water = page.locator(situation + ' [data-field=water]');
    await page.locator(waterHolder + ' .mission_water_bar_at_mission_1').evaluate(node => {
        node.removeAttribute('data-water-has');
        node.textContent = 'Wasser vor Ort unbekannt';
    });
    await expect(water).toContainText('Wasser vor Ort unbekannt');
    await expect(water.locator('.mw-sit-short')).toHaveCount(0);
    await expect(water).not.toContainText('NaN');
});

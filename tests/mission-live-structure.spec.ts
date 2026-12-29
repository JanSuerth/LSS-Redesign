import { expect, test, type Locator, type Page } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

const origin = 'https://game.test';
const dispatchPanel = '.mw-panel[data-panel=dispatch]';
const aaoPanel = '.mw-panel[data-panel=aao]';
const liveBar = 'liveBar&firstResponder=own&vehicleTable';
let script: string;

test.beforeAll(async () => { script = await buildV2(); });
test.beforeEach(async ({ context }) => {
    await context.route('**/*', route => fulfillFixture(route, new URL(route.request().url()).pathname, {
        '/missions/1': 'mission.html',
    }));
    await context.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, script);
});

async function openSim(page: Page, theme: string, scenario: string) {
    await page.goto(`${origin}/missions/1?kind=own&lang=de&theme=${theme}&${scenario}`);
    await page.locator('#mw-layout').selectOption('sim');
    await expect(page.locator('body')).toHaveClass(theme === 'dark' ? /\bdark\b/ : /\bbright\b/);
}

async function expectFullyVisible(control: Locator, panel: string) {
    await expect(control).toBeVisible();
    await expect(control).toBeInViewport({ ratio: 1 });
    expect(await control.evaluate((node, selector) => {
        const bounds = node.getBoundingClientRect();
        const container = node.closest(selector)!.getBoundingClientRect();
        return bounds.width > 0 && bounds.height > 0
            && bounds.left >= container.left && bounds.right <= container.right
            && bounds.top >= container.top && bounds.bottom <= container.bottom;
    }, panel), 'control is fully inside its panel').toBe(true);
}

for (const viewport of [{ width: 1280, height: 800 }, { width: 900, height: 700 }]) {
    for (const theme of ['light', 'dark']) {
        test.describe(`${viewport.width}x${viewport.height}, ${theme}`, () => {
            test.use({ viewport, reducedMotion: 'no-preference' });
            test.beforeEach(async ({ page }) => {
                await page.addInitScript(() => localStorage.setItem('lssr2:game.test:feature.firstResponder', 'true'));
            });

            test('wrapped alarm controls fit in the strip and only the primary glows', async ({ page }) => {
                await openSim(page, theme, liveBar);
                const bar = page.locator(`${dispatchPanel} #container_navbar_alarm`);
                await expectFullyVisible(bar.locator('#mission_alarm_btn'), dispatchPanel);
                await expectFullyVisible(bar.locator('a.alert_next'), dispatchPanel);
                const formControls = page.locator('#mission-form #dispatch_buttons');
                await expect(formControls).toHaveCount(1);
                await expect(formControls).toBeHidden();
                await expect(page.locator('#mission-form .vehicle_checkbox:checked')).toHaveCount(1);

                const alarmControls = page.locator(
                    ':is(#mission_alarm_btn, #alert_btn, .alert_next, .alert_next_alliance, .lssr-first-responder > button):visible',
                );
                await expect.poll(() => alarmControls.evaluateAll(nodes => nodes.filter(node =>
                    [null, '::before', '::after'].some(pseudo =>
                        getComputedStyle(node, pseudo).animationName.includes('mw-alarm-orbit')),
                ).map(node => node.id))).toEqual(['mission_alarm_btn']);
            });

            test('one click on the native alarm records one native action', async ({ page }) => {
                await openSim(page, theme, liveBar);
                const alarm = page.locator(`${dispatchPanel} #container_navbar_alarm #mission_alarm_btn`);
                await expect(page.locator('#mission-form .vehicle_checkbox:checked')).toHaveCount(1);
                expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
                await alarm.click();
                expect(await page.evaluate(() => window.__nativeActions)).toBe(1);
                expect(await page.evaluate(() => window.__firstResponderActions)).toEqual([]);
            });

            test('AAO category tabs share a row with the fully visible first rule', async ({ page }) => {
                await openSim(page, theme, 'aaoCategories');
                const group = page.locator(`${aaoPanel} #mission-aao-group`);
                // This fixture also includes the generic mission's placeholder tabs.
                const tabs = group.locator(':scope > div > #aao-tabs');
                const firstRule = group.locator('.tab-pane.active > .row > * > .aao_btn').first();
                await expect(tabs).toBeVisible();
                await expectFullyVisible(firstRule, aaoPanel);
                const tabBounds = (await tabs.boundingBox())!;
                const ruleBounds = (await firstRule.boundingBox())!;
                expect(ruleBounds.x, 'first rule starts beside the tabs').toBeGreaterThanOrEqual(tabBounds.x + tabBounds.width);
                expect(ruleBounds.y, 'first rule starts before the tabs end').toBeLessThan(tabBounds.y + tabBounds.height);
                expect(ruleBounds.y + ruleBounds.height, 'first rule ends below the tabs top').toBeGreaterThan(tabBounds.y);
            });

            test('native layout restores the original form controls between SimModus visits', async ({ page }) => {
                await openSim(page, theme, liveBar);
                const layout = page.locator('#mw-layout');
                const formControls = page.locator('#mission-form > .pull-right > #dispatch_buttons');
                const original = await formControls.elementHandle();
                const submit = formControls.locator('input#alert_btn[type=submit]');
                const next = formControls.locator('a#alert_next_btn.alert_next');
                const originalSubmit = await submit.elementHandle();
                const originalNext = await next.elementHandle();
                await expect(formControls).toBeHidden();
                await layout.selectOption('native');
                await expect(formControls).toBeVisible();
                await expect(submit).toBeVisible();
                await expect(next).toBeVisible();
                expect(await submit.evaluate((node, native) => node === native, originalSubmit)).toBe(true);
                expect(await next.evaluate((node, native) => node === native, originalNext)).toBe(true);
                await layout.selectOption('sim');
                expect(await formControls.evaluate((node, native) => node === native, original)).toBe(true);
                await expect(formControls).toBeHidden();
            });
        });
    }
}

test('icon-only dispatch links have a name until the game supplies its own', async ({ page }) => {
    await openSim(page, 'dark', liveBar);
    await page.selectOption('#mw-layout', 'native');
    const form = page.locator('#alert_next_btn');
    const bar = page.locator('#container_navbar_alarm a.alert_next');
    await expect(form).toHaveAccessibleName('Alarmieren und weiter');
    await expect(bar).toHaveAccessibleName('Alarmieren und weiter');
    await form.evaluate(node => { node.textContent = 'Weiter alarmieren'; });
    await expect(form).toHaveAccessibleName('Weiter alarmieren');
    await bar.evaluate(node => {
        const fresh = node.cloneNode(true) as HTMLElement;
        fresh.removeAttribute('aria-label');
        node.replaceWith(fresh);
    });
    await expect(bar).toHaveAccessibleName('Alarmieren und weiter');
    await page.addScriptTag({ content: 'function checkCombinations() {}' });
    await page.selectOption('#mw-layout', 'sim');
    await expect(bar).toHaveAttribute('title', 'Alarmieren und weiter (S)');
    await expect(bar).toHaveAccessibleName(/^Alarmieren und weiter/u);
    await page.selectOption('#mw-layout', 'native');
    await bar.evaluate(node => { node.textContent = 'Weiter alarmieren'; });
    await expect(bar).toHaveAccessibleName('Weiter alarmieren');
    await bar.evaluate(node => node.setAttribute('aria-label', 'Eigene Beschriftung'));
    await page.selectOption('#mw-layout', 'sim');
    await page.selectOption('#mw-layout', 'native');
    await expect(bar).toHaveAccessibleName('Eigene Beschriftung');
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('SimModus keeps a native alarm route whenever the bar lacks one', async ({ page }) => {
    // The standalone alliance share link stays reachable.
    await openSim(page, 'light', 'firstResponder=linkOnly&vehicleTable');
    await expect(page.locator('#mission_alliance_share_btn')).toBeVisible();

    // A hidden primary alarm leaves the bar's fallback alarm visible.
    await openSim(page, 'light', 'firstResponder=own&vehicleTable');
    await page.locator('#container_navbar_alarm #alert_btn').evaluate(node => node.classList.add('hidden'));
    await expect(page.locator('#mission_alarm_btn')).toBeVisible();

    // In a narrow window the bar's desktop alarm-and-next hides, so the form keeps its own controls.
    await openSim(page, 'light', liveBar);
    await expect(page.locator('#dispatch_buttons')).toBeHidden();
    await page.setViewportSize({ width: 740, height: 700 });
    await expect(page.locator('#dispatch_buttons')).toBeVisible();
});

test('SimModus keeps a station note on the station line', async ({ page }) => {
    await openSim(page, 'light', liveBar);
    const cell = page.locator('#mission-form tr.mw-columns > td[data-mw-column=station]').first();
    const plain = await cell.evaluate(node => node.getBoundingClientRect().height);
    await cell.evaluate(node => node.append(' (Am Bereitstellungsraum, mit einer langen Bezeichnung)'));
    await expect(cell).toHaveCSS('white-space', 'nowrap');
    expect(await cell.evaluate(node => node.getBoundingClientRect().height)).toBe(plain);
});

test('SimModus left sections never overlap when a long requirement list grows', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await openSim(page, 'dark', 'vehicleNeeds&vehicleTable');
    const left = page.locator('.mw-sim-left');
    await expect(left).toBeVisible();
    // Stand in for a large mission: twenty more rows inside the missing panel.
    await page.locator('.mw-sim-left .mw-panel[data-panel=missing] > .mw-live').evaluate(body => {
        for (let index = 0; index < 20; index++) body.append(Object.assign(document.createElement('div'), { textContent: `Row ${index}` }));
    });
    await expect.poll(() => left.evaluate(column => {
        const boxes = [...column.children].map(child => child.getBoundingClientRect());
        return boxes.every((box, index) => index === 0 || box.top >= boxes[index - 1]!.bottom - 1)
            && [...column.children].every(child => child.scrollHeight <= child.getBoundingClientRect().height + 1);
    })).toBe(true);
    expect(await left.evaluate(column => column.scrollHeight > column.clientHeight)).toBe(true);
});

test('SimModus header navigation keeps its carets when the game swaps in fresh links', async ({ page }) => {
    await openSim(page, 'light', liveBar);
    const navigation = page.locator('.mission_header_info .mw-navigation');
    await expect(navigation.locator('[data-mw-nav=next]')).toBeVisible();
    // The game replaces its navigation links with new ones that carry only their ids.
    await navigation.evaluate(host => host.insertAdjacentHTML('beforeend',
        '<a id="mission_next_mission_btn" class="btn btn-sm btn-success" href="/missions/2"><span class="glyphicon glyphicon-arrow-right"></span> 4</a>'));
    const fresh = navigation.locator('a#mission_next_mission_btn');
    expect(await fresh.evaluate(node => getComputedStyle(node, '::after').maskImage)).toContain('data:image/svg');
    await expect(fresh.locator('.glyphicon')).toBeHidden();
    await expect.poll(() => fresh.evaluate(node => getComputedStyle(node, '::before').content)).toBe('"Nächster"');
});

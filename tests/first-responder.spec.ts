import { expect, test, type FrameLocator, type Page } from '@playwright/test';
import { openView, prepare } from './harness.ts';

const origin = 'https://game.test';
const key = (name: string) => `${origin}:firstResponder${name}`;
const mission = (scenario = 'own', options = '') => `/missions/1?kind=own&vehicleTable&firstResponder=${scenario}${options}`;
const fr = '.lssw-first-responder';
const alarm = (view: Page | FrameLocator) => view.locator(fr).getByRole('button', { name: 'FR dispatch', exact: true });
const share = (view: Page | FrameLocator) => view.locator(fr).getByRole('button', { name: 'FR dispatch + share', exact: true });
const trace = (view: Page | FrameLocator) => view.locator('body').evaluate(() => window.__firstResponderActions);
// As in the game, vehicle_type_caption is the player's own vehicle class and null for most vehicles (#120).
const fleet = [
    { vehicle_type: 1, vehicle_type_caption: null },
    { vehicle_type: 0, vehicle_type_caption: 'Own class' },
    { vehicle_type: 1, vehicle_type_caption: null },
];

async function openSettings(page: Page) {
    const close = page.locator('.lssw-changelog-header button');
    if (await close.isVisible()) await close.click();
    await openView(page, 'settings');
    return page.getByRole('group', { name: 'First Responder' });
}

test('FR selects the first eligible vehicle, even in a hidden row, and invokes the first visible next control', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[key('VehicleTypes')] = [0, 1];
    await page.goto(origin + mission());
    await expect(alarm(page)).toBeVisible();
    await expect(alarm(page)).toHaveAttribute('type', 'button');
    // A second visible native control must never receive the same action.
    await page.locator('[data-fr-action="second-next"]').evaluate(control => { control.style.display = ''; });
    await expect.poll(() => trace(page)).toEqual([]);
    await alarm(page).click();
    expect(await trace(page)).toEqual(['select:3', 'alarmNext']);
    await expect(page.locator('#vehicle_checkbox_4')).toBeChecked();
    await expect(page.locator('#vehicle_checkbox_3')).toBeChecked();
    await expect(page.locator('#vehicle_amount')).toHaveText('2');
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

test('FR ignores further presses until the game loads the next page', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[key('VehicleTypes')] = [0, 1];
    harness.saved[key('Hotkey')] = 'j';
    await page.goto(origin + mission());
    await expect(alarm(page)).toBeVisible();
    await alarm(page).click();
    await alarm(page).click();
    await share(page).click();
    await page.keyboard.press('j');
    await page.keyboard.press('j');
    expect(await trace(page)).toEqual(['select:3', 'alarmNext']);
    await expect(page.locator('#vehicle_checkbox_6')).not.toBeChecked();
    await page.goto(origin + mission());
    await expect(alarm(page)).toBeVisible();
    await page.keyboard.press('j');
    expect(await trace(page)).toEqual(['select:3', 'alarmNext']);
    expect(harness.unexpected).toEqual([]);
});

test('FR uses the configured dispatch mode and ignores current vehicle filtering', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[key('VehicleTypes')] = [0, 1];
    harness.saved[key('Mode')] = 'alarm';
    await page.goto(origin + mission());
    await expect(alarm(page)).toBeVisible();
    // As in FirstResponderReloaded, a category tab or search that hides a row does not exclude its vehicle.
    await page.locator('#vehicle_checkbox_3').evaluate(box => { box.closest('tr')!.style.visibility = 'hidden'; });
    await page.setViewportSize({ width: 390, height: 900 });
    expect(await trace(page)).toEqual([]);
    await alarm(page).press('Enter');
    expect(await trace(page)).toEqual(['select:3', 'alarm']);
});

test('FR share invokes the native combined control without activating the share link', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[key('VehicleTypes')] = [0];
    harness.saved[key('Mode')] = 'alarm';
    await page.goto(origin + mission());
    await share(page).click();
    expect(await trace(page)).toEqual(['select:3', 'alliance']);
    expect(harness.unexpected).toEqual([]);
});

test('FR share is disabled with an explanation when sharing is unavailable', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[key('VehicleTypes')] = [0];
    await page.goto(origin + mission('unavailable'));
    await expect(share(page)).toBeDisabled();
    await expect(share(page)).toHaveAccessibleDescription('This mission cannot be shared with the alliance.');
    await expect(page.getByText('This mission cannot be shared with the alliance.')).toBeVisible();
    expect(await trace(page)).toEqual([]);
});

test('FR share marks a shared mission and uses the configured regular dispatch', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[key('VehicleTypes')] = [0];
    harness.saved[key('Mode')] = 'alarm';
    await page.goto(origin + mission('shared'));
    await expect(share(page)).toHaveAccessibleDescription('Already shared with the alliance');
    await expect(share(page).getByText('✓')).toBeVisible();
    await expect(share(page)).toHaveAttribute('data-shared', '');
    await share(page).click();
    expect(await trace(page)).toEqual(['select:3', 'alarm']);
    expect(harness.unexpected).toEqual([]);
});

for (const scenario of ['involved', 'own']) {
    test(`FR advances with either button when ${scenario === 'involved' ? 'already involved' : 'no vehicle matches'}`, async ({ context, page }) => {
        const harness = await prepare(context);
        harness.saved[key('VehicleTypes')] = scenario === 'involved' ? [0] : [99];
        await page.goto(origin + mission(scenario));
        await alarm(page).click();
        expect(await trace(page)).toEqual(['next']);
        await page.goto(origin + mission(scenario));
        await share(page).click();
        expect(await trace(page)).toEqual(['next']);
        await page.goto(origin + mission(scenario, '&noNext'));
        await alarm(page).click();
        expect(await trace(page)).toEqual([]);
    });
}

test('FR hotkey ignores inputs, modifiers, prevented and repeated events and stops in Original view', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[key('VehicleTypes')] = [0];
    await page.goto(origin + mission());
    await expect(alarm(page)).toBeVisible();
    await page.keyboard.press('j');
    expect(await trace(page)).toEqual([]);

    await page.evaluate(hotkey => {
        GM_setValue(hotkey, 'j');
        document.querySelector<HTMLElement>('.lssw-first-responder button')!.click();
        window.addEventListener('keydown', event => {
            if (document.body.dataset.preventKey) event.preventDefault();
        }, true);
        document.getElementById('mission-form')!.insertAdjacentHTML('beforeend', `
            <textarea aria-label="Synthetic textarea"></textarea>
            <select aria-label="Synthetic select"><option>One</option></select>
            <div contenteditable tabindex="0"><span tabindex="0">Synthetic editor</span></div>`);
    }, key('Hotkey'));
    for (const target of ['input.mission_vehicle_search_input', 'textarea', 'select[aria-label="Synthetic select"]', '[contenteditable] span']) {
        await page.locator(target).press('j');
    }
    await alarm(page).focus();
    for (const modifier of ['Alt', 'Control', 'Meta', 'Shift']) await page.keyboard.press(`${modifier}+j`);
    await page.evaluate(() => { document.body.dataset.preventKey = '1'; });
    await page.keyboard.press('j');
    await page.evaluate(() => { delete document.body.dataset.preventKey; });
    expect(await trace(page)).toEqual([]);

    await page.keyboard.down('j');
    await page.keyboard.down('j');
    await page.keyboard.up('j');
    expect(await trace(page)).toEqual(['select:3', 'alarmNext']);
    await page.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
    await expect(page.locator(fr)).toHaveCount(0);
    await expect(page.locator('#alert_btn')).toBeVisible();
    await page.keyboard.press('j');
    expect(await trace(page)).toEqual(['select:3', 'alarmNext']);
    await page.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'layout'));
    await expect(page.locator(fr).getByRole('button')).toHaveCount(2);
    expect(await trace(page)).toEqual(['select:3', 'alarmNext']);
});

for (const [language, normal, shared, mode, choice] of [
    ['de', 'FR alarmieren', 'FR alarmieren + teilen', 'Alarmierungsmodus', 'Fahrzeugtypen auswählen'],
    ['en', 'FR dispatch', 'FR dispatch + share', 'Dispatch mode', 'Choose vehicle types'],
    ['nl', 'FR alarmeren', 'FR alarmeren + delen', 'Alarmeringsmodus', 'Voertuigtypen kiezen'],
]) {
    test(`FR labels in ${language} and mission labels follow the game edition`, async ({ context, page }) => {
        const harness = await prepare(context);
        await page.goto(`${origin}/?lang=${language}`);
        const settings = await openSettings(page);
        await expect(settings.getByRole('combobox', { name: mode })).toHaveValue('alarmNext');
        await expect(settings.locator('summary')).toHaveText(choice);
        await page.evaluate(() => GM_setValue(`${location.origin}:oberflaechenSprache`, 'en'));
        await page.goto(origin + mission('own', `&lang=${language}`));
        await expect(page.locator(fr).getByRole('button', { name: normal, exact: true })).toBeVisible();
        await expect(page.locator(fr).getByRole('button', { name: shared, exact: true })).toBeVisible();
        expect(harness.errors).toEqual([]);
    });
}

test('FR settings load the owned types once on opening and persist per origin through the signed bridge', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    const requests: [string, string][] = [];
    let release!: () => void;
    const pending = new Promise<void>(resolve => { release = resolve; });
    await context.route('**/api/vehicles', async route => {
        requests.push([new URL(route.request().url()).origin, route.request().method()]);
        await pending;
        await route.fulfill({ json: fleet });
    });
    await page.goto(origin);
    await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
    const settings = await openSettings(page);
    const mode = settings.getByRole('combobox', { name: 'Dispatch mode' });
    const hotkey = settings.getByRole('combobox', { name: 'Shortcut for FR dispatch' });
    const choose = settings.locator('summary');
    await expect(mode).toHaveValue('alarmNext');
    await expect(hotkey).toHaveValue('');
    expect(requests).toEqual([]);

    await choose.press('Enter');
    await expect(settings.getByRole('status')).toHaveText('Loading vehicle types …');
    await choose.press('Space');
    await choose.press('Enter');
    release();
    await expect(settings.getByRole('checkbox')).toHaveCount(2);
    await expect(settings.getByRole('checkbox').first()).toHaveAccessibleName('Vehicle type 0');
    await choose.press('Tab');
    await expect(settings.getByRole('checkbox', { name: 'Vehicle type 0' })).toBeFocused();
    await page.keyboard.press('Space');
    await page.keyboard.press('Shift+Tab');
    await expect(choose).toBeFocused();
    await mode.selectOption('alarm');
    await hotkey.selectOption('j');
    await choose.click();
    await choose.click();
    await expect(settings.getByRole('checkbox', { name: 'Vehicle type 0' })).toBeChecked();
    expect(requests).toEqual([[origin, 'GET']]);
    await expect.poll(() => [harness.saved[key('VehicleTypes')], harness.saved[key('Mode')], harness.saved[key('Hotkey')]])
        .toEqual([[0], 'alarm', 'j']);

    const otherOrigin = 'https://other-game.test';
    const other = await context.newPage();
    await other.goto(otherOrigin);
    const otherSettings = await openSettings(other);
    await expect(otherSettings.getByRole('combobox', { name: 'Dispatch mode' })).toHaveValue('alarmNext');
    await expect(otherSettings.getByRole('combobox', { name: 'Shortcut for FR dispatch' })).toHaveValue('');
    await otherSettings.locator('summary').click();
    await expect(otherSettings.getByRole('checkbox', { name: 'Vehicle type 0' })).not.toBeChecked();
    expect(requests).toEqual([[origin, 'GET'], [otherOrigin, 'GET']]);

    await page.goto(origin + mission());
    await expect(alarm(page)).toBeVisible();
    await page.keyboard.press('j');
    expect(await trace(page)).toEqual(['select:3', 'alarm']);
    await other.goto(otherOrigin + mission());
    await expect(alarm(other)).toBeVisible();
    await other.keyboard.press('j');
    expect(await trace(other)).toEqual([]);
    await alarm(other).click();
    expect(await trace(other)).toEqual(['next']);
    expect(harness.unexpected).toEqual([]);
    expect(harness.errors).toEqual([]);
});

test('FR vehicle types explain a failed load and support a retry and cached empty result', async ({ context, page }) => {
    await prepare(context);
    let requests = 0;
    await context.route('**/api/vehicles', route => ++requests === 1
        ? route.fulfill({ status: 503 })
        : route.fulfill({ json: [] }));
    await page.goto(origin);
    const settings = await openSettings(page);
    const choose = settings.locator('summary');
    await choose.click();
    await expect(settings.getByRole('status')).toHaveText('Could not load vehicle types.');
    await settings.getByRole('button', { name: 'Try again' }).press('Enter');
    await expect(choose).toBeFocused();
    await expect(settings.getByRole('status')).toHaveText('You don’t own any vehicles yet.');
    await choose.click();
    await choose.click();
    await expect(settings.getByRole('status')).toHaveText('You don’t own any vehicles yet.');
    expect(requests).toBe(2);
});

test('FR bridge checks values and origin and accepts a fleet beyond the ordinary request limit', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    await page.goto(origin);
    await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
    const many = Array.from({ length: 200 }, (_, index) => index);
    const result = await page.evaluate(({ types, mode, hotkey, many }) => {
        const target = document.getElementById('lss-redesign-pages-runtime')!;
        const call = (...args: unknown[]) => {
            delete target.dataset.lsswReply;
            target.dispatchEvent(new CustomEvent('lssw-pages-request', { detail: JSON.stringify(args) }));
            return JSON.parse(target.dataset.lsswReply ?? 'null');
        };
        call('set', types, many);
        call('set', types, [1, 1]);
        call('set', types, [-1]);
        call('set', types, ['1']);
        call('set', types, 1);
        call('set', types, Array.from({ length: 1025 }, (_, id) => id));
        call('set', mode, 'alarm');
        call('set', mode, 'next');
        call('set', hotkey, 'j');
        call('set', hotkey, 'Shift+j');
        call('set', 'https://other-game.test:firstResponderMode', 'alarm');
        call('set', 'firstResponderMode', 'alarm');
        return [call('get', types), call('get', mode), call('get', hotkey)];
    }, { types: key('VehicleTypes'), mode: key('Mode'), hotkey: key('Hotkey'), many });
    expect(result).toEqual([many, 'alarm', 'j']);
    expect(harness.saved['https://other-game.test:firstResponderMode']).toBeUndefined();
    expect(harness.saved.firstResponderMode).toBeUndefined();
});

test('FR remains hidden when the signed layout runs with an older installer', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true, beforeFirstResponder: true });
    await page.goto(origin);
    await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
    await openSettings(page);
    await expect(page.getByRole('group', { name: 'First Responder' })).toHaveCount(0);
    await page.goto(origin + mission());
    await expect(page.locator('body')).toHaveClass(/lssw-mission/u);
    await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
    await expect(page.locator(fr)).toHaveCount(0);
    expect(await trace(page)).toEqual([]);
    expect(harness.errors).toEqual([]);
});

test('FR keeps both actions and keyboard focus in view as a mission frame resizes and switches theme', async ({ context, page }) => {
    const harness = await prepare(context);
    const path = mission('own', '&theme=auto&gameFrame&sticky=fixed').replace('/missions/1', '/frame');
    const frame = page.frameLocator('iframe');
    const bar = frame.locator('#container_navbar_alarm');
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto(origin + path);
    await expect(alarm(frame)).toBeVisible();
    await expect(frame.locator('body')).toHaveClass(/\bdark\b/u);
    await frame.locator('#mission_next_mission_btn').focus();
    await page.keyboard.press('Tab');
    await expect(alarm(frame)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(share(frame)).toBeFocused();
    await expect(share(frame)).toHaveCSS('outline-style', 'solid');
    await page.keyboard.press('Shift+Tab');
    await expect(alarm(frame)).toBeFocused();

    for (const width of [390, 320, 1199, 1200, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        await expect(alarm(frame)).toBeFocused();
        const iframe = (await page.locator('iframe').boundingBox())!;
        expect(iframe.x + iframe.width).toBeLessThanOrEqual(width);
        for (const action of [alarm(frame), share(frame)]) {
            const box = (await action.boundingBox())!;
            expect(box.width).toBeGreaterThanOrEqual(24);
            expect(box.height).toBeGreaterThanOrEqual(24);
            const fullyVisible = await action.evaluate(node => {
                const { left, right, top, bottom } = node.getBoundingClientRect();
                return left >= 0 && right <= innerWidth && top >= 0 && bottom <= innerHeight;
            });
            expect(fullyVisible).toBe(true);
        }
        expect(await bar.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
        await expect(frame.locator('#alert_btn')).toBeVisible();
    }
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(frame.locator('body')).toHaveClass(/\bbright\b/u);
    await expect(alarm(frame)).toBeFocused();
    expect(await frame.locator('body').evaluate(() => window.__stickyResizes)).toBeGreaterThan(0);
    expect(await trace(frame)).toEqual([]);
    expect(harness.errors).toEqual([]);
});

test('FR vehicle types take their names from the LSSM catalog of the edition', async ({ context, page }) => {
    const gameOrigin = 'https://www.meldkamerspel.com';
    const harness = await prepare(context, { gameOrigin });
    const catalogRequests: [string, string | null, string | null][] = [];
    await context.route('**/api/vehicles', route => route.fulfill({ json: [
        ...fleet, { vehicle_type: 7, vehicle_type_caption: null },
    ] }));
    await context.route('https://api.lss-manager.de/**', async route => {
        const request = route.request();
        catalogRequests.push([request.url(), await request.headerValue('cookie'), await request.headerValue('referer')]);
        return catalogRequests.length === 1
            ? route.fulfill({ status: 503, headers: { 'access-control-allow-origin': '*' } })
            : route.fulfill({ json: { 0: { caption: 'TS 8/9' }, 1: { caption: 'Ambulance' } },
                headers: { 'access-control-allow-origin': '*' } });
    });
    await page.goto(`${gameOrigin}/?lang=en`);
    const settings = await openSettings(page);
    const choose = settings.locator('summary');
    await choose.click();
    // Without the catalog every owned type stays selectable under a numbered name.
    await expect(settings.getByRole('checkbox')).toHaveCount(3);
    await expect(settings.getByRole('checkbox', { name: 'Vehicle type 1' })).toBeVisible();
    await expect(settings.getByRole('status')).toHaveText('Vehicle type names are not available right now.');

    await page.reload();
    const again = await openSettings(page);
    await again.locator('summary').click();
    await expect(again.getByRole('checkbox')).toHaveCount(3);
    const names = await again.getByRole('checkbox').evaluateAll(boxes => boxes.map(box => box.parentElement!.textContent));
    expect(names).toEqual(['Ambulance', 'TS 8/9', 'Vehicle type 7']);
    await expect(again.getByRole('status')).toHaveText('Vehicle type names are not available right now.');
    await again.getByRole('checkbox', { name: 'TS 8/9' }).check();
    await expect.poll(() => harness.saved[`${gameOrigin}:firstResponderVehicleTypes`]).toEqual([0]);
    expect(catalogRequests).toEqual(Array(2).fill(['https://api.lss-manager.de/nl_NL/vehicles', null, null]));
    expect(harness.unexpected).toEqual([]);
    expect(harness.errors).toEqual([]);
});

test('FR settings stay reachable at the overview breakpoint and 200 percent text size', async ({ context, page }) => {
    const gameOrigin = 'https://www.leitstellenspiel.de';
    const harness = await prepare(context, { gameOrigin });
    await context.route('**/api/vehicles', route => route.fulfill({ json: [{ vehicle_type: 0, vehicle_type_caption: null }] }));
    await context.route('https://api.lss-manager.de/**', route => route.fulfill({
        json: { 0: { caption: 'Überörtliches Einsatzfahrzeug für technische Hilfeleistung' } },
        headers: { 'access-control-allow-origin': '*' },
    }));
    await page.setViewportSize({ width: 991, height: 900 });
    await page.goto(`${gameOrigin}/?lang=de`);
    const settings = await openSettings(page);
    const summary = settings.locator('summary');
    await summary.press('Enter');
    const type = settings.getByRole('checkbox', { name: /Überörtliches Einsatzfahrzeug/u });
    await expect(type).toBeVisible();
    await type.focus();
    await page.setViewportSize({ width: 992, height: 900 });
    await expect(settings).toBeVisible();
    await expect(type).toBeVisible();
    await page.setViewportSize({ width: 320, height: 900 });
    await page.addStyleTag({ content: `
        .lssw-view :is(summary, select, .lssw-feature-toggle, .lssw-first-responder-select) {
            font-size: 200% !important;
            line-height: 1.5 !important;
            letter-spacing: 0.12em !important;
            word-spacing: 0.16em !important;
        }
    ` });
    await type.press('Space');
    await expect(type).toBeChecked();
    // The scope is the First Responder group; the existing toggles are outside this feature.
    expect(await settings.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
    expect(harness.errors).toEqual([]);
});

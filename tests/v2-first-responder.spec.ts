import type { Page } from '@playwright/test';
import { fulfillFixture } from './read-fixture.ts';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';

// First Responder as the first v2 feature module (#160, #85, #123), on the synthetic overview and mission window.
// The mission fixture records every native control the buttons reach in window.__firstResponderActions.
const origin = 'https://game.test';
let script: string;

test.beforeAll(async () => {
    script = await buildV2();
});

test.beforeEach(async ({ context, page }) => {
    await context.route(/^https:\/\/(?:game\.test|www\.meldkamerspel\.com)\//u, route => {
        const { pathname } = new URL(route.request().url());
        return fulfillFixture(route, pathname, { '/': 'overview.html', '/missions/1': 'mission.html' });
    });
    await context.addInitScript(source => {
        window.unsafeWindow = window;
        new Function(source)();
    }, script);
    await page.setViewportSize({ width: 1440, height: 860 });
});

const mission = (scenario = 'own', options = '') => `/missions/1?kind=own&vehicleTable&firstResponder=${scenario}${options}`;
const fr = '.lssr-first-responder';
const alarm = (page: Page) => page.locator(fr).getByRole('button', { name: 'FR dispatch', exact: true });
const share = (page: Page) => page.locator(fr).getByRole('button', { name: 'FR dispatch + share', exact: true });
const trace = (page: Page) => page.evaluate(() => window.__firstResponderActions);
// As in the game, vehicle_type_caption is the player's own vehicle class and null for most vehicles (#120).
const fleet = [
    { vehicle_type: 1, vehicle_type_caption: null },
    { vehicle_type: 0, vehicle_type_caption: 'Own class' },
    { vehicle_type: 1, vehicle_type_caption: null },
];

/** Stores v2 values for this edition (feature switch and First Responder settings) from the overview. */
async function setValues(page: Page, values: Record<string, unknown>, at = origin) {
    await page.goto(`${at}/?lang=en`);
    await page.evaluate(entries => {
        for (const [key, value] of Object.entries(entries)) {
            localStorage.setItem(`lssr2:${location.hostname}:${key}`, JSON.stringify(value));
        }
    }, values);
}

const on = (extra = {}) => ({ 'feature.firstResponder': true, ...extra });
const stored = (page: Page, key: string) => page.evaluate(name => JSON.parse(localStorage.getItem(`lssr2:${location.hostname}:${name}`) ?? 'null'), key);

async function openFeatures(page: Page) {
    await page.getByRole('button', { name: 'LSSR' }).click();
    const window = page.getByRole('dialog', { name: 'LSS-Redesign' });
    await window.getByRole('tab', { name: 'Features' }).click();
    return window.getByRole('tabpanel');
}

test('a feature is off by default: no buttons, no hotkey, and its switch is off', async ({ page }) => {
    await setValues(page, { 'firstResponder.types': [0, 1], 'firstResponder.hotkey': 'j' });
    await page.goto(origin + mission());
    await expect(page.locator('#alert_btn')).toBeVisible();
    await expect(page.locator(fr)).toHaveCount(0);
    await page.keyboard.press('j');
    expect(await trace(page)).toEqual([]);

    await page.goto(`${origin}/?lang=en`);
    const features = await openFeatures(page);
    const toggle = features.getByRole('switch', { name: 'First Responder' });
    await expect(toggle).not.toBeChecked();
    await expect(features.getByRole('combobox', { name: 'Dispatch mode' })).toBeHidden();
    await toggle.check();
    await expect(features.getByRole('status').last()).toHaveText(/turned on/u);
    await expect(features.getByRole('combobox', { name: 'Dispatch mode' })).toHaveValue('alarmNext');
    expect(await stored(page, 'feature.firstResponder')).toBe(true);
    // Mission windows open fresh, so the next one has the buttons without a reload of the overview.
    await page.goto(origin + mission());
    await expect(alarm(page)).toBeVisible();
    await expect(alarm(page)).toHaveClass(/\bbtn\b/u);
});

test('one press selects the first matching vehicle, even in a hidden row, and invokes one visible next control', async ({ page }) => {
    await setValues(page, on({ 'firstResponder.types': [0, 1] }));
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(origin + mission());
    await expect(alarm(page)).toBeVisible();
    await expect(alarm(page)).toHaveAttribute('type', 'button');
    // A second visible native control must never receive the same action.
    await page.locator('[data-fr-action="second-next"]').evaluate(control => { control.style.display = ''; });
    expect(await trace(page)).toEqual([]);
    await alarm(page).click();
    expect(await trace(page)).toEqual(['select:3', 'alarmNext']);
    await expect(page.locator('#vehicle_checkbox_3')).toBeChecked();
    expect(errors).toEqual([]);
});

test('further presses are ignored until the game loads the next page', async ({ page }) => {
    await setValues(page, on({ 'firstResponder.types': [0, 1], 'firstResponder.hotkey': 'j' }));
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
});

test('the dispatch mode "Dispatch" uses the plain control, and a vehicle hidden by a tab or search still counts', async ({ page }) => {
    await setValues(page, on({ 'firstResponder.types': [0, 1], 'firstResponder.mode': 'alarm' }));
    await page.goto(origin + mission());
    await expect(alarm(page)).toBeVisible();
    // As in FirstResponderReloaded, a category tab or search that hides a row does not exclude its vehicle.
    await page.locator('#vehicle_checkbox_3').evaluate(box => { box.closest('tr')!.style.visibility = 'hidden'; });
    await alarm(page).press('Enter');
    expect(await trace(page)).toEqual(['select:3', 'alarm']);
});

test('share invokes the native combined control without the share link', async ({ page }) => {
    await setValues(page, on({ 'firstResponder.types': [0], 'firstResponder.mode': 'alarm' }));
    await page.goto(origin + mission());
    await share(page).click();
    expect(await trace(page)).toEqual(['select:3', 'alliance']);
});

test('share is disabled with an explanation when the mission cannot be shared', async ({ page }) => {
    await setValues(page, on({ 'firstResponder.types': [0] }));
    await page.goto(origin + mission('unavailable'));
    await expect(share(page)).toBeDisabled();
    await expect(share(page)).toHaveAccessibleDescription('This mission cannot be shared with the alliance.');
    await expect(page.getByText('This mission cannot be shared with the alliance.')).toBeVisible();
    expect(await trace(page)).toEqual([]);
});

test('share needs the game\'s combined control: the share link alone disables it, and a hidden control uses no press', async ({ page }) => {
    await setValues(page, on({ 'firstResponder.types': [0] }));
    await page.goto(origin + mission('linkOnly'));
    await expect(share(page)).toBeDisabled();
    await page.goto(origin + mission());
    await page.evaluate(() => { for (const node of document.querySelectorAll('.alert_next_alliance')) (node as HTMLElement).style.display = 'none'; });
    await share(page).click();
    expect(await trace(page)).toEqual([]);
    // The press was not used up: the regular dispatch still works on this page.
    await alarm(page).click();
    expect(await trace(page)).toEqual(['select:3', 'alarmNext']);
});

test('share marks a shared mission and then uses the regular dispatch of the chosen mode', async ({ page }) => {
    await setValues(page, on({ 'firstResponder.types': [0], 'firstResponder.mode': 'alarm' }));
    await page.goto(origin + mission('shared'));
    await expect(share(page)).toHaveAccessibleDescription('Already shared with the alliance');
    await expect(share(page).getByText('✓')).toBeVisible();
    await expect(share(page)).toHaveAttribute('data-shared', '');
    await share(page).click();
    expect(await trace(page)).toEqual(['select:3', 'alarm']);
});

for (const scenario of ['involved', 'own']) {
    test(`either button only goes to the next mission when ${scenario === 'involved' ? 'already involved' : 'no vehicle matches'}`, async ({ page }) => {
        await setValues(page, on({ 'firstResponder.types': scenario === 'involved' ? [0] : [99] }));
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

test('the hotkey ignores inputs, modifiers, prevented, repeated and synthetic events', async ({ page }) => {
    await setValues(page, on({ 'firstResponder.types': [0] }));
    await page.goto(origin + mission());
    await expect(alarm(page)).toBeVisible();
    // No hotkey chosen: nothing.
    await page.keyboard.press('j');
    expect(await trace(page)).toEqual([]);

    await page.evaluate(() => {
        localStorage.setItem(`lssr2:${location.hostname}:firstResponder.hotkey`, '"j"');
        // A script's click is not a press of the player.
        (document.querySelector('.lssr-first-responder button') as HTMLElement).click();
        window.addEventListener('keydown', event => {
            if (document.body.dataset.preventKey) event.preventDefault();
        }, true);
        document.getElementById('mission-form')!.insertAdjacentHTML('beforeend', `
            <textarea aria-label="Synthetic textarea"></textarea>
            <select aria-label="Synthetic select"><option>One</option></select>
            <div contenteditable tabindex="0"><span tabindex="0">Synthetic editor</span></div>`);
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'j', bubbles: true }));
    });
    for (const target of ['input.mission_vehicle_search_input', 'textarea', 'select[aria-label="Synthetic select"]', '[contenteditable] span']) {
        await page.locator(target).press('j');
    }
    await alarm(page).focus();
    for (const modifier of ['Alt', 'Control', 'Meta', 'Shift']) await page.keyboard.press(`${modifier}+j`);
    await page.evaluate(() => { document.body.dataset.preventKey = '1'; });
    await page.keyboard.press('j');
    await page.evaluate(() => { delete document.body.dataset.preventKey; });
    await page.locator('#alert_btn').evaluate(node => node.setAttribute('aria-keyshortcuts', 'J'));
    await page.keyboard.press('j');
    await page.locator('#alert_btn').evaluate(node => node.removeAttribute('aria-keyshortcuts'));
    // A key held down in a field repeats outside it: the repeats are not a new press.
    await page.locator('textarea').focus();
    await page.keyboard.down('j');
    await alarm(page).focus();
    await page.keyboard.down('j');
    await page.keyboard.up('j');
    expect(await trace(page)).toEqual([]);

    await page.keyboard.down('j');
    await page.keyboard.down('j');
    await page.keyboard.up('j');
    expect(await trace(page)).toEqual(['select:3', 'alarmNext']);
});

for (const [language, normal, shared, mode] of [
    ['de', 'FR alarmieren', 'FR alarmieren + teilen', 'Alarmierungsmodus'],
    ['nl', 'FR alarmeren', 'FR alarmeren + delen', 'Alarmeringsmodus'],
]) {
    test(`First Responder texts in "${language}"`, async ({ page }) => {
        await setValues(page, on());
        await page.goto(`${origin}/?lang=${language}`);
        await page.getByRole('button', { name: 'LSSR' }).click();
        await page.locator('#lssr-wtab-features').click();
        await expect(page.locator('#lssr-wpanel-features').getByRole('combobox', { name: mode })).toHaveValue('alarmNext');
        await page.goto(origin + mission('own', `&lang=${language}`));
        await expect(page.locator(fr).getByRole('button', { name: normal, exact: true })).toBeVisible();
        await expect(page.locator(fr).getByRole('button', { name: shared, exact: true })).toBeVisible();
    });
}

test('the settings store mode and hotkey, load the owned types once, and the filter narrows the list', async ({ context, page }) => {
    const requests: string[] = [];
    let release!: () => void;
    const pending = new Promise<void>(resolve => { release = resolve; });
    await context.route('**/api/vehicles', async route => {
        requests.push(route.request().method());
        await pending;
        await route.fulfill({ json: [...fleet, { vehicle_type: 12, vehicle_type_caption: null }] });
    });
    await setValues(page, on());
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    const features = await openFeatures(page);
    const mode = features.getByRole('combobox', { name: 'Dispatch mode' });
    const hotkey = features.getByRole('combobox', { name: 'Shortcut for FR dispatch' });
    const choose = features.locator('summary');
    await expect(mode).toHaveValue('alarmNext');
    await expect(hotkey).toHaveValue('');
    await expect(choose).toHaveText('Choose vehicle types');
    expect(requests).toEqual([]);

    await choose.press('Enter');
    await expect(features.getByRole('status').first()).toHaveText('Loading vehicle types …');
    await choose.press('Enter');
    await choose.press('Enter');
    release();
    const boxes = features.locator('.lssr-first-responder-list').getByRole('checkbox');
    await expect(boxes).toHaveCount(3);
    await expect(boxes.first()).toHaveAccessibleName('Vehicle type 0');
    // Without names from a catalog the types stay selectable under numbers, and the status says why.
    await expect(features.getByText('Vehicle type names are not available right now.')).toBeVisible();
    await features.getByRole('checkbox', { name: 'Vehicle type 12' }).check();
    await expect(choose).toHaveText('Choose vehicle types · 1 selected');

    // The filter only narrows what is shown; a hidden choice stays chosen.
    const filter = features.getByRole('searchbox', { name: 'Filter vehicle types' });
    await filter.fill('type 1');
    await expect(boxes.filter({ visible: true })).toHaveCount(2);
    await expect(filter).toBeFocused();
    await expect(features.getByText('2 of 3 vehicle types shown.')).toBeVisible();
    await filter.fill('TYPE 0');
    await expect(boxes.filter({ visible: true })).toHaveCount(1);
    await filter.fill('ambulance');
    await expect(boxes.filter({ visible: true })).toHaveCount(0);
    await expect(features.getByText('No vehicle type matches “ambulance”.')).toBeVisible();
    await expect(filter).toHaveValue('ambulance');
    await filter.fill('');
    await expect(boxes.filter({ visible: true })).toHaveCount(3);
    await expect(choose).toHaveText('Choose vehicle types · 1 selected');

    await mode.selectOption('alarm');
    await hotkey.selectOption('j');
    expect(requests).toEqual(['GET']);
    expect(await stored(page, 'firstResponder.mode')).toBe('alarm');
    expect(await stored(page, 'firstResponder.hotkey')).toBe('j');
    expect(await stored(page, 'firstResponder.types')).toEqual([12]);

    const scan = await new AxeBuilder({ page }).include('#lssr-window').analyze();
    expect(scan.violations.map(violation => violation.id)).toEqual([]);
    expect(errors).toEqual([]);
});

test('the vehicle types explain a failed load and offer a retry, then an empty fleet', async ({ context, page }) => {
    let requests = 0;
    await context.route('**/api/vehicles', route => (++requests === 1
        ? route.fulfill({ status: 503 })
        : route.fulfill({ json: [] })));
    await setValues(page, on());
    const features = await openFeatures(page);
    const choose = features.locator('summary');
    await choose.click();
    await expect(features.getByText('Could not load vehicle types.')).toBeVisible();
    await features.getByRole('button', { name: 'Try again' }).press('Enter');
    await expect(choose).toBeFocused();
    await expect(features.getByText('You don’t own any vehicles yet.')).toBeVisible();
    await expect(features.getByRole('button', { name: 'Try again' })).toBeHidden();
    await expect(features.getByRole('searchbox', { name: 'Filter vehicle types' })).toBeHidden();
    await choose.click();
    await choose.click();
    expect(requests).toBe(2);
});

test('the vehicle types take their names from the LSS-Manager catalog of the edition', async ({ context, page }) => {
    const gameOrigin = 'https://www.meldkamerspel.com';
    const catalogRequests: [string, string | null][] = [];
    await context.route('**/api/vehicles', route => route.fulfill({ json: [...fleet, { vehicle_type: 7, vehicle_type_caption: null }] }));
    await context.route('https://api.lss-manager.de/**', async route => {
        const request = route.request();
        catalogRequests.push([request.url(), await request.headerValue('cookie')]);
        return route.fulfill({ json: { 0: { caption: 'TS 8/9' }, 1: { caption: 'Ambulance' } },
            headers: { 'access-control-allow-origin': '*' } });
    });
    await setValues(page, on(), gameOrigin);
    const features = await openFeatures(page);
    await features.locator('summary').click();
    const boxes = features.locator('.lssr-first-responder-list').getByRole('checkbox');
    await expect(boxes).toHaveCount(3);
    const names = await boxes.evaluateAll(list => list.map(box => box.parentElement!.textContent));
    expect(names).toEqual(['Ambulance', 'TS 8/9', 'Vehicle type 7']);
    await features.getByRole('searchbox', { name: 'Filter vehicle types' }).fill('amb');
    await expect(boxes.filter({ visible: true })).toHaveCount(1);
    expect(catalogRequests).toEqual([['https://api.lss-manager.de/nl_NL/vehicles', null]]);
});

test('plain dispatch uses the visible German alarm bar once when SimModus hides the form button', async ({ page }) => {
    await setValues(page, on({ 'firstResponder.types': [0], 'firstResponder.mode': 'alarm' }));
    await page.goto(origin + mission('own', '&liveBar&lang=de'));
    await page.selectOption('#mw-layout', 'sim');
    await expect(page.locator('#alert_btn')).toBeHidden();
    await expect(page.locator('#mission_alarm_btn')).toBeVisible();
    await page.locator('#mission_alarm_btn').evaluate(node => node.setAttribute('data-fr-action', 'alarm'));
    await page.locator(fr + ' button').first().click();
    expect(await trace(page)).toEqual(['select:3', 'alarm']);
});

test('a saved native dispatch shortcut cannot also trigger First Responder', async ({ page }) => {
    await setValues(page, on({ 'firstResponder.types': [0], 'firstResponder.hotkey': 's' }));
    await page.goto(origin + mission());
    await page.evaluate(() => document.addEventListener('keydown', event => {
        if (event.key === 's') document.querySelector<HTMLElement>('[data-fr-action="alarmNext"]')!.click();
    }));
    await page.keyboard.press('s');
    expect(await trace(page)).toEqual(['alarmNext']);
});

test('a disabled dispatch can be retried without selecting another vehicle', async ({ page }) => {
    await setValues(page, on({ 'firstResponder.types': [0] }));
    await page.goto(origin + mission());
    const next = page.locator('[data-fr-action=alarmNext]');
    await next.evaluate(node => node.setAttribute('disabled', ''));
    await alarm(page).click();
    expect(await trace(page)).toEqual(['select:3']);
    await next.evaluate(node => node.removeAttribute('disabled'));
    await alarm(page).click();
    await alarm(page).click();
    expect(await trace(page)).toEqual(['select:3', 'alarmNext']);
});

test('when all matches are selected FR does not skip the mission or dispatch a group', async ({ page }) => {
    await setValues(page, on({ 'firstResponder.types': [0] }));
    await page.goto(origin + mission());
    const boxes = page.locator('input.vehicle_checkbox[vehicle_type_id="0"]:enabled');
    await boxes.evaluateAll(nodes => nodes.forEach(node => { (node as HTMLInputElement).checked = true; }));
    await alarm(page).click();
    expect(await trace(page)).toEqual([]);
    const warning = page.getByRole('status').filter({ hasText: 'Several vehicles' });
    await expect(warning).toBeVisible();
    await page.setViewportSize({ width: 580, height: 700 });
    await page.selectOption('#mw-layout', 'sim');
    await alarm(page).click();
    await expect(alarm(page)).toBeInViewport();
    const panel = page.locator('.mw-panel[data-panel=dispatch]');
    const bounds = await panel.boundingBox();
    const text = await warning.boundingBox();
    expect(text!.x).toBeGreaterThanOrEqual(bounds!.x);
    expect(text!.x + text!.width).toBeLessThanOrEqual(bounds!.x + bounds!.width);
    expect(await trace(page)).toEqual([]);
    await boxes.evaluateAll(nodes => nodes.slice(1).forEach(node => node.setAttribute('disabled', '')));
    await alarm(page).click();
    expect(await trace(page)).toEqual(['alarmNext']);
});

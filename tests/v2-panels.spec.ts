import type { Page } from '@playwright/test';
import { fulfillFixture } from './read-fixture.ts';
import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';

// The reworked panels (#158) on the synthetic overview: stations, radio columns and the hints on stacked tabs.
let script: string;

test.beforeAll(async () => {
    script = await buildV2();
});

/** The map beside the other panels as tabs, missions in front. */
const stacked = { type: 'split', direction: 'row', shares: [2, 1], children: [
    { type: 'stack', panels: ['map'], active: 0 }, { type: 'stack', panels: ['missions', 'buildings', 'chat', 'radio'], active: 0 }] };

test.beforeEach(async ({ context, page }) => {
    await context.route('https://game.test/**', route => {
        const { pathname } = new URL(route.request().url());
        return fulfillFixture(route, pathname, { '/': 'overview.html' });
    });
    await context.addInitScript(tree => {
        if (localStorage.getItem('fixture-seeded')) return;
        localStorage.setItem('fixture-seeded', '1');
        localStorage.setItem('lssr2:game.test:desktop.layout', JSON.stringify({ version: 1, tree }));
    }, stacked);
    await context.addInitScript(source => {
        window.unsafeWindow = window;
        new Function(source)();
    }, script);
    await page.setViewportSize({ width: 1440, height: 860 });
});

const tab = (page: Page, name: string) => page.locator('#lssr-desktop').getByRole('tab', { name });

test('stations are one row with status digits, open to equal-width vehicles, and stay open after a reload', async ({ page }) => {
    await page.goto('https://game.test/?lang=en&stations');
    await tab(page, 'Buildings').click();
    const station = page.locator('#building_list_11');
    const toggle = station.getByRole('button', { name: 'Vehicles' });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    // Closed: the status digits only, on the station's row.
    await expect(station.locator('.building_list_fms')).toHaveCount(3);
    await expect(station.getByRole('link', { name: 'Engine 1' })).toBeHidden();
    const row = (await station.locator('.map_position_mover').boundingBox())!;
    const digit = (await station.locator('.building_list_fms').first().boundingBox())!;
    expect(Math.abs(row.y + row.height / 2 - (digit.y + digit.height / 2))).toBeLessThan(6);

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const vehicles = station.locator('.building_list_vehicle_element');
    await expect(station.getByRole('link', { name: 'Engine 1' })).toBeVisible();
    const widths = await vehicles.evaluateAll(nodes => nodes.map(node => Math.round(node.getBoundingClientRect().width)));
    expect(new Set(widths).size).toBe(1);
    // The other station stays closed.
    await expect(page.locator('#building_list_12').getByRole('button', { name: 'Vehicles' })).toHaveAttribute('aria-expanded', 'false');

    await page.reload();
    await tab(page, 'Buildings').click();
    await expect(page.locator('#building_list_11').getByRole('button', { name: 'Vehicles' })).toHaveAttribute('aria-expanded', 'true');
});

test('the radio lists requests to speak first, under section names, in shared columns', async ({ page }) => {
    await page.goto('https://game.test/?lang=en&radioMessages');
    await tab(page, 'Radio').click();
    const important = page.locator('#radio_messages_important');
    expect(await important.evaluate(node => getComputedStyle(node, '::before').content)).toContain('Requests to speak');
    expect(await page.locator('#radio_messages').evaluate(node => getComputedStyle(node, '::before').content)).toContain('Messages');
    // The answered alliance request stays hidden.
    await expect(important.locator('li.radio_message_alliance')).toBeHidden();
    // Vehicle names and mission buttons line up across both lists.
    const lefts = await page.locator('#radio_outer li.radio_message:visible > a:first-of-type')
        .evaluateAll(nodes => nodes.map(node => Math.round(node.getBoundingClientRect().left)));
    expect(lefts.length).toBeGreaterThan(2);
    expect(new Set(lefts).size).toBe(1);
    // The locate icon sits beside the status digit, never over it.
    const gaps = await page.locator('#radio_outer li.radio_message:visible:has(> img.vehicle_search)').evaluateAll(rows => rows.map(row =>
        row.querySelector('img.vehicle_search')!.getBoundingClientRect().left - row.querySelector('.building_list_fms')!.getBoundingClientRect().right));
    expect(gaps.length).toBeGreaterThan(0);
    for (const gap of gaps) expect(gap).toBeGreaterThanOrEqual(4);
    const top = (await important.boundingBox())!;
    const rest = (await page.locator('#radio_messages').boundingBox())!;
    expect(top.y).toBeLessThan(rest.y);
});

test('stacked tabs hint at a request to speak and at new chat messages, as chosen in the LSSR window', async ({ page }) => {
    await page.goto('https://game.test/?lang=en&radioMessages&chatMessages');
    const radioHint = tab(page, 'Radio').locator('.lssr-tab-hint');
    const chatHint = tab(page, 'Chat').locator('.lssr-tab-hint');
    // Radio: a dot while a request to speak is open and the radio is behind another tab.
    await expect(radioHint).toBeVisible();
    await expect(tab(page, 'Radio')).toHaveAttribute('aria-description', 'Open request to speak');
    await tab(page, 'Radio').click();
    await expect(radioHint).toBeHidden();
    await tab(page, 'Missions').click();

    // Chat, by default: only messages the game marks for the player count.
    await page.evaluate(() => window.addChat(''));
    await expect(chatHint).toBeHidden();
    await page.evaluate(() => window.addChat('chatToSelf'));
    await page.evaluate(() => window.addChat('chatWhisper'));
    await expect(chatHint).toHaveText('2');
    await expect(tab(page, 'Chat')).toHaveAttribute('aria-description', '2 new messages');
    await tab(page, 'Chat').click();
    await expect(chatHint).toBeHidden();
    await tab(page, 'Missions').click();

    // Every message counts once the player chooses so.
    await page.getByRole('button', { name: 'LSSR' }).click();
    await page.getByRole('tab', { name: 'Mission list & chat' }).click();
    const dialog = page.getByRole('dialog', { name: 'LSS-Redesign' });
    await dialog.getByRole('radio', { name: 'Count every new message' }).check();
    await page.evaluate(() => window.addChat(''));
    await expect(chatHint).toHaveText('1');
});

test('mission totals follow in-place patient changes and hidden entries', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    const entry = page.locator('.missionSideBarEntry').first();
    await entry.locator(':scope > .panel').evaluate(panel => panel.insertAdjacentHTML('beforeend',
        '<div id="mission_patients_test"><span id="mission_patient_summary_test">2</span></div>'));
    const totals = page.locator('.lssr-list-foot b');
    await expect(totals).toHaveText(['1', '2']);
    await page.locator('#mission_patient_summary_test').evaluate(el => { el.firstChild!.nodeValue = '7'; });
    await expect(totals).toHaveText(['1', '7']);
    await entry.evaluate(el => { el.setAttribute('hidden', ''); });
    await expect(totals).toHaveText(['0', '0']);
});

test('reading chat in a standalone tile clears the count when tabs return', async ({ page }) => {
    await page.goto('https://game.test/?lang=en&chatMessages');
    const hint = page.locator('#lssr-tab-chat .lssr-tab-hint');
    await page.evaluate(() => window.addChat('chatToSelf'));
    await expect(hint).toHaveText('1');
    for (const label of ['Game default', 'Large map + tabs']) {
        await page.locator('.lssr-edit').click();
        await page.getByRole('button', { name: 'More options' }).click();
        await page.getByRole('combobox', { name: 'Layouts' }).selectOption({ label });
        await page.getByRole('button', { name: 'Apply', exact: true }).click();
        await page.getByRole('button', { name: 'Done', exact: true }).click();
        if (label === 'Game default') await expect(page.locator('#chat_panel_body')).toBeVisible();
    }
    await tab(page, 'Missions').click();
    await expect(hint).toHaveText('');
});

test('mission radar steps through visible matches in native order without activating or moving controls', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    const body = page.locator('#missions-panel-body');
    await body.evaluate(list => {
        const template = list.firstElementChild!;
        list.replaceChildren(...Array.from({ length: 40 }, (_, i) => {
            const entry = template.cloneNode(false) as HTMLElement;
            entry.hidden = i === 1;
            const panel = entry.appendChild(document.createElement('div'));
            panel.className = 'panel mission_panel_' + (i % 2 ? 'red' : 'green');
            const native = panel.appendChild(document.createElement('button'));
            native.textContent = String(i);
            native.className = 'mission-alarm-button';
            native.onclick = () => { list.setAttribute('data-activated', ''); };
            if (i % 10 === 1) {
                const need = panel.appendChild(document.createElement('div'));
                need.id = 'mission_missing_' + i;
                need.textContent = 'Engine';
                need.hidden = i === 21;
            }
            return entry;
        }));
    });
    const toggle = page.getByRole('button', { name: 'Mission radar' });
    await toggle.click();
    const radar = page.getByRole('group', { name: 'Mission radar' });
    const needs = radar.getByRole('button', { name: /Missing units/u });
    await expect(needs).toContainText('2');
    await expect(radar.getByRole('button', { name: /Unattended/u })).toContainText('19');
    const target = body.locator('[data-lssr-target] button');
    await needs.press('Enter');
    await expect(target).toHaveText('11');
    await expect(target).toBeInViewport();
    await expect(needs).toBeFocused();
    await radar.getByRole('button', { name: 'Focus mission' }).press('Enter');
    await expect(target).toBeFocused();
    await expect(body).not.toHaveAttribute('data-activated');
    await radar.getByRole('button', { name: 'Previous match' }).click();
    await expect(target).toHaveText('31');
    await expect(target).toBeInViewport();
    await expect(radar.getByRole('status')).toContainText('2 of 2');
    await body.evaluate(list => list.prepend(list.children[31]));
    await expect(radar.getByRole('status')).toContainText('1 of 2');
    await radar.getByRole('button', { name: 'Next match' }).click();
    await expect(target).toHaveText('11');
    await body.locator('#mission_missing_11').evaluate(el => { el.firstChild!.nodeValue = ''; });
    await expect(target).toHaveCount(0);
    await expect(needs).toContainText('1');
    await needs.click();
    await expect(target).toHaveText('31');
    await page.keyboard.press('Escape');
    await expect(toggle).toBeFocused();
    await expect(radar).toBeHidden();
    await expect(target).toHaveCount(0);
});

test('mission radar counts missions with patients separately from the native patient total', async ({ page }) => {
    await page.setViewportSize({ width: 1040, height: 720 });
    await page.goto('https://game.test/?lang=de&theme=dark');
    await page.getByRole('button', { name: 'Einsatzradar' }).click();
    const panel = page.locator('.missionSideBarEntry > .panel').first();
    await panel.evaluate(el => {
        el.classList.remove('mission_panel_red');
        el.insertAdjacentHTML('beforeend', '<div id="mission_patients_test"><span id="mission_patient_summary_test">0</span></div>');
    });
    const patients = page.getByRole('button', { name: /Mit Patienten/u });
    await expect(page.locator('.lssr-radar [role=status]')).toHaveText('Keine Treffer in der Liste');
    await page.locator('#mission_patient_summary_test').evaluate(el => { el.firstChild!.nodeValue = '7'; });
    await expect(patients).toContainText('1');
    await expect(page.locator('.lssr-list-foot')).toContainText('7 Patienten');
    await patients.click();
    await expect(panel).toHaveAttribute('data-lssr-target', '');
    expect(await page.locator('.lssr-list-foot').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await panel.evaluate(el => { (el.parentElement as HTMLElement).hidden = true; });
    await expect(patients).toHaveAttribute('aria-disabled', 'true');
    await expect(panel).not.toHaveAttribute('data-lssr-target');
});

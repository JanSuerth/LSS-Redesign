import { expect, test, type Page } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import type { Item, Tree } from '../src/v2/modules/mission-window/types.ts';
import { fulfillFixture, readFixture } from './read-fixture.ts';

let script: string;
test.beforeAll(async () => { script = await buildV2(); });

const combined: Item = {
    kind: 'panel', panel: 'assigned', view: 'compact',
    assignedColumns: ['vehicle', 'station', 'status'], assignedHidden: ['owner'],
};

async function open(page: Page, root: Tree = combined) {
    await page.route('https://game.test/**', route => {
        const { pathname } = new URL(route.request().url());
        if (pathname === '/missions/1') return route.fulfill({
            contentType: 'text/html',
            body: readFixture('mission.html').replace('<div id="col_left" class="col-lg-6"></div>',
                '<div id="col_left" class="col-lg-6"><a href="/missions/1/backalarm" id="bulk">Recall all</a>'
                + '<a href="/missions/1/backalarm/driving" id="confirmed" data-confirm="Native">Recall en route</a></div>'),
        });
        return fulfillFixture(route, pathname, {});
    });
    await page.addInitScript(({ source, root }) => {
        window.unsafeWindow = window;
        const id = 'own-assignments';
        localStorage.setItem('lssr2:game.test:mission.presets', JSON.stringify({
            version: 1, active: id, personal: [{ id, name: 'Assignments', root, navigation: 'footer' }],
        }));
        new Function(source)();
    }, { source: script, root });
    await page.goto('https://game.test/missions/1?kind=own&lang=en&unitTables&theme=dark');
    await expect(page.locator('#vehicle_row_12')).toHaveAttribute('data-mwa-group', 'requests');
}

test('combined assigned groups keep original rows, columns, live status and manual collapse across refreshes', async ({ page }) => {
    await open(page);
    const original = await page.locator('#vehicle_row_12').elementHandle();
    const requests = page.locator('.mw-unit-heading[data-field=requests]');
    const row = page.locator('#vehicle_row_11');
    const status = row.locator('.building_list_fms');
    await requests.click();
    await expect(requests).toHaveAttribute('aria-expanded', 'false');
    await page.locator('#vehicle_row_12 .building_list_fms').evaluate(node => { node.textContent = '5'; });
    await expect(requests).toHaveAttribute('aria-expanded', 'false');
    await status.evaluate(node => { node.setAttribute('class', 'building_list_fms building_list_fms_5'); node.textContent = '5'; });
    await expect(requests).toHaveAttribute('aria-expanded', 'true');
    await expect(row).toHaveAttribute('data-mwa-group', 'requests');
    await expect(row.locator('[data-mwa-column=owner]')).toBeHidden();
    await expect(row.locator('[data-mwa-column=vehicle]')).toHaveCSS('order', '0');
    await expect(row.locator('[data-mwa-column=status]')).toHaveCSS('order', '2');
    await expect(status).toHaveCSS('outline-style', 'solid');
    await status.evaluate(node => { node.setAttribute('class', 'building_list_fms building_list_fms_4'); node.textContent = '4'; });
    await expect(row).toHaveAttribute('data-mwa-group', 'scene');
    await page.locator('.mw-unit-filter').fill('Patrol');
    await expect(page.locator('#vehicle_row_12')).toBeHidden();
    await expect(row).toBeVisible();
    await expect(requests).toHaveAccessibleName('Radio requests 0 of 1');
    const driving = page.locator('.mw-unit-heading[data-field=driving]');
    await expect(driving).toHaveAccessibleName('En route 0 of 3');
    await expect(page.locator('thead tr[data-mwa-group=driving]')).toBeHidden();
    await driving.click();
    await page.locator('.mw-unit-filter').fill('Florian');
    await expect(driving).toHaveAccessibleName('En route 2 of 3');
    await expect(driving).toHaveAttribute('aria-expanded', 'false');
    await page.locator('.mw-unit-filter').clear();
    await expect(driving).toHaveAccessibleName('En route 3');
    await expect(page.locator('#vehicle_row_12')).toBeVisible();
    await page.locator('#mw-layout').selectOption('native');
    expect(await original.evaluate(node => node === document.getElementById('vehicle_row_12'))).toBe(true);
    await expect(page.locator('#vehicle_row_12 [data-mwa-column=owner]')).toBeVisible();
});

test('split requests use the same rows and restore their source on resolution or layout switch', async ({ page }) => {
    const children = (['requests', 'driving', 'scene'] as const).map(group => ({ ...combined, group, requestAutoOpen: false }));
    await open(page, { kind: 'column', children });
    const panels = page.locator('.mw-units');
    const first = panels.first();
    await expect(panels).toHaveCount(3);
    await expect(first.locator('#vehicle_row_12')).toHaveCount(1);
    const original = await first.locator('#vehicle_row_12').elementHandle();
    for (const panel of await panels.all()) {
        await expect(panel.locator('tbody [data-mwa-column=owner]').first()).toBeHidden();
        await expect(panel.locator('tbody [data-mwa-column=vehicle]').first()).toHaveCSS('order', '0');
    }
    await first.locator('.mw-unit-heading').click();
    await page.locator('#vehicle_row_11 .building_list_fms').evaluate(node => {
        node.setAttribute('class', 'building_list_fms building_list_fms_5');
        node.textContent = '5';
    });
    await expect(first.locator('tbody tr')).toHaveCount(2);
    await expect(first.locator('.mw-unit-heading')).toHaveAttribute('aria-expanded', 'false');
    await original.evaluate(row => { row.querySelector('.building_list_fms')!.className = 'building_list_fms building_list_fms_4'; });
    await expect(panels.last().locator('#vehicle_row_12')).toHaveCount(1);
    await page.locator('#mw-layout').selectOption('native');
    await expect(page.locator('#mission_vehicle_at_mission #vehicle_row_11')).toHaveCount(1);
    expect(await original.evaluate(node => node === document.getElementById('vehicle_row_12'))).toBe(true);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('all six group orders keep the shared columns independent of panel order', async ({ page }) => {
    await open(page);
    const keys = ['scene', 'requests', 'driving'];
    for (const a of keys) {
        for (const b of keys.filter(key => key !== a)) {
            const order = [a, b, ...keys.filter(key => key !== a && key !== b)];
            await page.evaluate(order => {
                const key = 'lssr2:game.test:mission.presets';
                const state = JSON.parse(localStorage.getItem(key)!);
                state.personal[0].root.order = order;
                localStorage.setItem(key, JSON.stringify(state));
                document.dispatchEvent(new Event('mw-change'));
            }, order);
            expect(await page.locator('.mw-unit-heading').evaluateAll(nodes => nodes.map(n => n.getAttribute('data-field')))).toEqual(order);
            await expect(page.locator('#vehicle_row_11 [data-mwa-column=vehicle]')).toHaveCSS('order', '0');
        }
    }
});

test('a table returning to an empty group keeps the group position and native row actions', async ({ page }) => {
    await open(page);
    const heading = page.locator('.mw-unit-heading[data-field=driving]');
    const table = await page.locator('#mission_vehicle_driving').elementHandle();
    await table.evaluate(node => node.remove());
    await expect(heading).toContainText('N/A');
    await table.evaluate(node => {
        document.getElementById('col_left')!.append(node);
        const recall = document.createElement('a');
        recall.id = 'individual-recall';
        recall.href = '/vehicles/1/backalarm';
        recall.textContent = 'Recall';
        node.querySelector('tbody td:last-child')!.append(recall);
        node.addEventListener('click', event => { event.preventDefault(); recall.dataset.activated = 'yes'; });
    });
    await expect(page.locator('.mw-units #mission_vehicle_driving')).toHaveCount(1);
    await expect(heading).toContainText('3');
    await page.locator('#individual-recall').click();
    await expect(page.locator('#individual-recall')).toHaveAttribute('data-activated', 'yes');
    expect(await table.evaluate(node => node === document.getElementById('mission_vehicle_driving'))).toBe(true);
});

for (const enabled of [true, false]) {
    test('bulk recall confirmation ' + (enabled ? 'on' : 'off') + ' respects cancellation and native confirmation', async ({ page }) => {
        await open(page, { ...combined, confirmRecall: enabled });
        const messages: string[] = [];
        page.on('dialog', async dialog => { messages.push(dialog.message()); await dialog.dismiss(); });
        await page.evaluate(() => {
            document.addEventListener('click', event => {
                const link = (event.target as Element).closest('a');
                if (!link) return;
                event.preventDefault();
                link.dataset.activated = 'yes';
            });
        });
        await page.locator('#bulk').click();
        expect(messages.length).toBe(Number(enabled));
        expect(await page.locator('#bulk').getAttribute('data-activated')).toBe(enabled ? null : 'yes');
        await page.locator('#confirmed').click();
        await expect(page.locator('#confirmed')).toHaveAttribute('data-activated', 'yes');
        expect(messages.length).toBe(Number(enabled));
    });
}

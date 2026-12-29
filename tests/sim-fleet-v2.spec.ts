import { expect, test, type Page } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

test.beforeEach(async ({ context }) => {
    await context.route('**/*', route =>
        fulfillFixture(route, new URL(route.request().url()).pathname, { '/missions/1': 'mission.html' }));
    await context.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, await buildV2());
});

test('SimModus plus and minus use the original control once and restore the free row', async ({ page }) => {
    await page.goto('https://game.test/missions/1?kind=own&lang=de&vehicleTable&distance&gameFrame');
    const box = page.locator('#mission-form input.vehicle_checkbox').first();
    const original = await box.elementHandle();
    const previous = await box.getAttribute('aria-label');
    await box.evaluate(node => node.addEventListener('change', () => node.setAttribute('data-changes',
        String(Number(node.getAttribute('data-changes')) + 1))));
    await page.selectOption('#mw-layout', 'sim');
    await expect(box).toHaveAccessibleName('Engine 12-131 vormerken');
    await expect(box).toHaveCSS('appearance', 'none');
    await box.focus();
    await page.keyboard.press('Space');
    await expect(box).toBeChecked();
    await expect(box).toHaveAttribute('data-changes', '1');
    await expect(box).toBeHidden();
    const picked = page.locator('.mw-picked');
    await expect(picked).toContainText('Engine 12-131');
    await picked.getByRole('button', { name: /Engine 12-131/ }).click();
    await expect(box).not.toBeChecked();
    await expect(box).toHaveAttribute('data-changes', '2');
    await expect(box).toBeVisible();
    await expect(picked).toBeEmpty();
    const search = page.getByPlaceholder('Fahrzeug oder Wache suchen');
    await search.fill('industrial park');
    await expect(page.locator('#mission-form .vehicle_checkbox:visible')).toHaveCount(1);
    await search.fill('NO SUCH STATION');
    await expect(page.getByText('Keine passenden Fahrzeuge')).toBeVisible();
    await search.fill('');
    await box.click();
    await expect(box).toHaveAttribute('data-changes', '3');
    await page.selectOption('#mw-layout', 'native');
    expect(await box.evaluate((node, source) => node === source, original)).toBe(true);
    expect(await box.getAttribute('aria-label')).toBe(previous);
    await expect(box).toBeChecked();
    await expect(box).toBeVisible();
    await expect(page.locator('[data-mw-station]')).toHaveCount(0);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

async function openSuggestions(page: Page, options = 'theme=light') {
    await page.addInitScript(() => localStorage.setItem('lssr2:www.leitstellenspiel.de:feature.vehicleSuggestion', 'true'));
    await page.goto('https://www.leitstellenspiel.de/missions/1?kind=own&lang=de&vehicleNeeds&' + options);
}

test('repeating a completed suggestion preserves manually chosen vehicles in SimModus', async ({ page }) => {
    await openSuggestions(page);
    const manual = page.locator('.vehicle_checkbox').first();
    await manual.check();
    await page.selectOption('#mw-layout', 'sim');
    const suggest = page.locator('[data-mw-action=suggest]');
    await expect(page.locator('.mw-picked button')).toHaveCount(1);
    await suggest.click();
    const picked = page.locator('.mw-picked');
    await expect(picked.locator('button')).toHaveCount(4);
    await expect(picked.locator('[data-suggested]')).toHaveCount(3);
    await expect(picked.locator('.mw-pick-reason')).toHaveCount(3);
    for (const [index, need] of ['ELW 2', 'ELW 1', 'Drehleiter (DLK 23)'].entries()) {
        const remove = page.getByRole('button', { name: 'Testfahrzeug ' + (index + 2) });
        const row = picked.locator('[data-suggested]').filter({ has: remove });
        await expect(row.locator('.mw-pick-reason')).toContainText(need);
    }
    await expect(picked.locator('.mw-gap')).toHaveCount(0);
    await suggest.click();
    await expect(picked.locator('.mw-pick-reason')).toHaveCount(0);
    await expect(page.locator('.mw-picked button')).toHaveCount(1);
    await expect(manual).toBeChecked();
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('SimModus loads a missing vehicle once and waits for another suggestion before selecting it', async ({ page }) => {
    await openSuggestions(page, 'theme=dark');
    const form = page.locator('#mission-form');
    const secondElw = form.locator('.vehicle_checkbox[value="3"]');
    await secondElw.evaluate(box => {
        const row = box.closest('tr')!;
        const body = row.parentElement!;
        const form = box.closest('form')!;
        row.remove();
        const load = document.createElement('a');
        load.className = 'missing_vehicles_load';
        load.href = '/missions/1/missing_vehicles';
        load.textContent = 'Mehr laden';
        load.addEventListener('click', event => {
            event.preventDefault();
            form.dataset.loads = String(Number(form.dataset.loads ?? 0) + 1);
            body.append(row);
            load.remove();
        });
        form.prepend(load);
    });
    await page.selectOption('#mw-layout', 'sim');
    const suggest = page.locator('[data-mw-action=suggest]');
    const gap = page.locator('.mw-picked .mw-gap');
    const checked = form.locator('.vehicle_checkbox:checked');
    await expect(gap).toHaveCount(0);
    await suggest.click();
    await expect(checked).toHaveCount(3);
    await expect(gap).toHaveCount(1);
    await expect(gap).toContainText(/1\s*×?\s*ELW 1/);
    const load = gap.getByRole('button');
    await load.evaluate(button => (button as HTMLElement).click());
    await expect(form).not.toHaveAttribute('data-loads');
    await load.click();
    await expect(form).toHaveAttribute('data-loads', '1');
    await expect(load).toHaveCount(0);
    await expect(gap).toContainText('ELW 1');
    await expect(suggest).toBeFocused();
    await expect(secondElw).not.toBeChecked();
    await expect(checked).toHaveCount(3);
    await suggest.click();
    await expect(secondElw).toBeChecked();
    await expect(checked).toHaveCount(4);
    await expect(gap).toHaveCount(0);
    await expect(page.locator('.mw-picked .mw-pick-reason')).toHaveCount(4);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('a known shortage without a load control can be filled manually without marking it as suggested', async ({ page }) => {
    await openSuggestions(page, 'vehicleTable');
    await page.locator('#mission-form .vehicle_checkbox').evaluateAll(boxes => {
        [3, 34, 3, 2].forEach((type, index) => boxes[index].setAttribute('vehicle_type_id', String(type)));
    });
    const ladder = page.locator('#mission-form .vehicle_checkbox[value="4"]');
    await ladder.evaluate(box => box.setAttribute('disabled', ''));
    await page.selectOption('#mw-layout', 'sim');
    const picked = page.locator('.mw-picked');
    const gap = picked.locator('.mw-gap');
    await page.locator('[data-mw-action=suggest]').click();
    await expect(gap).toContainText('Drehleiter (DLK 23)');
    await expect(gap.getByRole('button')).toHaveCount(0);
    await ladder.evaluate(box => box.removeAttribute('disabled'));
    await ladder.check();
    await expect(gap).toHaveCount(0);
    await expect(picked.locator('[data-suggested]')).toHaveCount(3);
    await expect(picked.locator('.mw-pick-reason').filter({ hasText: 'Drehleiter' })).toHaveCount(0);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('partial availability preserves suggestions and undo restores their reasons and gaps', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('lssr2:www.leitstellenspiel.de:feature.clearSelection', 'true'));
    await openSuggestions(page);
    const engines = page.locator('#mission-form .vehicle_checkbox[vehicle_type_id="3"]');
    await engines.evaluateAll(boxes => boxes.forEach(box => box.setAttribute('disabled', '')));
    await page.selectOption('#mw-layout', 'sim');
    const suggest = page.locator('[data-mw-action=suggest]');
    const gap = page.locator('.mw-picked .mw-gap');
    const reasons = page.locator('.mw-picked .mw-pick-reason');
    await suggest.click();
    await expect(gap).toContainText('2 × ELW 1');
    await expect(reasons).toHaveCount(2);
    await suggest.click();
    await expect(reasons).toHaveCount(2);
    await engines.first().evaluate(box => box.removeAttribute('disabled'));
    await expect(gap).toContainText('1 verfügbar');
    await suggest.click();
    await expect(gap).toContainText('1 × ELW 1');
    await expect(reasons).toHaveCount(3);
    await page.locator('[data-mw-action=clear]').click();
    await expect(gap).toHaveCount(0);
    await expect(page.locator('[data-mw-action=clear]')).toBeDisabled();
    await page.locator('[data-mw-action=undo]').click();
    await expect(reasons).toHaveCount(3);
    await expect(gap).toContainText('1 × ELW 1');
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('the extended selection table keeps live station, travel time and per-vehicle removal', async ({ page }) => {
    await page.addInitScript(() => {
        const root = { kind: 'column', children: [
            { kind: 'panel', panel: 'vehicles' },
            { kind: 'panel', panel: 'selection', view: 'table' },
        ] };
        localStorage.setItem('lssr2:game.test:mission.presets', JSON.stringify({ version: 1, active: 'own-list',
            personal: [{ name: 'Table', id: 'own-list', root, navigation: 'footer' }] }));
    });
    await page.goto('https://game.test/missions/1?kind=own&vehicleTable&lang=en');
    const boxes = page.locator('#mission-form .vehicle_checkbox');
    await boxes.first().check();
    await boxes.nth(1).check();
    const table = page.locator('.mw-selection table');
    await expect(table.getByRole('columnheader')).toHaveText(['Vehicle', 'Station', 'Travel time', 'Remove']);
    const first = table.locator('tbody tr').first();
    await expect(first.locator('td')).toHaveText(['Engine 12-131', 'Fire station Sampletown Centre', '0:10', '×']);
    await page.locator('.alarm_distance_0_1').evaluate(el => { el.firstChild!.nodeValue = '01:30'; });
    await expect(first.locator('td').nth(2)).toHaveText('1:30');
    await first.getByRole('button').press('Enter');
    await expect(boxes.first()).not.toBeChecked();
    await expect(boxes.nth(1)).toBeChecked();
    await expect(first.getByRole('button')).toBeFocused();
    await first.getByRole('button').press('Enter');
    await expect(table).toHaveCount(0);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('the service filter works by itself and follows organization updates', async ({ page }) => {
    await page.addInitScript(() => {
        const root = { kind: 'panel', panel: 'vehicles', disabledOptions: ['search', 'matching', 'selected', 'available', 'travel'] };
        localStorage.setItem('lssr2:game.test:mission.presets', JSON.stringify({ version: 1, active: 'own-service',
            personal: [{ name: 'Service', id: 'own-service', root, navigation: 'footer' }] }));
    });
    await page.goto('https://game.test/missions/1?kind=own&vehicleTable&lang=en');
    const boxes = page.locator('#mission-form .vehicle_checkbox');
    await boxes.first().evaluate(box => box.setAttribute('data-organization', 'Fire'));
    const service = page.locator('.mw-filters select');
    await expect(service).toBeVisible();
    await service.selectOption('Fire');
    await expect(page.locator('#mission-form .vehicle_checkbox:visible')).toHaveCount(1);
    await boxes.nth(2).evaluate(box => box.closest('tr')!.setAttribute('data-organisation', 'Fire'));
    await expect(page.locator('#mission-form .vehicle_checkbox:visible')).toHaveCount(2);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('travel filter follows live changes to an existing text node', async ({ page }) => {
    await page.goto('https://game.test/missions/1?kind=own&vehicleTable&lang=en');
    await page.locator('.mw-live[data-panel=vehicles] [data-filter=travel]').fill('1');
    const boxes = page.locator('#mission-form .vehicle_checkbox:visible');
    await expect(boxes).toHaveCount(1);
    await page.locator('.alarm_distance_1_1').evaluate(el => { el.firstChild!.nodeValue = '00:35'; });
    await expect(boxes).toHaveCount(2);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('editor and live views respect hidden categories, AAO settings and extended selection fields', async ({ page }) => {
    await page.addInitScript(() => {
        const root = { kind: 'column', children: [
            { kind: 'panel', panel: 'aao', view: 'compact', simMode: true, hidden: ['filters'],
                disabledOptions: ['search', 'indicators', 'match', 'collapse'] },
            { kind: 'panel', panel: 'vehicles', simMode: true, hidden: ['filters'], disabledOptions: ['search', 'matching'] },
            { kind: 'panel', panel: 'selection', view: 'table', groupByType: true },
        ] };
        localStorage.setItem('lssr2:game.test:mission.presets', JSON.stringify({ version: 1, active: 'own-fields',
            personal: [{ name: 'Fields', id: 'own-fields', root, navigation: 'footer' }] }));
    });
    await page.goto('https://game.test/missions/1?kind=own&vehicleTable&aaoGrid&lang=en');
    await expect(page.locator('.mw-live[data-panel=vehicles] .mw-free input')).toHaveCount(0);
    await expect(page.locator('.mw-live[data-panel=vehicles] #tabs')).toBeHidden();
    await expect(page.locator('.mw-live[data-panel=aao] .aao_btn .label:visible')).toHaveCount(0);
    await page.locator('#mw-edit').click();
    const editor = page.locator('dialog.lssr-mw-editor .mw-stage');
    await expect(editor.locator('.mw-live[data-panel=vehicles] .mw-free')).toHaveCount(1);
    const vehicles = editor.locator('.mw-live[data-panel=vehicles]');
    await expect(vehicles.locator('.mw-free input')).toHaveCount(0);
    await expect(vehicles.locator('ul[data-mwe-node=tabs]')).toHaveCount(0);
    await expect(editor.locator('.mw-live[data-panel=aao] .aao_btn .label, .mw-filters input')).toHaveCount(0);
    await expect(editor.locator('.mw-selection details .mw-selection-table tbody tr')).toHaveCount(2);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('native AAO checkbox changes followed by a counter text update refresh picked rows', async ({ page }) => {
    await page.goto('https://game.test/missions/1?kind=own&lang=en&vehicleTable&liveBar');
    await page.selectOption('#mw-layout', 'sim');
    const box = page.locator('#mission-form input.vehicle_checkbox').first();
    await expect(box).toBeVisible();
    // The game can update checkbox properties and an existing text node without firing change.
    for (const checked of [true, false]) {
        await box.evaluate((node, value) => {
            (node as HTMLInputElement).checked = value;
            document.querySelector('#container_navbar_alarm .vehicle_amount_selected')!.firstChild!.nodeValue = value ? '1' : '0';
        }, checked);
        await expect(page.locator('.mw-picked button')).toHaveCount(Number(checked));
    }
    await expect(box).toBeVisible();
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('expand crowded vehicle categories without replacing tabs or activating them on Escape', async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 720 });
    await page.goto('https://game.test/missions/1?kind=own&lang=en&vehicleTable&gameFrame');
    const strip = page.locator('#tabs');
    const toggle = page.getByRole('button', { name: 'Show all vehicle categories' });
    const last = strip.getByRole('tab').last();
    const original = await last.elementHandle();
    for (const layout of ['native', 'sim', 'overview']) {
        await page.selectOption('#mw-layout', layout);
        await toggle.press('Enter');
        await expect(toggle).toHaveAttribute('aria-expanded', 'true');
        if (layout === 'sim') {
            const panels = page.locator('.mw-sim-frame > .mw-tabs > .mw-tabbar > button');
            const vehicles = await panels.evaluateAll(nodes => nodes.findIndex(node => node.getAttribute('aria-selected') === 'true'));
            await panels.nth(vehicles ? 0 : 1).click();
            await expect(strip).toBeHidden();
            await panels.nth(vehicles).click();
            await expect(toggle).toBeVisible();
        }
        expect(await strip.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
        await last.press('Escape');
        await expect(toggle).toBeFocused();
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        await toggle.click();
        await last.click();
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        await expect(last).toBeInViewport();
        expect(await last.evaluate((el, node) => el === node, original)).toBe(true);
    }
    expect(await page.evaluate(() => window.__categorySwitches)).toBe(3);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('the category toggle follows live changes and hands focus to the selected tab when the strip fits', async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 720 });
    await page.goto('https://game.test/missions/1?kind=own&lang=en&vehicleTable&gameFrame');
    const strip = page.locator('#tabs');
    const toggle = page.locator('.mw-categories');
    await toggle.focus();
    await strip.evaluate(el => [...el.children].slice(2).forEach(item => item.remove()));
    await expect(toggle).toBeHidden();
    await expect(strip.locator('.active a')).toBeFocused();
    await strip.evaluate(el => { el.querySelector('a')!.textContent = 'Long category '.repeat(15); });
    await expect(toggle).toBeVisible();
    await strip.evaluate(el => el.replaceWith(el.cloneNode(true)));
    await expect(toggle).toHaveCount(1);
    await toggle.click();
    await expect(strip).toHaveCSS('flex-wrap', 'wrap');
    await strip.locator('a').first().press('Escape');
    await expect(toggle).toBeFocused();
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('SimModus groups consecutive stations, keeps travelling units separate and preserves native FMS colours', async ({ page }) => {
    await page.goto('https://game.test/missions/1?kind=own&lang=de&vehicleTable');
    const rows = page.locator('#vehicle_show_table_all tbody tr');
    await rows.evaluateAll(nodes => {
        for (const [i, row] of nodes.slice(0, 5).entries()) {
            for (const link of row.querySelectorAll('a')) {
                link.textContent = i === 2 ? 'North' : 'Centre';
                link.href = i === 2 ? '/buildings/2' : '/buildings/1';
            }
            row.setAttribute('data-distance', i === 3 ? '4.6' : '1.2');
            if (i === 3) {
                const fms = row.querySelector('.building_list_fms')!;
                fms.classList.replace('building_list_fms_2', 'building_list_fms_1');
                fms.textContent = '1';
            }
        }
    });
    const colours = () => rows.locator('.building_list_fms').evaluateAll(nodes =>
        nodes.map(node => [getComputedStyle(node).backgroundColor, getComputedStyle(node).color]));
    const original = await colours();
    const first = rows.first().locator('td:last-child a');
    const link = await first.elementHandle();
    await page.selectOption('#mw-layout', 'sim');
    const headings = () => rows.evaluateAll(nodes => nodes.slice(0, 5).map(row => row.getAttribute('data-mw-station')));
    await expect.poll(headings).toEqual(['Centre · 1,2 km', null, 'North · 1,2 km', 'Centre · 4,6 km', 'Centre · 1,2 km']);
    await expect(first).toBeVisible();
    const secondStation = rows.nth(1).locator('td:last-child');
    await expect(secondStation).toBeHidden();
    for (const mode of ['hidden', 'class', 'style']) {
        const toggle = () => rows.first().evaluate((row, how) => {
            if (how === 'hidden') row.toggleAttribute('hidden');
            if (how === 'class') row.classList.toggle('hidden');
            if (how === 'style') row.style.display = row.style.display ? '' : 'none';
        }, mode);
        await toggle();
        await expect(secondStation).toBeVisible();
        await toggle();
        await expect(secondStation).toBeHidden();
    }
    await expect(page.locator('#vehicle_show_table_all th[data-mw-column=station]')).toBeHidden();
    expect(await first.evaluate((node, source) => node === source, link)).toBe(true);
    expect(await colours()).toEqual(original);
    await page.setViewportSize({ width: 740, height: 800 });
    await expect(first).toBeVisible();
    await expect(rows.first().locator('.mission_building_label:visible')).toHaveCount(1);
    await expect(rows.nth(1).locator('.mission_building_label:visible')).toHaveCount(0);
    expect(await rows.nth(3).locator('td:last-child').evaluate(cell => getComputedStyle(cell, '::after').content)).toContain('4,6 km');
    await rows.nth(3).evaluate(row => row.setAttribute('data-distance', '1.2'));
    await expect.poll(headings).toEqual(['Centre · 1,2 km', null, 'North · 1,2 km', 'Centre · 1,2 km', 'Centre · 1,2 km']);
    await page.locator('.mw-free input').fill('Patrol');
    await expect(rows.nth(1).locator('td:last-child a')).toBeVisible();
    await page.selectOption('#mw-layout', 'native');
    await expect(rows.locator('[data-mw-distance]')).toHaveCount(0);
    await expect(first).toBeHidden();
    await expect(rows.first().locator('.visible-xs a')).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(first).toBeVisible();
    expect(await colours()).toEqual(original);
});

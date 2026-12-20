import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture, readFixture } from './read-fixture.ts';
import { builtins } from '../src/v2/modules/mission-window/builtins.ts';
import type { Item, Tree } from '../src/v2/modules/mission-window/types.ts';

let script: string;
test.beforeAll(async () => { script = await buildV2(); });
test.beforeEach(async ({ context }) => {
    await context.route('https://game.test/**', route => {
        const { pathname, searchParams } = new URL(route.request().url());
        if (pathname === '/missions/1' && searchParams.has('prisoners')) {
            return route.fulfill({ contentType: 'text/html', body: readFixture('mission.html').replace('id="col_left" class="col-lg-6">',
                'id="col_left" class="col-lg-6"><div id="prisoner_full_view"><div class="mission_prisoner">Sample A</div>'
                + '<div class="mission_prisoner"><button type="button" data-native-action>Native transport</button></div></div>') });
        }
        return fulfillFixture(route, pathname, { '/missions/1': 'mission.html' });
    });
    await context.addInitScript(source => {
        window.unsafeWindow = window;
        new Function(source)();
    }, script);
});

function custom(patient: Partial<Item>) {
    const layout = builtins(key => key)[3];
    layout.id = 'own-people';
    layout.name = 'People';
    function configure(tree: Tree) {
        if (tree.kind === 'panel') {
            if (tree.panel === 'patients') Object.assign(tree, patient);
        } else tree.children.forEach(configure);
    }
    configure(layout.root);
    return { version: 1, active: layout.id, personal: [layout] };
}

test('grouping follows the threshold and a name, vehicle or status query temporarily shows individual cards', async ({ page }) => {
    await page.goto('https://game.test/missions/1?kind=own&lang=en&patients=31');
    await page.selectOption('#mw-layout', 'overview');
    const list = page.locator('#patient_full_view');
    const search = page.locator('.mwp-controls input[type=search]');
    const visible = list.locator('.mission_patient:visible');
    await expect(list.locator('.mission_patient')).toHaveCount(31);
    await expect(visible).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Total 31' })).toBeVisible();
    const group = list.locator('.mwp-group').filter({ hasText: 'NEF' });
    await group.getByRole('button').click();
    expect(await visible.count()).toBeGreaterThan(1);
    await search.fill('Sample B.');
    await expect(visible).toHaveCount(1);
    await search.fill('RTW');
    await expect(list.locator('.mwp-group')).toHaveCount(0);
    await expect(visible.first()).toContainText('RTW');
    await search.fill('');
    await expect(group.getByRole('button')).toHaveAttribute('aria-expanded', 'true');
    await list.locator('.mission_patient').last().evaluate(node => node.remove());
    await expect(list.locator('.mwp-group')).toHaveCount(0);
    await expect(visible).toHaveCount(30);
    await expect(page.locator('.mwp-suggest')).toHaveCount(0);
    await expect(page.locator('#mission-aao-group')).toHaveCount(1);
});

test('native progress, filtering and layout transitions keep the original patient controls and treatment state', async ({ page }) => {
    const preset = custom({ view: 'table', summaryThreshold: 2, groupThreshold: 5, patientSearch: 'toggle',
        patientProgress: 'percent', peopleHidden: ['transport'], peopleColumns: ['status', 'name'] });
    preset.personal.push({ ...custom({ view: 'native' }).personal[0], id: 'own-plain', name: 'Plain' });
    await page.addInitScript(value => localStorage.setItem('lssr2:game.test:mission.presets', JSON.stringify(value)), preset);
    await page.setViewportSize({ width: 900, height: 780 });
    await page.goto('https://game.test/missions/1?kind=own&lang=en&patients&theme=dark');
    const list = page.locator('#patient_full_view');
    const bar = list.locator('.progress-bar').first();
    const original = await bar.elementHandle();
    await expect(list.locator('.mwp-percent').first()).toHaveText('40%');
    await expect(list.locator('.patient_progress').first()).toBeHidden();
    await expect(list.locator('[data-mwp-field=transport]').first()).toBeHidden();
    await expect(page.locator('.mwp-heading span').first()).toHaveText('Treatment');
    await bar.evaluate(node => { node.style.width = '42%'; });
    await expect(list.locator('.mwp-percent').first()).toHaveText('58%');
    await list.locator('.progress-bar').nth(1).evaluate(node => node.classList.add('progress-striped-inner-active'));
    const running = page.getByRole('button', { name: 'In treatment 1' });
    await running.click();
    await expect(list.locator('.mission_patient:visible')).toHaveCount(1);
    await running.click();
    await expect(list.locator('.mission_patient:visible')).toHaveCount(3);
    await page.locator('.mwp-controls button[aria-expanded]').first().click();
    await page.locator('.mwp-controls input').fill('In treatment');
    await expect(list.locator('.mission_patient:visible')).toHaveCount(1);
    await page.selectOption('#mw-layout', 'own-plain');
    expect(await bar.evaluate((node, source) => node === source, original)).toBe(true);
    await expect(list.locator('.mwp-percent')).toHaveCount(0);
    await expect(page.locator('#toggle_button')).toHaveCount(1);
});

test('a scoped recommendation selects eligible vehicles once, without dispatching', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('lssr2:game.test:feature.vehicleSuggestion', 'true'));
    await page.goto('https://game.test/missions/1?kind=own&lang=en&patients&vehicleNeeds');
    await page.selectOption('#mw-layout', 'overview');
    const box = page.locator('#mission-form input.vehicle_checkbox').first();
    await box.evaluate(node => node.closest('tr')!.setAttribute('vehicle_type', 'NEF'));
    const trigger = page.locator('#patient_full_view [data-scope=single]').first();
    const before = await page.evaluate(() => window.__nativeActions);
    await trigger.click();
    await expect(box).toBeChecked();
    await trigger.click();
    await expect(page.locator('#mission-form input.vehicle_checkbox:checked')).toHaveCount(1);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(before);
});

test('care counts exclude staffing numbers and prisoner controls stay native', async ({ page }) => {
    await page.goto('https://game.test/missions/1?kind=own&lang=de&patients&prisoners');
    await page.selectOption('#mw-layout', 'overview');
    const counts = page.locator('.mwp-counts');
    await expect(counts).toHaveText('Betroffene 12');
    await expect(page.locator('.mwp-care tbody tr')).toHaveCount(2);
    await page.locator('#tooltip-affected_people').evaluate(node => {
        node.closest('.alert')!.querySelector('.col-md-11 > div')!.textContent = '12 Betroffene und 4 Einsatzkräfte.';
    });
    await expect(counts).toContainText('Gesamt 16');
    await expect(page.locator('#prisoner_full_view').locator('..')).toContainText('Gefangene · 2');
    const button = page.getByRole('button', { name: 'Native transport' });
    const native = await button.elementHandle();
    await page.selectOption('#mw-layout', 'native');
    await page.getByRole('tab', { name: /^Personen/ }).click();
    expect(await button.evaluate((node, source) => node === source, native)).toBe(true);
});

test('only an unambiguous linked radio request can be opened, and changing FMS removes the shortcut', async ({ page }) => {
    await page.goto('https://game.test/missions/1?kind=own&lang=en&patients&unitTables&speak');
    await page.selectOption('#mw-layout', 'overview');
    const card = page.locator('.mission_patient').first();
    const action = card.getByRole('button', { name: 'Open radio request' });
    await expect(action).toHaveCount(0);
    await card.evaluate(node => {
        const link = document.querySelector<HTMLAnchorElement>('#mission_vehicle_at_mission tbody a')!;
        link.onclick = event => {
            event.preventDefault();
            link.dataset.open = String(Number(link.dataset.open ?? 0) + 1);
        };
        node.append(Object.assign(document.createElement('a'), { href: link.getAttribute('href'), textContent: 'Vehicle' }));
    });
    await action.click();
    await expect(page.locator('#mission_vehicle_at_mission tbody a').first()).toHaveAttribute('data-open', '1');
    await page.locator('#mission_vehicle_at_mission tbody .building_list_fms').first().evaluate(node => {
        node.classList.replace('building_list_fms_5', 'building_list_fms_4');
    });
    await expect(action).toHaveCount(0);
});

test('care and prisoner tables honor column order and collapse without hiding native actions permanently', async ({ page }) => {
    const preset = custom({});
    function configure(tree: Tree) {
        if (tree.kind === 'panel') {
            if (tree.panel === 'prisoners') Object.assign(tree, { view: 'table', peopleColumns: ['transport', 'name'], peopleCollapsed: ['transport'] });
            if (tree.panel === 'care') Object.assign(tree, { view: 'table', peopleColumns: ['required', 'need'], peopleHidden: ['driving', 'scene'] });
        } else tree.children.forEach(configure);
    }
    configure(preset.personal[0].root);
    await page.addInitScript(value => localStorage.setItem('lssr2:game.test:mission.presets', JSON.stringify(value)), preset);
    await page.goto('https://game.test/missions/1?kind=own&lang=en&patients&prisoners');
    await expect(page.locator('.mwp-care th')).toHaveText(['Required', 'Requirement', 'Missing']);
    const panel = page.locator('.mw-live[data-panel=prisoners]');
    const transport = panel.locator('[data-native-action]');
    await expect(transport).toBeHidden();
    await panel.getByRole('button', { name: 'Details' }).click();
    await expect(transport).toBeVisible();
    await expect(panel.locator('.mwp-heading span')).toHaveText(['Transport', 'Name']);
    await page.selectOption('#mw-layout', 'overview');
    await expect(transport).toBeVisible();
    await expect(panel.locator('[data-mwp-wrap]')).toHaveCount(0);
});

test('zero, one and sixteen patients retain their segment and access to native AAO', async ({ page }) => {
    await page.goto('https://game.test/missions/1?kind=own&lang=de&patients=16');
    await page.selectOption('#mw-layout', 'overview');
    const cards = page.locator('#patient_full_view .mission_patient:visible');
    await expect(cards).toHaveCount(16);
    await cards.evaluateAll(nodes => nodes.slice(1).forEach(node => node.remove()));
    await expect(cards).toHaveCount(1);
    await page.evaluate(() => {
        document.querySelector('#patient_button_text strong')!.textContent = '0';
        document.querySelector('#patient_full_view')!.replaceChildren();
    });
    const panel = page.locator('.mw-live[data-panel=patients]');
    await expect(panel.locator('.mw-empty')).toBeVisible();
    await expect(panel.locator('.mw-empty')).toHaveText('Patienten N/A');
    await expect(page.locator('#mission-aao-group')).toBeVisible();
});

test('care recommendations account for existing selections and only target known outstanding needs', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('lssr2:game.test:feature.vehicleSuggestion', 'true'));
    await page.goto('https://game.test/missions/1?kind=own&lang=en&patients&vehicleNeeds');
    await page.selectOption('#mw-layout', 'overview');
    const panel = page.locator('.mw-live[data-panel=care]');
    await expect(panel.locator('.mwp-suggest:visible')).toHaveCount(0);
    const boxes = page.locator('#mission-form input.vehicle_checkbox');
    await boxes.first().evaluate(node => node.closest('tr')!.setAttribute('vehicle_type', 'Fire Engines'));
    await page.locator('#tooltip-affected_people').evaluate(node => {
        node.closest('.alert')!.querySelector('.col-md-11 > div:nth-child(2)')!.textContent = 'Required vehicles: 3 Fire Engines';
    });
    const before = await page.evaluate(() => window.__nativeActions);
    await panel.locator('[data-scope=single]').click();
    await expect(page.locator('#mission-form input.vehicle_checkbox:checked')).toHaveCount(2);
    await panel.locator('[data-scope=all]').click();
    await expect(page.locator('#mission-form input.vehicle_checkbox:checked')).toHaveCount(2);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(before);
});

test('a replaced native care alert survives switching layouts', async ({ page }) => {
    await page.goto('https://game.test/missions/1?kind=own&lang=de&patients');
    const replacement = await page.locator('#tooltip-affected_people').evaluateHandle(node => {
        const alert = node.closest('.alert')!;
        const fresh = alert.cloneNode(true);
        alert.replaceWith(fresh);
        return fresh;
    });
    await page.selectOption('#mw-layout', 'overview');
    expect(await replacement.evaluate(node => node.isConnected)).toBe(true);
    await expect(page.locator('#tooltip-affected_people')).toHaveCount(1);
});

test('mixed patient details keep transport visible and restore the original label pairs', async ({ page }) => {
    const preset = custom({ view: 'compact', peopleCollapsed: ['details'] });
    await page.addInitScript(value => localStorage.setItem('lssr2:game.test:mission.presets', JSON.stringify(value)), preset);
    await page.goto('https://game.test/missions/1?kind=own&lang=en&patients');
    const card = page.locator('.mission_patient').first();
    const block = card.locator('small');
    await block.evaluate(node => node.insertAdjacentHTML('beforeend',
        '<br><span class="label label-left">Destination:</span> <a class="label label-right" href="#sample">Example hospital</a>'));
    const destination = block.getByRole('link', { name: 'Example hospital', includeHidden: true });
    const native = await destination.elementHandle();
    await expect(destination).toBeHidden();
    await expect(block.getByText('Transport:')).toBeVisible();
    await page.locator('.mwp-controls').getByRole('button', { name: 'Details' }).click();
    await expect(destination).toBeVisible();
    await destination.evaluate(node => { node.textContent = 'Another hospital'; });
    await page.selectOption('#mw-layout', 'native');
    const restored = block.locator(':scope > a');
    await expect(restored).toHaveText('Another hospital');
    expect(await restored.evaluate((node, source) => node === source, native)).toBe(true);
    await expect(block.locator(':scope > br')).toHaveCount(1);
});

test('collapsed transport hides the radio shortcut and locating a request clears a conflicting filter', async ({ page }) => {
    const preset = custom({ view: 'compact', peopleCollapsed: ['transport'], patientTransport: 'locate' });
    await page.addInitScript(value => localStorage.setItem('lssr2:game.test:mission.presets', JSON.stringify(value)), preset);
    await page.goto('https://game.test/missions/1?kind=own&lang=en&patients&unitTables');
    const card = page.locator('.mission_patient').first();
    await card.evaluate(node => {
        // Some editions provide a linked vehicle without a separate transport label.
        document.querySelectorAll('.mission_patient small').forEach(label => label.remove());
        node.append(Object.assign(document.createElement('a'), { href: '/vehicles/12', textContent: 'Vehicle' }));
    });
    const filter = page.locator('.mw-unit-filter');
    await filter.fill('No matching vehicle');
    const target = page.locator('#vehicle_row_12 a[href="/vehicles/12"]');
    await expect(target).toBeHidden();
    const shortcut = card.locator('[data-mwp-request]');
    await expect(shortcut).toBeHidden();
    await page.locator('.mwp-controls').getByRole('button', { name: 'Details' }).click();
    await shortcut.click();
    await expect(target).toBeFocused();
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test.describe('prisoner fields on touch laptops', () => {
    test.use({ hasTouch: true });
    test('compact fields follow saved settings and native actions survive switching views', async ({ page }) => {
        const preset = custom({});
        preset.personal[0].root = { kind: 'panel', panel: 'prisoners', view: 'compact',
            peopleColumns: ['transport', 'name'], peopleCollapsed: ['transport'], peopleHidden: ['details'] };
        await page.addInitScript(value => localStorage.setItem('lssr2:game.test:mission.presets', JSON.stringify(value)), preset);
        await page.goto('https://game.test/missions/1?kind=own&lang=nl&prisoners');
        const panel = page.locator('.mw-live[data-panel=prisoners]');
        const action = panel.locator('[data-native-action]');
        const native = await action.elementHandle();
        await panel.locator('.mission_prisoner').last().evaluate(card => {
            const name = Object.assign(document.createElement('span'), { className: 'prisoner_name', textContent: 'Sample B' });
            card.append(name, Object.assign(document.createElement('small'), { textContent: 'Other details' }));
        });
        await expect(action).toBeHidden();
        await panel.locator('.mwp-line button[aria-expanded]').tap();
        await expect(action).toBeVisible();
        await expect(panel.locator('.prisoner_name')).toHaveCSS('order', '2');
        await expect(panel.locator('small')).toBeHidden();
        await action.focus();
        await page.keyboard.press('Enter');
        expect(await page.evaluate(() => window.__nativeActions)).toBe(1);
        await page.selectOption('#mw-layout', 'native');
        expect(await action.evaluate((node, source) => node === source, native)).toBe(true);
        await expect(panel.locator('[data-mwp-field]')).toHaveCount(0);
    });
});

test('each patient gets credit for a selected vehicle only once across individual and combined suggestions', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('lssr2:game.test:feature.vehicleSuggestion', 'true'));
    await page.goto('https://game.test/missions/1?kind=own&vehicleTable&lang=en&patients=3');
    await page.selectOption('#mw-layout', 'sim');
    await page.getByRole('tab', { name: /^People/u }).click();
    const panel = page.locator('.mw-live[data-panel=patients]');
    await page.locator('#mission-form input.vehicle_checkbox').evaluateAll(boxes => {
        for (const box of boxes) {
            box.setAttribute('vehicle_type_id', '29');
            box.closest('tr')!.setAttribute('vehicle_type', 'NEF');
        }
    });
    const alerts = panel.locator('.mission_patient .alert-danger');
    await alerts.last().evaluate(node => { node.textContent = 'We need: NEF'; });
    const selected = page.locator('#mission-form input.vehicle_checkbox:checked');
    const single = panel.locator('[data-scope=single]:visible');
    await page.locator('#mission-form input.vehicle_checkbox:enabled').first().evaluate(box => (box as HTMLInputElement).click());
    await expect(selected).toHaveCount(1);
    await single.first().click();
    await single.first().click();
    await expect(selected).toHaveCount(1);
    await single.last().click();
    await expect(selected).toHaveCount(2);
    await panel.locator('[data-scope=all]').click();
    await single.last().click();
    await expect(selected).toHaveCount(2);
    await selected.evaluateAll(boxes => boxes.forEach(box => (box as HTMLInputElement).click()));
    await single.first().click();
    await single.last().click();
    await expect(selected).toHaveCount(2);
    // When the first patient no longer needs a vehicle, their selection is available again.
    await alerts.first().evaluate(node => node.remove());
    await selected.last().evaluate(box => (box as HTMLInputElement).click());
    await single.last().click();
    await expect(selected).toHaveCount(1);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

import type { Page } from '@playwright/test';
import { fulfillFixture } from './read-fixture.ts';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { defaultSkin, skinOf, skins, skinTokens } from '../src/v2/modules/skins/tokens.ts';

// Skins (#157) on the synthetic overview: the contract, the default, the choice in the Skins tab and the game theme.
const drkBars = {
    drk: 'rgb(230, 0, 5)',
    bereitschaften: 'rgb(124, 124, 124)',
    wasserwacht: 'rgb(0, 45, 85)',
    bergwacht: 'rgb(0, 120, 75)',
};
const drkSkins = Object.keys(drkBars);
let script: string;

test.beforeAll(async () => {
    script = await buildV2();
});

test.beforeEach(async ({ context, page }) => {
    await context.route('https://game.test/**', route => {
        const { pathname } = new URL(route.request().url());
        return fulfillFixture(route, pathname, { '/': 'overview.html', '/missions/1': 'mission.html' });
    });
    await context.addInitScript(source => {
        window.unsafeWindow = window;
        new Function(source)();
    }, script);
    await page.setViewportSize({ width: 1440, height: 860 });
});

/** A token's value as the browser resolves it for a background, to compare with computed colours. */
const resolved = (page: Page, token: string) => page.evaluate(name => {
    const probe = document.body.appendChild(document.createElement('i'));
    probe.style.background = `var(--lssr-${name})`;
    const value = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return value;
}, token);
const background = (page: Page, selector: string) => page.locator(selector).first().evaluate(node => getComputedStyle(node).backgroundColor);

test('every skin supplies every token in light and dark, and unknown ids fall back to the default', () => {
    expect(skins.map(skin => skin.id)).toEqual(['game', 'sim', ...drkSkins]);
    for (const skin of skins) {
        for (const set of [skin.light, skin.dark]) {
            expect(Object.keys(set).sort()).toEqual([...skinTokens].sort());
            for (const value of Object.values(set)) expect(value).toMatch(/\S/u);
        }
    }
    expect(defaultSkin).toBe('sim');
    expect(skinOf('game')).toBe('game');
    expect(skinOf('emoji')).toBe('sim');
    expect(skinOf(undefined)).toBe('sim');
});

test('SimModus state shapes follow the native mission class even in forced colours', async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 800 });
    for (const theme of ['light', 'dark']) {
        await page.goto('https://game.test/?lang=en&theme=' + theme);
        const row = page.locator('.missionSideBarEntry > .panel').first();
        await expect(row).toHaveCSS('display', 'grid');
        await page.emulateMedia({ forcedColors: 'none' });
        await page.getByRole('button', { name: 'LSSR' }).click();
        await page.getByRole('tab', { name: 'Mission list & chat' }).click();
        await page.getByRole('radio', { name: 'Coloured bar' }).check();
        const content = () => row.evaluate(node => getComputedStyle(node, '::before').content);
        expect(await content()).toBe('none');
        await expect(row).toHaveCSS('box-shadow', /inset/u);
        await expect(row).toHaveCSS('padding-left', '10px');
        await page.emulateMedia({ forcedColors: 'active' });
        expect(await content()).toBe('""');
        await page.emulateMedia({ forcedColors: 'none' });
        await page.getByRole('radio', { name: 'Icon', exact: true }).check();
        expect(await content()).toBe('""');
        await expect(row).toHaveCSS('box-shadow', 'none');
        await expect(row).toHaveCSS('padding-left', '18px');
        await page.getByRole('radio', { name: 'Both', exact: true }).check();
        await expect(row).toHaveCSS('box-shadow', /inset/u);
        await expect(row).toHaveCSS('padding-left', '22px');
        for (const forcedColors of ['none', 'active'] as const) {
            await page.emulateMedia({ forcedColors });
            const shapes = await row.evaluate(node => {
                let previous = 'red';
                return ['yellow', 'green', 'unknown', 'red'].map(state => {
                    node.classList.replace('mission_panel_' + previous, 'mission_panel_' + state);
                    previous = state;
                    const style = getComputedStyle(node, '::before');
                    return [style.content, style.borderLeftWidth, style.clipPath, style.borderRadius];
                });
            });
            expect(shapes).toEqual([
                ['""', '5px', 'none', '0px'],
                ['""', '5px', 'none', '50%'],
                ['none', '0px', 'none', '0px'],
                ['""', '5px', expect.stringMatching(/^polygon/u), '0px'],
            ]);
        }
    }
});

test('forced colours keep the alarm icon visible and the native name available on focus', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await page.goto('https://game.test/?lang=en');
    await page.locator('.missionSideBarEntry .panel-heading').first().evaluate(head => {
        head.innerHTML = '<a class="mission-alarm-button" href="#">Alarm</a>';
    });
    const alarm = page.getByRole('link', { name: 'Alarm', exact: true });
    await alarm.focus();
    await expect(alarm).toHaveCSS('font-size', '0px');
    expect(await alarm.evaluate(node => getComputedStyle(node, '::before').backgroundColor))
        .toBe(await alarm.evaluate(node => getComputedStyle(node.parentElement!).color));
});

test('native FMS digits remain visible when vehicle status changes in forced colours', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await page.goto('https://game.test/?lang=en&stations&radioMessages');
    await expect(page.locator('body')).toHaveAttribute('data-lssr-skin', 'sim');
    for (const selector of ['#building_list_11', '#radio_messages']) {
        const digit = page.locator(selector + ' .building_list_fms').first();
        await expect(digit).toBeVisible();
        await digit.evaluate(node => {
            node.setAttribute('class', 'building_list_fms building_list_fms_4');
            node.textContent = '4';
        });
        await expect(digit).toHaveText('4');
        await expect(digit).toBeVisible();
    }
});

test('SimModus is the default and brings the SimModus list; the game skin restores the game\'s list', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    const body = page.locator('body');
    await expect(body).toHaveAttribute('data-lssr-skin', 'sim');
    expect(await background(page, 'body')).toBe(await resolved(page, 'page'));
    // The SimModus list keeps the game's order and adds tools, totals and a state stripe.
    const list = page.locator('#missions_outer');
    await expect(list.locator('.lssr-list-group')).toHaveCount(0);
    const sort = await list.locator('.lssr-list-tools #missions-sortable-select').elementHandle();
    await sort.selectOption({ label: 'Newest' });
    await expect(list.locator('.lssr-list-tools #search_input_field_missions')).toHaveCount(1);
    await expect(list.locator('.lssr-list-foot')).toContainText('1 mission');
    const row = list.locator('.missionSideBarEntry > .panel').first();
    expect(await row.evaluate(node => getComputedStyle(node).display)).toBe('grid');
    await page.addStyleTag({ content: '.mission_panel_red { border-left: 5px solid red !important; }' });
    await expect(row).toHaveCSS('border-left-width', '0px');
    await expect(row).toHaveCSS('box-shadow', `${await resolved(page, 'error')} 4px 0px 0px 0px inset`);

    await page.getByRole('button', { name: 'LSSR' }).click();
    const window = page.getByRole('dialog', { name: 'LSS-Redesign' });
    await window.getByRole('tab', { name: 'Skins' }).click();
    await expect(window.getByRole('radio', { name: /SimModus/u })).toBeChecked();
    const tools = await list.locator('.lssr-list-tools').elementHandle();
    for (const id of drkSkins) {
        await window.locator(`#lssr-skin-${id}`).check();
        await expect(body).toHaveAttribute('data-lssr-skin', id);
        await expect(row).toHaveCSS('display', 'grid');
        expect(await tools.evaluate(node => node.isConnected), id).toBe(true);
        await expect(list.locator('.lssr-list-tools #missions-sortable-select')).toHaveValue('Newest');
    }
    await window.getByRole('radio', { name: /Game/u }).check();
    await expect(window.getByRole('status').first()).toHaveText('Skin "Game" applied.');
    await expect(body).toHaveAttribute('data-lssr-skin', 'game');
    // The list's own parts go, and the moved nodes are back in the game's places.
    await expect(list.locator('.lssr-list-group, .lssr-list-tools, .lssr-list-foot')).toHaveCount(0);
    await expect(list.locator('#mission-filters-block > #search_input_field_missions')).toHaveCount(1);
    expect(await sort.evaluate(node => node === document.querySelector('#mission-filters-block #missions-sortable-select'))).toBe(true);
    await expect(list.locator('#missions-sortable-select')).toHaveValue('Newest');
    expect(await row.evaluate(node => getComputedStyle(node).display)).toBe('block');
    await expect(row).toHaveCSS('border-left-width', '5px');
    // Our own parts follow the game skin's tokens.
    expect(await background(page, '#lssr-window')).toBe('rgb(255, 255, 255)');

    await page.reload();
    await expect(body).toHaveAttribute('data-lssr-skin', 'game');
    await expect(list.locator('.lssr-list-group')).toHaveCount(0);
});

for (const theme of ['light', 'dark']) {
    test(`an open mission follows each DRK skin and keeps its type details in ${theme} mode`, async ({ page }) => {
        await page.goto(`https://game.test/?lang=en&theme=${theme}`);
        await page.evaluate(theme => {
            const box = document.createElement('div');
            box.id = 'lightbox_box';
            const frame = document.createElement('iframe');
            frame.title = 'Mission';
            frame.src = `/missions/1?kind=own&lang=en&missionType=1&unitTables&theme=${theme}`;
            box.append(frame);
            document.body.append(box);
        }, theme);
        const mission = page.frameLocator('iframe[title="Mission"]');
        const details = mission.locator('.lssr-type-details');
        await expect(details).toBeAttached();
        await page.getByRole('button', { name: 'LSSR' }).click();
        await page.getByRole('tab', { name: 'Skins' }).click();
        for (const [id, band] of Object.entries(drkBars)) {
            await page.locator(`#lssr-skin-${id}`).check();
            await expect(mission.locator('body')).toHaveAttribute('data-lssr-skin', id);
            const bar = mission.locator('.lssr-frame-bar');
            const fill = id === 'bereitschaften' ? await resolved(page, 'surface-2') : band;
            await expect(bar).toHaveCSS('background-color', fill);
            if (id === 'bereitschaften') await expect(bar).toHaveCSS('border-bottom-color', band);
            for (const selector of ['#building_panel_heading', '#chat_panel_heading', '#radio_panel_heading', '#missions-panel-main']) {
                await expect(page.locator(selector)).toHaveCSS('background-color', fill);
            }
            await expect(mission.locator('body')).toHaveCSS('background-color', await resolved(page, 'surface'));
            await expect(mission.locator('#mission_vehicle_driving th img').first()).toHaveCSS('background-color', 'rgb(255, 255, 255)');
            await expect(details).toBeAttached();
        }
        await page.locator('#lssr-skin-game').check();
        await expect(details).not.toBeAttached();
    });
}

test('SimModus counts the US patient total and follows native text updates (#113)', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    const row = page.locator('.missionSideBarEntry > .panel').first();
    const foot = page.locator('.lssr-list-foot');
    await expect(foot).toContainText('0 patients');
    await row.locator('.panel-body').evaluate(body => {
        body.insertAdjacentHTML('beforeend', '<div id="mission_patients_sample">15 Patient - 7 Untreated patients</div>');
    });
    const holder = row.locator('#mission_patients_sample');
    await expect(row).toHaveAttribute('data-lssr-patients', '15');
    await expect(foot).toContainText('15 patients');
    await holder.evaluate(node => { (node.firstChild as Text).data = '12 Patients - 4 Untreated patients'; });
    await expect(foot).toContainText('12 patients');
    await holder.evaluate(node => { node.innerHTML = '<div id="mission_patient_summary_sample"><strong>3 Patients</strong></div>'; });
    await expect(foot).toContainText('3 patients');
    await holder.evaluate(node => { node.innerHTML = '<div id="patient_sample">2 Patients requested transport</div>'; });
    await expect(foot).toContainText('1 patient');
    await holder.evaluate(node => { node.textContent = '4 Untreated patients'; });
    await expect(row).not.toHaveAttribute('data-lssr-patients');
    await expect(foot).toContainText('0 patients');
});

test('SimModus follows the native mission order across state changes and sorting', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    const sort = page.locator('.lssr-list-tools #missions-sortable-select');
    await sort.evaluate(select => {
        const body = document.getElementById('missions-panel-body')!;
        const rows = ['finishing', 'unattended', 'attended'].map((state, index) => {
            const row = body.querySelector('.missionSideBarEntry')!.cloneNode(false);
            (row as HTMLElement).dataset.missionStateFilter = state;
            const panel = row.appendChild(document.createElement('div'));
            panel.className = 'panel';
            panel.textContent = String(index);
            return row;
        });
        const list = document.createElement('div');
        list.id = 'mission_list';
        list.append(...rows);
        body.querySelector('.missionSideBarEntry')!.replaceWith(list);
        // Stand in for the game's own sort handler.
        select.addEventListener('change', () => list.replaceChildren(...rows.slice().reverse()));
    });
    const rows = page.locator('#missions-panel-body .missionSideBarEntry');
    // CSS order can differ from DOM order.
    const visibleOrder = () => rows.evaluateAll(nodes => nodes
        .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)
        .map(node => node.textContent));
    expect(await visibleOrder()).toEqual(['0', '1', '2']);
    await rows.nth(1).evaluate(node => { node.dataset.missionStateFilter = 'finishing'; });
    expect(await visibleOrder()).toEqual(['0', '1', '2']);
    await sort.selectOption({ label: 'Newest' });
    expect(await visibleOrder()).toEqual(['2', '1', '0']);
});

test('the panel heads and the mission type tabs have the same shape in every skin', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    const heads = () => page.evaluate(() => ['chat', 'radio'].map(id => {
        const node = document.getElementById(`${id}_panel_heading`)!;
        const range = document.createRange();
        range.selectNodeContents(node);
        const head = node.getBoundingClientRect(), text = range.getClientRects()[0];
        return { height: Math.round(head.height), offset: Math.abs(text.top + text.height / 2 - (head.top + head.height / 2)) };
    }));
    await page.getByRole('button', { name: 'LSSR' }).click();
    const window = page.getByRole('dialog', { name: 'LSS-Redesign' });
    await window.getByRole('tab', { name: 'Skins' }).click();
    for (const { id: skin } of skins) {
        await window.locator(`#lssr-skin-${skin}`).check();
        await expect(page.locator('body')).toHaveAttribute('data-lssr-skin', skin);
        for (const { height, offset } of await heads()) {
            expect(height, skin).toBe(39);
            expect(offset, skin).toBeLessThan(2);
        }
        // The mission types are one underlined tab row: a shown type is selected, a hidden one is not filled.
        const row = page.locator('#missions-panel-main');
        expect(await row.evaluate(node => Math.round(node.getBoundingClientRect().height)), skin).toBe(39);
        const tab = row.locator('.mission_selection').first();
        expect(await tab.evaluate(node => getComputedStyle(node).borderBottomWidth), skin).toBe('2px');
        expect(await tab.evaluate(node => getComputedStyle(node).borderRadius), skin).toBe('0px');
        // As in the game, a tab shows its icon and count, not its name (that stays its accessible name).
        expect(await tab.evaluate(node => getComputedStyle(node, '::before').content), skin).toBe('none');
        // The stations' type filters are tab-look toggles of one height, with "Show all" in the middle of their row.
        const centres = await page.locator('#btn-group-building-select > *').evaluateAll(nodes => nodes.map(node => {
            const box = node.getBoundingClientRect();
            return box.top + box.height / 2;
        }));
        expect(Math.max(...centres) - Math.min(...centres), skin).toBeLessThanOrEqual(1);
        const filter = page.locator('#btn-group-building-select > .building_selection').first();
        expect(await filter.evaluate(node => getComputedStyle(node).borderBottomWidth), skin).toBe('2px');
    }
});

for (const theme of ['light', 'dark'] as const) {
    test(`restyled skins follow the game's ${theme} theme and pass axe in the Skins tab`, async ({ page }) => {
        await page.goto(`https://game.test/?lang=en&theme=${theme}`);
        const body = page.locator('body');
        await expect(body).toHaveClass(theme === 'dark' ? /\bdark\b/u : /\bbright\b/u);
        await page.getByRole('button', { name: 'LSSR' }).click();
        await page.getByRole('dialog', { name: 'LSS-Redesign' }).getByRole('tab', { name: 'Skins' }).click();
        for (const skin of skins.filter(skin => skin.restyle)) {
            await page.locator(`#lssr-skin-${skin.id}`).check();
            await expect(page.locator('#missions_outer .lssr-list-tools #search_input_field_missions')).toHaveCount(1);
            await expect(page.locator('#missions_outer .lssr-list-foot')).toContainText('1 mission');
            await expect(page.locator('.missionSideBarEntry > .panel').first()).toHaveCSS('display', 'grid');
            const surface = await body.evaluate(node => getComputedStyle(node).getPropertyValue('--lssr-surface').trim());
            expect(surface, skin.id).toBe(skin[theme].surface);
            expect(await background(page, '#lssr-window')).toBe(await resolved(page, 'surface'));
            const results = await new AxeBuilder({ page }).include('#lssr-window').analyze();
            expect(results.violations.map(violation => violation.id), skin.id).toEqual([]);
        }
        await page.reload();
        await expect(body).toHaveAttribute('data-lssr-skin', 'bergwacht');
        await expect(page.locator('#missions_outer .lssr-list-tools')).toBeVisible();
    });
}

test('a press on a native control in the SimModus list still reaches the game once', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    await expect(page.locator('#missions_outer .lssr-list-tools')).toBeVisible();
    await page.getByRole('button', { name: 'Native mission control' }).click();
    expect(await page.evaluate(() => window.__nativeActions)).toBe(1);
});

test('a wrapped station header keeps both creation links together at laptop width', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 690 });
    await page.goto('https://game.test/?lang=de');
    const head = page.locator('#building_panel_heading');
    await page.addStyleTag({ content: '.btn-group::before, .btn-group::after { display: table; content: " "; }' });
    await head.evaluate(node => {
        node.classList.add('panel-heading', 'big_map_window_head');
        node.innerHTML = `<div id="building-list-header-title">Gebäude</div>
            <div id="building-list-header-buttons" class="btn-group header-is-wrapped" style="order:3">
                <a class="btn btn-xs btn-default" href="#new">Neues Gebäude bauen</a>
                <a class="btn btn-xs btn-default" href="#poi">Neuen POI platzieren</a>
            </div>
            <div id="building-list-header-search" class="flex-row"><input class="search-station-input" aria-label="Suche"></div>`;
    });
    await page.locator('#lssr-desktop .lssr-edit').click();
    const grip = page.locator('.lssr-stack[data-active=buildings] > .lssr-handle');
    await expect.poll(async () => {
        const handle = (await grip.boundingBox())!;
        const title = (await head.locator('#building-list-header-title').boundingBox())!;
        return Math.abs(handle.y + handle.height / 2 - title.y - title.height / 2);
    }).toBeLessThan(2);
    const links = head.locator('a');
    // Keep the controls together even when wider font metrics require two-line labels.
    for (const spacing of ['normal', '1px']) {
        await head.locator('#building-list-header-buttons').evaluate((node, value) => {
            node.style.letterSpacing = value;
        }, spacing);
        const [building, poi] = await links.evaluateAll(nodes => nodes.map(node => {
            const { top, height } = node.getBoundingClientRect();
            return { top, height, clipped: node.scrollWidth > node.clientWidth };
        }));
        expect(poi.top).toBe(building.top);
        const handle = (await grip.boundingBox())!;
        expect(building.top).toBeGreaterThanOrEqual(handle.y + handle.height);
        for (const link of [building, poi]) {
            expect(link.height).toBeGreaterThanOrEqual(24);
            expect(link.clipped).toBe(false);
        }
    }
});

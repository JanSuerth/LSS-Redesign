import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mjs';
import { defaultSkin, skinOf, skins, skinTokens } from '../src/v2/modules/skins/tokens.js';

// Skins (#157) on the synthetic overview: the contract, the default, the choice in the Redesign tab and the game theme.
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
let script;

test.beforeAll(async () => {
    script = await buildV2();
});

test.beforeEach(async ({ context, page }) => {
    await context.route('https://game.test/**', route => {
        const { pathname } = new URL(route.request().url());
        const files = { '/': ['tests/fixtures/overview.html', 'text/html'],
            '/fixture/native.js': ['tests/fixtures/native.js', 'application/javascript'],
            '/fixture/native.css': ['tests/fixtures/native.css', 'text/css'] };
        const file = files[pathname];
        return file ? route.fulfill({ body: read(file[0]), contentType: file[1] }) : route.fulfill({ status: 404 });
    });
    await context.addInitScript(source => {
        window.unsafeWindow = window;
        new Function(source)();
    }, script);
    await page.setViewportSize({ width: 1440, height: 860 });
});

/** A token's value as the browser resolves it for a background, to compare with computed colours. */
const resolved = (page, token) => page.evaluate(name => {
    const probe = document.body.appendChild(document.createElement('i'));
    probe.style.background = `var(--lssr-${name})`;
    const value = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return value;
}, token);
const background = (page, selector) => page.locator(selector).first().evaluate(node => getComputedStyle(node).backgroundColor);

test('every skin supplies every token in light and dark, and unknown ids fall back to the default', () => {
    expect(skins.map(skin => skin.id)).toEqual(['game', 'sim']);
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

test('SimModus is the default and brings the SimModus list; the game skin restores the game\'s list', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    const body = page.locator('body');
    await expect(body).toHaveAttribute('data-lssr-skin', 'sim');
    expect(await background(page, 'body')).toBe(await resolved(page, 'page'));
    // The SimModus list: one heading per state, the tools row, the footer, and rows with the state stripe.
    const list = page.locator('#missions_outer');
    await expect(list.locator('.lssr-list-group')).toHaveCount(3);
    await expect(list.locator('.lssr-list-tools #search_input_field_missions')).toHaveCount(1);
    await expect(list.locator('.lssr-list-foot')).toContainText('1 mission');
    const row = list.locator('.missionSideBarEntry > .panel').first();
    expect(await row.evaluate(node => getComputedStyle(node).display)).toBe('grid');
    expect(await row.evaluate(node => getComputedStyle(node).boxShadow)).toContain('inset');

    await page.getByRole('button', { name: 'LSSR' }).click();
    const window = page.getByRole('dialog', { name: 'LSS-Redesign' });
    await window.getByRole('tab', { name: 'Redesign' }).click();
    await expect(window.getByRole('radio', { name: /SimModus/u })).toBeChecked();
    await window.getByRole('radio', { name: /Game/u }).check();
    await expect(window.getByRole('status').first()).toHaveText('Skin "Game" applied.');
    await expect(body).toHaveAttribute('data-lssr-skin', 'game');
    // The list's own parts go, and the moved nodes are back in the game's places.
    await expect(list.locator('.lssr-list-group, .lssr-list-tools, .lssr-list-foot')).toHaveCount(0);
    await expect(list.locator('#mission-filters-block > #search_input_field_missions')).toHaveCount(1);
    expect(await row.evaluate(node => getComputedStyle(node).display)).toBe('block');
    // Our own parts follow the game skin's tokens.
    expect(await background(page, '#lssr-window')).toBe('rgb(255, 255, 255)');

    await page.reload();
    await expect(body).toHaveAttribute('data-lssr-skin', 'game');
    await expect(list.locator('.lssr-list-group')).toHaveCount(0);
});

test('the panel heads and the mission type tabs have the same shape in every skin', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    const heads = () => page.evaluate(() => ['chat', 'radio'].map(id => {
        const node = document.getElementById(`${id}_panel_heading`);
        const range = document.createRange();
        range.selectNodeContents(node);
        const head = node.getBoundingClientRect(), text = range.getClientRects()[0];
        return { height: Math.round(head.height), offset: Math.abs(text.top + text.height / 2 - (head.top + head.height / 2)) };
    }));
    for (const skin of ['sim', 'game']) {
        if (skin === 'game') {
            await page.getByRole('button', { name: 'LSSR' }).click();
            const window = page.getByRole('dialog', { name: 'LSS-Redesign' });
            await window.getByRole('tab', { name: 'Redesign' }).click();
            await window.getByRole('radio', { name: /Game/u }).check();
            await expect(page.locator('body')).toHaveAttribute('data-lssr-skin', 'game');
        }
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

test('the skin follows the game\'s dark theme, and the Redesign tab passes axe in both themes', async ({ page }) => {
    for (const theme of ['light', 'dark']) {
        await page.goto(`https://game.test/?lang=en&theme=${theme}`);
        await expect(page.locator('body')).toHaveClass(theme === 'dark' ? /\bdark\b/u : /\bbright\b/u);
        const expected = await page.evaluate(([light, dark]) => {
            const probe = document.body.appendChild(document.createElement('i'));
            probe.style.background = document.body.classList.contains('dark') ? dark : light;
            const value = getComputedStyle(probe).backgroundColor;
            probe.remove();
            return value;
        }, [skins[1].light.surface, skins[1].dark.surface]);
        expect(await resolved(page, 'surface')).toBe(expected);
        await page.getByRole('button', { name: 'LSSR' }).click();
        await page.getByRole('dialog', { name: 'LSS-Redesign' }).getByRole('tab', { name: 'Redesign' }).click();
        const results = await new AxeBuilder({ page }).include('#lssr-window').analyze();
        expect(results.violations.map(violation => violation.id), theme).toEqual([]);
    }
});

test('a press on a native control in the SimModus list still reaches the game once', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    await expect(page.locator('#missions_outer .lssr-list-group')).toHaveCount(3);
    await page.getByRole('button', { name: 'Native mission control' }).click();
    expect(await page.evaluate(() => window.__nativeActions)).toBe(1);
});

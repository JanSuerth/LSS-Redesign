import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { trackTemplate } from '../src/v2/modules/mission-window/tree.ts';
import { fulfillFixture } from './read-fixture.ts';

test.beforeEach(async ({ context }) => {
    await context.route('https://game.test/**', route =>
        fulfillFixture(route, new URL(route.request().url()).pathname, { '/missions/1': 'mission.html' }));
    await context.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, await buildV2());
});

test('SimModus AAO filters track availability without replacing native buttons', async ({ page }) => {
    await page.goto('https://game.test/missions/1?kind=own&lang=de&aaoGrid&vehicleTable&gameFrame');
    const first = page.locator('#mission_aao_no_category .aao_btn').first();
    const original = await first.elementHandle();
    await page.selectOption('#mw-layout', 'sim');
    const rules = page.locator('.mw-live[data-panel=aao]');
    const match = rules.getByRole('radio', { name: 'Passend' });
    const all = rules.getByRole('radio', { name: 'Alle' });
    await expect(match).toBeChecked();
    await expect(rules.locator('label small')).toHaveText(['11', '18']);
    await expect(rules.locator('.aao_btn:visible')).toHaveCount(11);
    await first.locator('.label').evaluate(mark => mark.setAttribute('class', 'label label-danger'));
    await expect(rules.locator('label small')).toHaveText(['10', '18']);
    await expect(first).toBeHidden();
    await all.check();
    await expect(rules.locator('.aao_btn:visible')).toHaveCount(18);
    const search = rules.locator('input[type=search]');
    await search.fill('specialist');
    const hotkey = rules.locator('[accesskey=k]');
    await expect(hotkey).toBeVisible();
    await match.check();
    await expect(rules.locator('.mw-aao-empty')).toBeVisible();
    await all.check();
    await expect(rules.locator('.mw-aao-empty')).toBeHidden();
    await search.fill('');
    await rules.getByRole('button', { name: /^\+\d+ weitere$/ }).click();
    await expect(rules).toHaveAttribute('data-mw-expanded');
    await rules.getByRole('button', { name: 'Erste Zeile anzeigen' }).click();
    await expect(rules).not.toHaveAttribute('data-mw-expanded');
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    await hotkey.click();
    expect(await page.evaluate(() => window.__nativeActions)).toBe(1);
    await page.selectOption('#mw-layout', 'native');
    expect(await first.evaluate((node, source) => node === source, original)).toBe(true);
    await expect(rules.locator('[data-filter=match]')).toHaveAttribute('type', 'checkbox');
});

test('compact AAO adapts the overflow count to available width, matching rules and searches', async ({ page }) => {
    await page.setViewportSize({ width: 828, height: 720 });
    await page.goto('https://game.test/missions/1?kind=own&lang=de&aaoGrid&vehicleTable&gameFrame&theme=dark&patients=16');
    await page.selectOption('#mw-layout', 'sim');
    const rules = page.locator('.mw-live[data-panel=aao]');
    const group = rules.locator('#mission-aao-group');
    const more = rules.locator('button[aria-controls="mission-aao-group"]');
    const missing = () => group.evaluate(strip => {
        const { left, right } = strip.getBoundingClientRect();
        return [...strip.querySelectorAll('.aao_btn')].filter(button => {
            const box = button.getBoundingClientRect();
            return box.width && (box.left < left - .5 || box.right > right + .5);
        }).length;
    });
    await expect(more).toHaveText(/^\+\d+ weitere$/);
    await expect(more).toHaveText('+' + await missing() + ' weitere');
    const matching = await missing();
    await rules.locator('[data-filter=all]').check();
    await expect(rules.locator('.aao_btn:visible')).toHaveCount(18);
    expect(await missing()).toBeGreaterThan(matching);
    await expect(more).toHaveText('+' + await missing() + ' weitere');
    const panel = page.locator('.mw-panel[data-panel=aao]');
    const height = () => panel.evaluate(node => node.clientHeight);
    const folded = await height();
    await more.press('Enter');
    await expect(more).toHaveAttribute('aria-expanded', 'true');
    await expect(more).toHaveText('Erste Zeile anzeigen');
    await expect.poll(missing).toBe(0);
    await expect.poll(height).toBeGreaterThan(folded);
    expect(await height()).toBeLessThanOrEqual(216);
    await expect(rules.locator('[accesskey=k]')).toBeInViewport({ ratio: 1 });
    await more.press('Space');
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await expect.poll(height).toBe(folded);
    const narrow = await missing();
    await page.setViewportSize({ width: 1680, height: 880 });
    await expect.poll(missing).toBeLessThan(narrow);
    await expect(more).toHaveText('+' + await missing() + ' weitere');
    const search = rules.locator('[data-filter=search]');
    await search.fill('specialist');
    await expect(more).toBeHidden();
    await expect(rules.locator('[accesskey=k]')).toBeInViewport({ ratio: 1 });
    await search.clear();
    await expect(more).toHaveText(/^\+\d+ weitere$/);
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await rules.locator('[data-filter=match]').check();
    await expect(more).toBeHidden();
    await expect(rules.locator('.aao_btn:visible')).toHaveCount(11);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('compact AAO counts clipped rules in the active native category and preserves focus and actions', async ({ page }) => {
    await page.setViewportSize({ width: 828, height: 720 });
    await page.goto('https://game.test/missions/1?kind=own&lang=en&aaoCategories&vehicleTable');
    await page.selectOption('#mw-layout', 'sim');
    const group = page.locator('#mission-aao-group');
    const more = page.locator('button[aria-controls="mission-aao-group"]');
    const rules = group.locator('.tab-pane.active .aao_btn');
    await expect(more).toHaveText(/^\+\d+ more$/);
    await expect(more).toHaveAccessibleDescription('Show all dispatch rules');
    const clipped = await rules.evaluateAll(nodes => nodes.filter(button =>
        button.getBoundingClientRect().right > button.closest('.row')!.getBoundingClientRect().right + .5).length);
    expect(clipped).toBeGreaterThan(0);
    await expect(more).toHaveText('+' + clipped + ' more');
    await rules.last().focus();
    await expect(rules.last()).toBeInViewport({ ratio: 1 });
    await rules.last().press('Enter');
    expect(await page.evaluate(() => window.__nativeActions)).toBe(1);
    await group.locator('.tab-pane').evaluateAll(tabs => {
        tabs[0].classList.remove('active', 'in');
        tabs[1].classList.add('active', 'in');
    });
    await expect(more).toBeHidden();
});

test('expanding compact AAO preserves a manually sized row', async ({ page }) => {
    await page.setViewportSize({ width: 828, height: 720 });
    await page.goto('https://game.test/missions/1?kind=own&lang=en&aaoGrid&vehicleTable');
    await page.selectOption('#mw-layout', 'sim');
    const panel = page.locator('.mw-panel[data-panel=aao]');
    const template = trackTemplate({
        kind: 'column', sizes: ['auto', '108px', '1fr'], children: [
            { kind: 'row', children: [{ kind: 'panel', panel: 'dispatch', simMode: true }] },
            { kind: 'panel', panel: 'aao', view: 'compact', simMode: true },
            { kind: 'panel', panel: 'vehicles', simMode: true },
        ],
    });
    await panel.evaluate((node, value) => node.parentElement!.style.gridTemplateRows = value, template);
    await expect(panel).toHaveCSS('height', '108px');
    await panel.getByRole('button', { name: /^\+\d+ more$/ }).click();
    await expect(panel.locator('.mw-live')).toHaveAttribute('data-mw-expanded');
    await expect(panel).toHaveCSS('height', '108px');
    await panel.locator('[data-filter=all]').check();
    await expect(panel.locator('[accesskey=k]')).toBeVisible();
    await panel.locator('[accesskey=k]').focus();
    await expect(panel.locator('[accesskey=k]')).toBeFocused();
    await expect(panel.locator('[accesskey=k]')).toBeInViewport({ ratio: 1 });
});

test('SimModus waits only for the first AAO availability pass and keeps the vehicle list in place', async ({ page }) => {
    await page.setViewportSize({ width: 828, height: 720 });
    await page.goto('https://game.test/missions/1?kind=own&lang=de&aaoGrid&aaoPending&vehicleTable&theme=dark');
    const original = await page.locator('.aao_btn[accesskey=k]').elementHandle();
    await page.selectOption('#mw-layout', 'sim');
    const rules = page.locator('.mw-live[data-panel=aao]');
    const filters = rules.locator('.mw-filters');
    const status = rules.getByRole('status');
    await expect(filters).toHaveAttribute('aria-busy', 'true');
    await expect(status).toHaveText('Verfügbarkeit der AAO wird geprüft …');
    await expect(status).toBeInViewport();
    await expect(filters.locator('input[type=search]')).toBeDisabled();
    await expect(filters.locator('small:visible')).toHaveCount(0);
    const fleet = page.locator('.mw-panel[data-panel=vehicles]');
    const before = await fleet.boundingBox();
    await rules.locator('.aao_btn').evaluateAll(nodes => {
        for (const node of nodes) {
            const ready = node.getAttribute('data-fixture-available') === 'true';
            if (!ready) continue; // Permanently grey rules must not block available ones.
            node.querySelector('.label')!.className = 'label label-success';
        }
    });
    await expect(filters).not.toHaveAttribute('aria-busy', { timeout: 2000 });
    await expect(filters.locator('input[type=search]')).toBeEnabled();
    await expect(filters.locator('small:visible')).toHaveText(['11', '18']);
    expect(await fleet.boundingBox()).toEqual(before);
    await rules.locator('.aao_btn').first().evaluate(node => node.classList.add('aao_btn-disabled'));
    await expect(filters.locator('small:visible')).toHaveText(['10', '18']);
    await expect(filters).not.toHaveAttribute('aria-busy');
    await page.selectOption('#mw-layout', 'native');
    expect(await original!.evaluate(node => node.isConnected && !node.hasAttribute('data-mw-filtered'))).toBe(true);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('a permanently grey label releases AAO search after five seconds', async ({ page }) => {
    await page.clock.install();
    await page.goto('https://game.test/missions/1?kind=own&lang=en&aaoGrid&aaoPending&vehicleTable');
    await page.selectOption('#mw-layout', 'sim');
    const filters = page.locator('.mw-live[data-panel=aao] .mw-filters');
    await expect(filters).toHaveAttribute('aria-busy', 'true');
    await page.clock.fastForward(5100);
    await expect(filters).not.toHaveAttribute('aria-busy');
    await expect(filters.locator('input[type=search]')).toBeEnabled();
    await filters.locator('[data-filter=all]').check();
    await expect(page.locator('.aao_btn:visible')).toHaveCount(18);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('SimModus restores the filter and native category across missions without clicking a game control', async ({ page }) => {
    const url = 'https://game.test/missions/1?kind=own&lang=de&aaoCategories&vehicleTable';
    await page.goto(url);
    await page.selectOption('#mw-layout', 'sim');
    const rules = page.locator('.mw-live[data-panel=aao]');
    const all = rules.locator('[data-filter=all]');
    const tabs = rules.locator('.nav-tabs li');
    const panes = rules.locator('.tab-pane');
    await all.check();
    await rules.locator('input[type=search]').fill('No matches');
    // Simulate the game's Bootstrap tab activation without dispatching a synthetic click.
    await tabs.evaluateAll(items => items.forEach((item, index) => item.classList.toggle('active', index === 1)));
    await panes.evaluateAll(items => items.forEach((item, index) => {
        item.classList.toggle('active', index === 1);
        item.classList.toggle('in', index === 1);
    }));
    await page.goto(url + '&theme=dark');
    await expect(all).toBeChecked();
    await expect(rules.locator('input[type=search]')).toHaveValue('');
    await expect(tabs.nth(1)).toHaveClass(/active/);
    await expect(panes.nth(1)).toHaveClass(/active/);
    await expect(panes.first()).not.toHaveClass(/active/);
    await page.selectOption('#mw-layout', 'native');
    await expect(tabs.first()).toHaveClass(/active/);
    await expect(panes.first()).toHaveClass(/active/);
    await expect(panes.nth(1)).not.toHaveClass(/active/);
    await page.selectOption('#mw-layout', 'sim');
    await expect(all).toBeChecked();
    await expect(panes.nth(1)).toHaveClass(/active/);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

for (const layout of ['native', 'compact', 'overview']) {
    test(layout + ' shows uncategorised single vehicles below the category controls on opening', async ({ page }) => {
        await page.setViewportSize({ width: 1847, height: 616 });
        await page.goto('https://game.test/missions/1?kind=own&lang=de&aaoGrid&vehicleTable&patients=16&gameFrame');
        await page.selectOption('#mw-layout', layout);
        const grid = page.locator('#mission_aao_no_category');
        const shortcuts = grid.locator('.aao_btn');
        await shortcuts.evaluateAll(nodes => {
            const names = ['LF', 'DLK', 'RW', 'GW-A', 'GW-G', 'ELW 1', 'ELW 2', 'RTW', 'NEF',
                'KTW', 'MTW', 'TLF', 'GKW', 'WLF', 'KdoW', 'FuStW', 'HLF', 'ELW'];
            nodes.forEach((node, i) => { node.lastChild!.textContent = ' ' + names[i]; });
        });
        await expect(page.locator('#aao-tabs')).toBeInViewport();
        // Native retains the six column boxes. Compact flows buttons across those boundaries.
        const columns = grid.locator('.aao-tab');
        await expect(columns).toHaveCount(6);
        await expect(columns.first()).toHaveCSS('display', layout === 'native' ? 'block' : 'contents');
        for (const shortcut of await shortcuts.all()) await expect(shortcut).toBeInViewport({ ratio: 1 });
        for (const name of ['FuStW', 'HLF', 'ELW']) {
            const shortcut = grid.getByText(name, { exact: true });
            await expect(shortcut).toBeInViewport({ ratio: 1 });
            await shortcut.click();
        }
        expect(await page.evaluate(() => window.__nativeActions)).toBe(3);
        await expect(page.locator('.mw-live[data-panel=aao]')).toHaveAttribute('data-view', layout === 'native' ? 'native' : 'compact');
        await page.setViewportSize({ width: 828, height: 600 });
        for (const shortcut of await shortcuts.all()) await expect(shortcut).toBeInViewport({ ratio: 1 });
        // A visible box can still be covered by the sticky heading or the next panel.
        expect(await shortcuts.evaluateAll(nodes => nodes.filter(node => {
            const box = node.getBoundingClientRect();
            return !node.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
        }).map(node => node.textContent))).toEqual([]);
        await page.locator('#aao-tabs').evaluate(node => node.remove());
        await expect(shortcuts.last()).toBeInViewport({ ratio: 1 });
        await expect(page.locator('.mw-panel[data-panel=vehicles]')).toBeInViewport();
    });
}

test('AAO expansion survives the next mission independently for Compact and SimModus', async ({ page }) => {
    await page.setViewportSize({ width: 828, height: 720 });
    await page.goto('https://game.test/missions/1?kind=own&lang=de&aaoGrid&vehicleTable&theme=dark');
    const toggle = page.locator('.mw-live[data-panel=aao] button[aria-expanded]:not([aria-label])');
    await page.selectOption('#mw-layout', 'compact');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await toggle.click();
    await page.selectOption('#mw-layout', 'sim');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await page.reload();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#mission_aao_no_category .aao_btn:visible').last()).toBeInViewport({ ratio: 1 });
    await page.selectOption('#mw-layout', 'compact');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
});

test('uncategorised shortcuts remain visible beside populated category tabs', async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 800 });
    await page.goto('https://game.test/missions/1?kind=own&lang=de&aaoCategories&vehicleTable&theme=dark');
    const group = page.locator('#mission-aao-group');
    await group.evaluate(node => {
        const free = node.querySelector('#aao_without_category')!;
        for (const [index, rule] of [...node.querySelectorAll('.tab-pane .aao_btn')].slice(-3).entries()) {
            rule.lastChild!.textContent = ['FuStW', 'HLF', 'ELW'][index];
            free.append(rule);
        }
    });
    for (const layout of ['native', 'compact', 'sim']) {
        await page.selectOption('#mw-layout', layout);
        if (layout === 'sim') await page.locator('button[aria-controls="mission-aao-group"]').click();
        await expect(group.locator('.nav-tabs')).toBeInViewport();
        for (const rule of await group.locator('#aao_without_category .aao_btn').all()) {
            await expect(rule).toBeInViewport({ ratio: 1 });
        }
        await group.getByText('FuStW', { exact: true }).click();
    }
    expect(await page.evaluate(() => window.__nativeActions)).toBe(3);
});

for (const [theme, width, groupAAO] of [['light', 1280, false], ['dark', 828, true]] as const) {
    test(`SimModus AAO table uses the saved columns inside categories at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.addInitScript(groupAAO => {
            const id = 'own-table';
            const root = { kind: 'column', sizes: ['auto', '1fr'], children: [
                { kind: 'panel', panel: 'aao', view: 'table', simMode: true, aaoColumns: 3, groupAAO },
                { kind: 'panel', panel: 'vehicles' },
            ] };
            localStorage.setItem('lssr2:game.test:mission.presets', JSON.stringify({
                version: 1, active: id, personal: [{ id, name: 'Table', root, navigation: 'header', simMode: true }],
            }));
        }, groupAAO);
        await page.goto('https://game.test/missions/1?kind=own&lang=en&aaoCategories&vehicleTable&theme=' + theme);
        const panel = page.locator('.mw-panel[data-panel=aao]');
        const rules = panel.locator('.tab-pane.active .aao_btn');
        await expect(rules).toHaveCount(12);
        await expect(panel.locator('#aao-tabs.nav-tabs')).toBeVisible({ visible: !groupAAO });
        const boxes = await rules.evaluateAll(nodes => nodes.map(node => {
            const { left, top } = node.getBoundingClientRect();
            return { left, top };
        }));
        expect(boxes[3].top).toBeGreaterThan(boxes[0].top);
        expect(boxes[3].left).toBe(boxes[0].left);
        expect(boxes[2].top).toBe(boxes[0].top);
        await expect(rules.last()).toBeInViewport({ ratio: 1 });
        await rules.first().evaluate(node => { node.lastChild!.textContent = 'LongVehicleTitle'.repeat(5); });
        expect(await panel.locator('.tab-pane.active > .row').evaluate(row => row.scrollWidth <= row.clientWidth)).toBe(true);
        await panel.locator('input[type=search]').fill('a');
        const matches = panel.locator('.tab-pane .aao_btn:visible');
        await expect(rules.first()).toBeHidden();
        await expect(matches.nth(3)).toBeVisible();
        expect((await matches.nth(3).boundingBox())!.x).toBe((await matches.first().boundingBox())!.x);
        await panel.locator('input[type=search]').fill('');
        await expect(rules.first()).toBeVisible();
        await rules.last().click();
        expect(await page.evaluate(() => window.__nativeActions)).toBe(1);
    });
}

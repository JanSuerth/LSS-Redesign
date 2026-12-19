import type { Page } from '@playwright/test';
import { fulfillFixture } from './read-fixture.ts';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';

// The v2 panel desktop (#168, #169) on the synthetic overview, built from src/v2/ for every run. v1 (/layout.js) is not served.
let script: string;

test.beforeAll(async () => {
    script = await buildV2();
});

test.beforeEach(async ({ context }) => {
    await context.route('https://game.test/**', route => {
        const { pathname } = new URL(route.request().url());
        return fulfillFixture(route, pathname, { '/': 'overview.html' });
    });
    // Most tests start from the map beside the other panels as tabs, stored as the player's layout; the tests of the
    // default preset start without one. Seeded once per test, so a reload or a second tab keeps what the test stored.
    if (!nativeStart.has(test.info().title)) {
        await context.addInitScript(tree => {
            if (localStorage.getItem('fixture-seeded')) return;
            localStorage.setItem('fixture-seeded', '1');
            localStorage.setItem('lssr2:game.test:desktop.layout', JSON.stringify({ version: 1, tree }));
        }, stacked);
    }
    await context.addInitScript(source => {
        window.unsafeWindow = window;
        new Function(source)();
    }, script);
});

/** The map beside the other panels as tabs. */
const stacked = { type: 'split', direction: 'row', shares: [2, 1], children: [
    { type: 'stack', panels: ['map'], active: 0 }, { type: 'stack', panels: ['missions', 'buildings', 'chat', 'radio'], active: 0 }] };
const nativeStart = new Set(['the starter places the native panels below the header',
    'a damaged stored layout falls back to the starter layout',
    'first use keeps the native mission control available and Done needs no layout copy',
    'first use shows a mission below the filters in a short window (light)',
    'first use shows a mission below the filters in a short window (dark)']);

test('the starter places the native panels below the header', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('https://game.test/?lang=de&theme=dark');
    await page.locator('#lssr-desktop .lssr-edit').click();
    await expect(page.locator('html')).toHaveAttribute('data-lssr-desktop', 'tiled');

    // The game's own nodes sit in their tiles, each alone with only its grip: no tab bars.
    await expect(page.locator('#lssr-tile-map > #map_outer')).toBeVisible();
    await expect(page.getByRole('tab')).toHaveCount(0);
    for (const id of ['missions', 'buildings', 'chat', 'radio']) await expect(page.locator(`#lssr-tile-${id} > #${id}_outer`)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Karte verschieben oder Menü öffnen' })).toBeVisible();
    // Above the map's own layers, as Leaflet's panes have a high z-index.
    await page.locator('#map').evaluate(map => { map.style.position = 'relative'; map.innerHTML = '<div style="position:absolute;inset:0;z-index:400"></div>'; });
    const grip = centre((await page.getByRole('button', { name: 'Karte verschieben oder Menü öffnen' }).boundingBox())!);
    expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.className, grip)).toBe('lssr-handle');
    // Each panel's grip sits level with its heading's title, also in the skin's centred head (chat, radio).
    const offsets = await page.evaluate(() => ['chat', 'radio'].map(id => {
        const range = document.createRange();
        range.selectNodeContents(document.getElementById(`${id}_panel_heading`)!);
        const heading = range.getClientRects()[0];
        const handle = document.querySelector(`#lssr-tile-${id}`)!
            .closest('.lssr-stack')!.querySelector(':scope > .lssr-handle')!.getBoundingClientRect();
        return Math.abs(heading.top + heading.height / 2 - (handle.top + handle.height / 2));
    }));
    for (const offset of offsets) expect(offset).toBeLessThan(2);

    await page.getByRole('button', { name: 'Abbrechen' }).click();
    // The desktop fills the window below the header. The map and wider mission list sit above three equal columns.
    const header = (await page.locator('#col_navbar_holder').boundingBox())!;
    const desktop = (await page.locator('#lssr-desktop').boundingBox())!;
    expect(desktop.y).toBeCloseTo(header.y + header.height, 0);
    expect(desktop.x + desktop.width).toBe(1280);
    expect(desktop.y + desktop.height).toBe(800);
    const box = async (id: string) => page.locator(`#lssr-tile-${id}`).boundingBox();
    const [map, missions, buildings, chat, radio] = await Promise.all(['map', 'missions', 'buildings', 'chat', 'radio'].map(box));
    expect(map!.width / desktop.width).toBeCloseTo(0.6, 2);
    expect(missions!.x).toBeGreaterThan(map!.x + map!.width - 2);
    for (const below of [buildings, chat, radio]) expect(below!.y).toBeGreaterThan(map!.y + map!.height - 2);
    expect(buildings!.x).toBeLessThan(chat!.x);
    expect(chat!.x).toBeLessThan(radio!.x);
    for (const width of [chat!.width, radio!.width]) expect(Math.abs(width - buildings!.width)).toBeLessThanOrEqual(2);

    // The native mission list fills its tile and scrolls there.
    const tile = (await page.locator('#lssr-tile-missions').boundingBox())!;
    const list = (await page.locator('#missions-panel-body').boundingBox())!;
    // Within the native panel border; the SimModus list (the default skin) adds its footer below the list.
    const foot = (await page.locator('#missions_outer .lssr-list-foot').boundingBox())!;
    expect(foot.y).toBeCloseTo(list.y + list.height, 0);
    expect(Math.abs(tile.y + tile.height - foot.y - foot.height)).toBeLessThanOrEqual(2);
    await expect(page.locator('#missions-panel-body')).toHaveCSS('overflow-y', 'auto');
    expect(errors).toEqual([]);
});

test('first use keeps the native mission control available and Done needs no layout copy', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('https://game.test/?lang=en&theme=light');
    const pencil = page.getByRole('button', { name: 'Edit layout', exact: true });
    const control = page.getByText('Native mission control', { exact: true });
    await control.click();
    expect(await page.evaluate(() => window.__nativeActions)).toBe(1);

    await pencil.click();
    await expect(page.getByText(/Click a panel for options/)).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Layouts' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
    const point = centre((await control.boundingBox())!);
    await page.mouse.click(point.x, point.y);
    const menu = page.getByRole('menu', { name: 'Move Missions or open its menu' });
    await expect(menu.getByRole('menuitem').first()).toHaveText('Move Missions…');
    expect(await page.evaluate(() => window.__nativeActions)).toBe(1);
    await page.mouse.click(point.x, point.y);
    await expect(menu).toBeHidden();

    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(pencil).toBeFocused();
    expect(await stored(page)).toBeNull();
    await control.click();
    expect(await page.evaluate(() => window.__nativeActions)).toBe(2);
});

for (const theme of ['light', 'dark']) {
    test(`first use shows a mission below the filters in a short window (${theme})`, async ({ page }) => {
        await page.setViewportSize({ width: 828, height: 600 });
        await page.goto(`https://game.test/?lang=de&theme=${theme}`);
        const mission = page.getByText('Training exercise', { exact: true });
        const titleFits = () => mission.evaluate(title => {
            // The skin lays out the heading's children directly, so the heading has no box of its own.
            const text = document.createRange();
            text.selectNodeContents(title);
            const label = text.getBoundingClientRect();
            const list = title.closest('#missions-panel-body')!.getBoundingClientRect();
            return label.height > 0 && label.top >= list.top && label.bottom <= list.bottom;
        });
        await expect.poll(titleFits).toBe(true);

        await page.locator('#lssr-desktop .lssr-edit').click();
        await expect(page.getByRole('button', { name: 'Fertig', exact: true })).toBeVisible();
        await expect.poll(titleFits).toBe(true);
        await page.getByRole('button', { name: 'Fertig', exact: true }).click();
        expect(await stored(page)).toBeNull();
        const control = page.getByRole('button', { name: 'Native mission control' });
        await expect(control).toBeInViewport({ ratio: 1 });
        await control.click();
        expect(await page.evaluate(() => window.__nativeActions)).toBe(1);
    });
}

test('a tab shows its panel and the arrow keys move between tabs', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto('https://game.test/?lang=de');
    await expect(page.getByRole('tab')).toHaveText(['Einsätze', 'Gebäude', 'Chat', 'Funk']);
    for (const id of ['buildings', 'chat', 'radio']) await expect(page.locator(`#lssr-tile-${id}`)).toBeHidden();
    await page.getByRole('tab', { name: 'Funk' }).click();
    await expect(page.locator('#lssr-tile-radio')).toBeVisible();
    await expect(page.locator('#lssr-tile-missions')).toBeHidden();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Einsätze' })).toBeFocused();
    await expect(page.locator('#lssr-tile-missions')).toBeVisible();
    expect(errors).toEqual([]);
});

test('the desktop covers the rest of the page and stays where the panels were', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('https://game.test/?lang=en&theme=dark');
    await expect(page.locator('html')).toHaveAttribute('data-lssr-desktop', 'tiled');
    // The panels' common parent keeps them, so the game's delegated handlers there still apply.
    await expect(page.locator('#native-overview > #lssr-desktop')).toHaveCount(1);
    // The site footer moves up in the emptied page; the desktop is opaque in the page colour so it never shows through.
    const background = await page.locator('#lssr-desktop').evaluate(node => getComputedStyle(node).backgroundColor);
    expect(background).toBe(await page.evaluate(() => getComputedStyle(document.body).backgroundColor));
});

test('the map redraws after its tile changes size', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('https://game.test/?lang=en');
    await expect(page.locator('html')).toHaveAttribute('data-lssr-desktop', 'tiled');
    const before = await page.evaluate(() => window.__mapResizes);
    await page.setViewportSize({ width: 1100, height: 760 });
    await expect.poll(() => page.evaluate(() => window.__mapResizes)).toBeGreaterThan(before);
});

test('a missing panel gives its space to the others', async ({ page }) => {
    await page.addInitScript(() => document.addEventListener('readystatechange', () => {
        if (document.readyState === 'interactive') document.getElementById('radio_outer')?.remove();
    }));
    await page.goto('https://game.test/?lang=en');
    await expect(page.locator('html')).toHaveAttribute('data-lssr-desktop', 'tiled');
    await expect(page.getByRole('tab')).toHaveText(['Missions', 'Buildings', 'Chat']);
});

test('a single panel has no tab bar, only its grip beside the game\'s own heading', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('https://game.test/?lang=en');
    await page.locator('#lssr-desktop .lssr-edit').click();
    await panelMenu(page, 'Map', 'Remove Map');
    await panelMenu(page, 'Missions', 'Remove Missions');
    // Buildings now stacked with chat and radio; chat moved alone beside it shows no bar.
    await drag(page, await tabCentre(page, 'Chat'), { x: 1270, y: 400 });
    const chat = page.locator('.lssr-stack[data-active="chat"]');
    await expect(chat.locator('.lssr-bar')).toHaveCount(0);
    const grip = (await chat.getByRole('button', { name: 'Move Chat or open its menu' }).boundingBox())!;
    expect([grip.width, grip.height]).toEqual([24, 28]);
    // It sits level with the heading's title rather than on a line of its own.
    const line = await page.locator('#chat_panel_heading').evaluate(node => {
        const range = document.createRange();
        range.selectNodeContents(node);
        const box = range.getClientRects()[0];
        return box.top + box.height / 2;
    });
    expect(Math.abs(grip.y + grip.height / 2 - line)).toBeLessThan(2);
    // The game's heading makes room for the grip, so the grip never covers its title or buttons.
    await expect(page.locator('#chat_panel_heading')).toHaveCSS('padding-left', '34px');
    const heading = (await page.locator('#chat_panel_heading').boundingBox())!;
    expect(grip.x + grip.width).toBeLessThanOrEqual(heading.x + 34);
});

test('every grip has the same dots, on the map and beside a panel whose heading is not shown', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('https://game.test/?lang=en');
    await page.evaluate(() => localStorage.setItem('lssr2:game.test:desktop.layout', JSON.stringify({ version: 1, tree: {
        type: 'split', direction: 'row', shares: [1, 1], children: [{ type: 'stack', panels: ['buildings'], active: 0 },
            { type: 'stack', panels: ['map'], active: 0 }] } })));
    await page.reload();
    await page.locator('#lssr-desktop .lssr-edit').click();
    const map = page.getByRole('button', { name: 'Move Map or open its menu' });
    const buildings = page.getByRole('button', { name: 'Move Buildings or open its menu' });
    // The edit pencil was under the pointer. Check resting grips away from hover.
    await page.mouse.move(400, 400);
    for (const grip of [map, buildings]) await expect(grip).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    expect((await map.boundingBox())!.width).toBe((await buildings.boundingBox())!.width);
    // While the game has not shown the buildings heading yet, the panel's content moves aside instead.
    const heading = page.locator('#building_panel_heading');
    await heading.evaluate(node => { node.style.display = 'none'; });
    await expect(page.locator('#lssr-tile-buildings')).toHaveCSS('padding-left', '34px');
    // Once the game shows it, the grip moves onto its first line again.
    await heading.evaluate(node => { node.style.display = ''; });
    await expect(page.locator('#lssr-tile-buildings')).toHaveCSS('padding-left', '0px');
    await expect(heading).toHaveCSS('padding-left', '34px');
});

/** Drags from one point to another with the mouse, in small steps, as a player would. */
async function drag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }) {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 10, from.y + 2, { steps: 3 });
    await page.mouse.move(to.x, to.y, { steps: 8 });
    await page.mouse.up();
}
const centre = (box: { x: number; y: number; width: number; height: number }) => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 });
/** The centre of a tab while the pointer is over its bar, where the grips show and the tabs are wider. */
async function tabCentre(page: Page, name: string) {
    const tab = page.getByRole('tab', { name, exact: true });
    await tab.hover();
    return centre((await tab.boundingBox())!);
}
/** The centre of a panel's grip. */
async function handleCentre(page: Page, name: string) {
    return centre((await page.getByRole('button', { name: `Move ${name} or open its menu` }).boundingBox())!);
}
/** Chooses an entry of a panel's grip menu. */
async function panelMenu(page: Page, name: string, entry: string, { handle = `Move ${name} or open its menu` } = {}) {
    await page.getByRole('button', { name: handle }).click();
    await page.getByRole('menuitem', { name: entry, exact: true }).click();
}
const stored = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('lssr2:game.test:desktop.layout')!));

test('a splitter resizes the tiles within their minimum sizes and the layout survives a reload', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('https://game.test/?lang=en');
    await page.locator('#lssr-desktop .lssr-edit').click();
    const splitter = page.getByRole('separator', { name: 'Resize' });
    await expect(splitter).toHaveAttribute('aria-orientation', 'vertical');
    await expect(splitter).toHaveAttribute('aria-valuenow', '67');
    const handle = (await splitter.boundingBox())!;
    await drag(page, centre(handle), { x: 640, y: handle.y + 200 });
    const half = (await page.locator('#lssr-tile-map').boundingBox())!;
    expect(Math.abs(half.width - 640)).toBeLessThanOrEqual(3);
    await expect(splitter).toHaveAttribute('aria-valuenow', '50');

    // Far to the right: the panels on the right keep their minimum width.
    await drag(page, centre((await splitter.boundingBox())!), { x: 1275, y: handle.y + 200 });
    const right = (await page.locator('#lssr-tile-missions').boundingBox())!;
    expect(right.width).toBeGreaterThanOrEqual(259);

    // Arrow keys move it too.
    await splitter.focus();
    const before = (await page.locator('#lssr-tile-map').boundingBox())!.width;
    await page.keyboard.press('ArrowLeft');
    expect((await page.locator('#lssr-tile-map').boundingBox())!.width).toBeCloseTo(before - 24, 0);

    // A press whose splitter loses the pointer capture still ends with the release elsewhere, so the splitter never
    // stays pressed and blocks the desktop.
    const line = centre((await splitter.boundingBox())!);
    await page.evaluate(() => addEventListener('pointerdown', event => { window.__pointer = event.pointerId; }, true));
    await page.mouse.move(line.x, line.y);
    await page.mouse.down();
    await expect(splitter).toHaveAttribute('data-active', '');
    await splitter.evaluate(element => element.releasePointerCapture(window.__pointer));
    await page.mouse.move(300, 300, { steps: 3 });
    await page.mouse.up();
    await expect(splitter).not.toHaveAttribute('data-active', '');
    await drag(page, centre((await splitter.boundingBox())!), { x: line.x - 24, y: line.y });
    await expect(splitter).not.toHaveAttribute('data-active', '');

    await page.locator('#lssr-desktop-editor button').last().click();
    const saved = await stored(page);
    expect(saved.version).toBe(1);
    const width = (await page.locator('#lssr-tile-map').boundingBox())!.width;
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-lssr-desktop', 'tiled');
    expect((await page.locator('#lssr-tile-map').boundingBox())!.width).toBeCloseTo(width, 0);
});

test('dragging a tab stacks it onto a panel or docks it at an edge', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('https://game.test/?lang=en');
    await page.locator('#lssr-desktop .lssr-edit').click();
    const map = page.locator('#lssr-tile-map');

    // The game's map stops pointer events from bubbling, as Leaflet does; a release over it still drops.
    await page.evaluate(() => {
        for (const type of ['pointermove', 'pointerup']) document.getElementById('map')!.addEventListener(type, event => event.stopPropagation());
    });
    // Onto the map's centre: chat becomes a tab beside the map, and the visible one.
    await drag(page, await tabCentre(page, 'Chat'), centre((await map.boundingBox())!));
    await expect(page.locator('.lssr-stack').first().getByRole('tab')).toHaveText(['Map', 'Chat']);
    await expect(page.locator('#lssr-tile-chat')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Move Chat or open its menu' })).toBeFocused();

    // The grip moves the visible panel like its tab: the map's stack shows chat, so chat moves back.
    const list = (await page.locator('#lssr-tile-missions').boundingBox())!;
    await drag(page, await handleCentre(page, 'Chat'), centre(list));
    await expect(page.locator('.lssr-stack').nth(1).getByRole('tab')).toHaveText(['Missions', 'Buildings', 'Radio', 'Chat']);
    await expect(page.locator('.lssr-stack').first().locator('.lssr-bar')).toHaveCount(0);
    await drag(page, await tabCentre(page, 'Chat'), centre((await map.boundingBox())!));

    // Onto the lower edge of the mission list: radio gets its own tile below it.
    const missions = (await page.locator('#lssr-tile-missions').boundingBox())!;
    await drag(page, await tabCentre(page, 'Radio'),
        { x: missions.x + missions.width / 2, y: missions.y + missions.height - 20 });
    await expect(page.locator('.lssr-stack')).toHaveCount(3);
    await expect(page.locator('#lssr-tile-radio')).toBeVisible();
    await expect(page.locator('#lssr-tile-missions')).toBeVisible();
    const radio = (await page.locator('#lssr-tile-radio').boundingBox())!;
    expect(radio.y).toBeGreaterThan((await page.locator('#lssr-tile-missions').boundingBox())!.y);
    await expect(page.locator('.lssr-splitter')).toHaveCount(2);

    // A short press stays a click, and Escape cancels a drag.
    await page.getByRole('tab', { name: 'Map' }).click();
    await expect(map).toBeVisible();
    const tab = await tabCentre(page, 'Buildings');
    await page.mouse.move(tab.x, tab.y);
    await page.mouse.down();
    await page.mouse.move(300, 400, { steps: 6 });
    await expect(page.locator('#lssr-drop')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await expect(page.locator('#lssr-drop')).toHaveCount(0);
    // The release after a cancelled drag does not choose the tab either.
    await expect(page.getByRole('tab', { name: 'Buildings' })).toHaveAttribute('aria-selected', 'false');
    await expect(page.locator('.lssr-stack').nth(1).getByRole('tab')).toHaveText(['Missions', 'Buildings']);

    await page.locator('#lssr-desktop-editor button').last().click();
    const saved = await stored(page);
    expect(saved.tree.children[0].panels).toEqual(['map', 'chat']);
});

test('a gap of the final size opens where a dragged panel would dock', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('https://game.test/?lang=en');
    await page.locator('#lssr-desktop .lssr-edit').click();
    const map = (await page.locator('#lssr-tile-map').boundingBox())!;
    const tab = await tabCentre(page, 'Radio');
    await page.mouse.move(tab.x, tab.y);
    await page.mouse.down();
    await page.mouse.move(tab.x - 20, tab.y + 10, { steps: 3 });
    // Near the map's right edge: the gap opens between the map and the list, at its final width (a third of each).
    await page.mouse.move(map.x + map.width - 30, map.y + map.height / 2, { steps: 8 });
    const gap = page.locator('.lssr-gap');
    await expect(gap).toHaveText('Radio');
    await expect(page.locator('#lssr-drop')).toBeHidden();
    // A third of the map's share and of the list's share: a third of the width, less the gap's margin.
    await expect.poll(async () => Math.round((await gap.boundingBox())!.width)).toBeGreaterThan(1280 / 3 - 20);
    // The tiles moved aside; inside the gap it stays open.
    const open = (await gap.boundingBox())!;
    await page.mouse.move(open.x + open.width / 2, open.y + open.height / 2, { steps: 4 });
    await expect(gap).toHaveCount(1);
    await page.mouse.up();
    await expect(gap).toHaveCount(0);
    await expect(page.locator('#lssr-desktop > .lssr-split > .lssr-stack')).toHaveCount(3);
    await expect(page.locator('#lssr-tile-radio')).toBeVisible();
    // The native nodes never left the page.
    await expect(page.locator('#map_outer')).toHaveCount(1);

    // Escape closes an open gap and restores the layout and the native panels' own inline styles.
    await page.evaluate(() => { document.getElementById('missions_outer')!.style.minHeight = '12px'; });
    const chat = await tabCentre(page, 'Chat');
    await page.mouse.move(chat.x, chat.y);
    await page.mouse.down();
    const list = (await page.locator('#lssr-tile-missions').boundingBox())!;
    await page.mouse.move(list.x + list.width / 2, list.y + list.height - 15, { steps: 8 });
    await expect(gap).toHaveText('Chat');
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await expect(gap).toHaveCount(0);
    await expect(page.locator('.lssr-stack')).toHaveCount(3);
    await expect(page.locator('#missions_outer')).toHaveAttribute('style', 'min-height: 12px;');
    await expect(page.locator('#lssr-tile-missions')).not.toHaveAttribute('style', /grid/u);
});

test('hovering over tabs in play mode never reveals grips or shifts the tabs', async ({ page }) => {
    await page.goto('https://game.test/?lang=de');
    const tabs = page.locator('#lssr-desktop .lssr-tab');
    const bounds = () => tabs.evaluateAll(items => items.map(item => item.getBoundingClientRect().toJSON()));
    for (const width of [1280, 640]) {
        await page.setViewportSize({ width, height: 800 });
        await page.mouse.move(10, 400);
        const before = await bounds();
        await tabs.first().hover();
        await expect(page.locator('#lssr-desktop .lssr-grip:visible')).toHaveCount(0, { timeout: 1000 });
        expect(await bounds()).toEqual(before);
        await tabs.last().click();
        await expect(tabs.last()).toHaveAttribute('aria-selected', 'true');
    }
});

test('grips show near a splitter and on the tabs of a tab bar', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('https://game.test/?lang=en');
    await page.locator('#lssr-desktop .lssr-edit').click();
    const splitter = page.locator('.lssr-splitter');
    const line = (await splitter.boundingBox())!;
    await page.mouse.move(line.x - 40, 400);
    await expect(splitter).not.toHaveAttribute('data-near', '');
    await page.mouse.move(line.x - 12, 400);
    await expect(splitter).toHaveAttribute('data-near', '');
    // The grip sits at the pointer's height, is a 24 px target and resizes like the line.
    const pill = (await splitter.locator('.lssr-pill').boundingBox())!;
    expect(pill.width).toBe(24);
    expect(Math.abs(pill.y + pill.height / 2 - 400)).toBeLessThanOrEqual(1);
    await drag(page, centre(pill), { x: 700, y: 400 });
    expect(Math.abs((await page.locator('#lssr-tile-map').boundingBox())!.width - 700)).toBeLessThanOrEqual(3);

    const grip = page.getByRole('tab', { name: 'Chat' }).locator('.lssr-grip');
    await page.mouse.move(100, 400);
    await expect(grip).toBeHidden();
    await page.getByRole('tab', { name: 'Missions' }).hover();
    await expect(grip).toBeVisible();
});

test('every panel can be removed, including the map, and comes back through add panel', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('https://game.test/?lang=de');
    await page.locator('#lssr-desktop .lssr-edit').click();

    const de = (name: string) => ({ handle: `${name} verschieben oder Menü öffnen` });
    await panelMenu(page, 'Karte', 'Karte entfernen', de('Karte'));
    // The right stack takes the whole width; the map stays in the page, hidden, for the game.
    await expect(page.locator('.lssr-stack')).toHaveCount(1);
    const whole = (await page.locator('#lssr-desktop').boundingBox())!;
    const single = (await page.locator('.lssr-stack').boundingBox())!;
    expect([single.width, single.height]).toEqual([whole.width, whole.height]);
    await expect(page.locator('#lssr-parked #map_outer')).toBeAttached();
    await expect(page.locator('#map')).toBeHidden();
    await expect(page.getByRole('button', { name: 'Einsätze verschieben oder Menü öffnen' })).toBeFocused();

    // Remove the rest one by one: the focus stays on the grip, then the empty desktop offers to add panels.
    for (const name of ['Einsätze', 'Gebäude', 'Chat', 'Funk']) await panelMenu(page, name, `${name} entfernen`, de(name));
    await expect(page.getByText('Alle Panels sind entfernt.')).toBeVisible();
    await page.getByRole('button', { name: 'Fertig', exact: true }).click();
    expect((await stored(page)).tree).toBeNull();
    await page.locator('#lssr-desktop .lssr-edit').click();

    await page.getByRole('button', { name: '+ Panel hinzufügen' }).click();
    await expect(page.getByRole('button', { name: '+ Panel hinzufügen' })).toHaveAttribute('aria-expanded', 'true');
    const menu = page.getByRole('menu', { name: 'Panel hinzufügen' });
    await expect(menu.getByRole('menuitem')).toHaveText(['Karte', 'Einsätze', 'Gebäude', 'Chat', 'Funk']);
    await expect(menu.getByRole('menuitem', { name: 'Karte' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('#lssr-tile-map #map')).toBeVisible();
    const before = await page.evaluate(() => window.__mapResizes);

    // The grip's menu removes the panel or adds a removed one to its stack; Escape closes it and returns the focus.
    const grip = page.getByRole('button', { name: 'Karte verschieben oder Menü öffnen' });
    await grip.click();
    const own = page.getByRole('menu', { name: 'Karte verschieben oder Menü öffnen' });
    await expect(own.getByRole('menuitem')).toHaveText(['Karte entfernen', '+ Einsätze hinzufügen', '+ Gebäude hinzufügen',
        '+ Chat hinzufügen', '+ Funk hinzufügen']);
    await page.keyboard.press('Escape');
    await expect(own).toHaveCount(0);
    await expect(grip).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('tab')).toHaveText(['Karte', 'Gebäude']);
    await expect(page.locator('#lssr-tile-buildings')).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.__mapResizes)).toBeGreaterThanOrEqual(before);
    expect(errors).toEqual([]);
});

test('a layout change applies live in every open game tab', async ({ page, context }) => {
    await page.goto('https://game.test/?lang=en');
    await page.locator('#lssr-desktop .lssr-edit').click();
    const other = await context.newPage();
    await other.goto('https://game.test/?lang=en');
    await expect(other.locator('html')).toHaveAttribute('data-lssr-desktop', 'tiled');
    // The other tab shows the radio; a choice of visible tab stays per tab.
    await other.getByRole('tab', { name: 'Radio' }).click();

    await panelMenu(page, 'Map', 'Remove Map');
    await expect(other.locator('#lssr-tile-map')).toBeVisible();
    await expect(page.locator('#lssr-desktop-editor [role=status]')).toBeEmpty();
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(other.locator('#lssr-parked #map_outer')).toBeAttached();
    await expect(other.locator('.lssr-stack')).toHaveCount(1);
    await expect(other.locator('#lssr-tile-radio')).toBeVisible();
    await other.close();
});

test('a damaged stored layout falls back to the starter layout', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    await page.evaluate(() => localStorage.setItem('lssr2:game.test:desktop.layout', '{"version":1,"tree":{"type":"split"}}'));
    await page.reload();
    await expect(page.locator('#lssr-desktop .lssr-stack')).toHaveCount(5);
    await expect(page.getByRole('tab')).toHaveCount(0);
    await page.evaluate(() => localStorage.setItem('lssr2:game.test:desktop.layout', '"not a layout"'));
    await page.reload();
    await expect(page.locator('#lssr-desktop .lssr-stack')).toHaveCount(5);
});

for (const theme of ['light', 'dark']) {
    test(`the desktop controls pass axe in the ${theme} theme`, async ({ page }) => {
        await page.setViewportSize({ width: 1280, height: 800 });
        await page.goto(`https://game.test/?lang=en&theme=${theme}`);
        await page.locator('#lssr-desktop .lssr-edit').click();
        await panelMenu(page, 'Map', 'Remove Map');
        await page.getByRole('button', { name: 'Move Missions or open its menu' }).click();
        const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
            .include('#lssr-desktop-editor').include('.lssr-bar').include('.lssr-handle').include('#lssr-add-menu').analyze();
        expect(results.violations.map(violation => `${violation.id}: ${violation.nodes.length}`)).toEqual([]);
    });
}

test('a stack\'s tab bar keeps its own look after the LSSR window was opened', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('https://game.test/?lang=en');
    const bar = page.locator('.lssr-stack[data-stacked] > .lssr-bar').first();
    const look = () => bar.evaluate(node => [Math.round(node.getBoundingClientRect().height), getComputedStyle(node).cursor]);
    const before = await look();
    // The window and the game's windows share the title bar block; it must not reach the desktop's tab bars.
    await page.getByRole('button', { name: 'LSSR' }).click();
    await expect(page.getByRole('dialog', { name: 'LSS-Redesign' })).toBeVisible();
    expect(await look()).toEqual(before);
});

test('play mode protects the layout and the editor keeps native controls and drafts intact', async ({ page }) => {
    await page.setViewportSize({ width: 960, height: 860 });
    await page.goto('https://game.test/?lang=en&theme=dark');
    await expect(page.getByRole('separator', { name: 'Resize' })).toHaveCount(0);
    const pencil = page.getByRole('button', { name: 'Edit layout', exact: true });
    await expect(pencil).toHaveCount(1);
    await drag(page, await tabCentre(page, 'Chat'), { x: 100, y: 300 });
    await expect(page.locator('.lssr-stack').last().getByRole('tab')).toHaveCount(4);
    await page.getByRole('tab', { name: 'Chat' }).click();
    const input = page.locator('#chat_outer input').first();
    await input.fill('Draft');
    const original = await input.elementHandle();
    const before = await stored(page);
    await pencil.press('Enter');
    await expect(page.locator('#lssr-tile-chat')).toHaveAttribute('inert', '');
    const layouts = page.getByRole('combobox', { name: 'Layouts' });
    await expect(page.getByRole('button', { name: 'Move Map or open its menu' })).toBeFocused();
    await expect(layouts).toBeHidden();
    await page.getByRole('button', { name: 'More options' }).click();
    await layouts.selectOption({ label: 'Game default' });
    await expect(page.locator('.lssr-stack')).toHaveCount(2);
    await page.getByRole('button', { name: 'Apply', exact: true }).click();
    await expect(page.locator('.lssr-stack')).toHaveCount(5);
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.locator('.lssr-stack')).toHaveCount(2);
    await page.getByRole('button', { name: 'Redo' }).click();
    await expect(page.locator('.lssr-stack')).toHaveCount(5);
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(pencil).toBeFocused();
    expect(await stored(page)).toEqual(before);
    await expect(input).toHaveValue('Draft');
    expect(await original!.evaluate(node => node.isConnected)).toBe(true);
    await expect(input).toBeEditable();
});

test('keyboard placement can split a stack, undo, branch and save', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    await page.locator('.lssr-edit').click();
    await page.getByRole('button', { name: 'Move Missions or open its menu' }).press('Enter');
    for (const name of ['Move Missions…', 'Chat', 'Below Chat']) {
        await page.getByRole('menuitem', { name, exact: true }).press('Enter');
    }
    await expect(page.locator('.lssr-stack')).toHaveCount(3);
    await page.getByRole('button', { name: 'Undo' }).press('Enter');
    await expect(page.getByRole('button', { name: 'Redo' })).toBeFocused();
    await page.keyboard.press('Control+y');
    await expect(page.locator('.lssr-stack')).toHaveCount(3);
    await page.keyboard.press('Control+z');
    await expect(page.getByRole('button', { name: 'Redo' })).toBeEnabled();
    await expect(page.locator('.lssr-stack')).toHaveCount(2);
    await panelMenu(page, 'Map', 'Remove Map');
    await expect(page.getByRole('button', { name: 'Redo' })).toBeDisabled();
    await page.getByRole('button', { name: 'Done', exact: true }).press('Enter');
    await page.reload();
    await expect(page.locator('#lssr-parked #map_outer')).toBeAttached();
});

test('cancel restores the latest saved desktop when another tab saved during editing', async ({ page, context }) => {
    await page.goto('https://game.test/?lang=en');
    const other = await context.newPage();
    await other.goto('https://game.test/?lang=en');
    await page.locator('.lssr-edit').click();
    await panelMenu(page, 'Map', 'Remove Map');
    await other.locator('.lssr-edit').click();
    await other.getByRole('button', { name: 'More options' }).click();
    await other.getByRole('combobox', { name: 'Layouts' }).selectOption({ label: 'Game default' });
    await other.getByRole('button', { name: 'Apply', exact: true }).click();
    await other.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(page.locator('#lssr-desktop-editor [role=status]')).toContainText('saved layout changed');
    await expect(page.locator('.lssr-stack')).toHaveCount(1);
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.locator('.lssr-stack')).toHaveCount(5);
    await other.close();
});

test('previewing a preset neither reads chat nor activates native actions', async ({ page }) => {
    await page.goto('https://game.test/?lang=en&chatMessages');
    const hint = page.locator('#lssr-tab-chat .lssr-tab-hint');
    await page.evaluate(() => window.addChat('chatToSelf'));
    await expect(hint).toHaveText('1');
    await page.locator('.lssr-edit').click();
    await page.getByRole('button', { name: 'More options' }).click();
    await page.getByRole('combobox', { name: 'Layouts' }).selectOption({ label: 'Game default' });
    await page.getByRole('button', { name: 'Apply', exact: true }).click();
    await page.evaluate(() => window.addChat('chatWhisper'));
    const control = page.getByText('Native mission control', { exact: true });
    const point = centre((await control.boundingBox())!);
    await page.mouse.click(point.x, point.y);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(hint).toHaveText('2');
    await control.click();
    expect(await page.evaluate(() => window.__nativeActions)).toBe(1);
});

test('Escape leaves the editor after a menu closes and cancel survives the history limit', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    const pencil = page.locator('.lssr-edit');
    const original = await stored(page);
    await pencil.press('Enter');
    await page.getByRole('button', { name: 'Move Map or open its menu' }).press('Enter');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menu')).toHaveCount(0);
    const splitter = page.getByRole('separator', { name: 'Resize' });
    await splitter.focus();
    for (let i = 0; i < 53; i++) await page.keyboard.press(i % 2 ? 'ArrowRight' : 'ArrowLeft');
    await page.keyboard.press('Escape');
    await expect(pencil).toBeFocused();
    expect(await stored(page)).toEqual(original);
    await expect(page.locator('#lssr-tile-map')).toHaveCSS('display', 'flex');
    await pencil.click();
    await expect(splitter).toHaveAttribute('aria-valuenow', '67');
});

test('the narrow editor fits built-in layout names and keeps Done at the right edge', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 700 });
    await page.goto('https://game.test/?lang=de&theme=dark');
    await page.locator('#lssr-desktop .lssr-edit').click();
    const bar = page.locator('#lssr-desktop-editor');
    const select = bar.locator('select');
    await expect(select).toBeHidden();
    const more = bar.getByRole('button', { name: 'Weitere Optionen' });
    await more.click();
    await expect(more).toHaveAttribute('aria-expanded', 'true');
    const natural = await select.evaluate(element => {
        const clone = element.cloneNode(true) as HTMLSelectElement;
        clone.style.cssText = 'position: absolute; max-width: none';
        element.after(clone);
        const width = clone.getBoundingClientRect().width;
        clone.remove();
        return width;
    });
    expect(await select.evaluate(element => element.getBoundingClientRect().width)).toBeGreaterThanOrEqual(natural);
    const done = bar.getByRole('button', { name: 'Fertig', exact: true });
    expect(await done.evaluate(element => element.getBoundingClientRect().right)).toBeCloseTo(630, 0);
    await select.press('Escape');
    await expect(more).toBeFocused();
    await expect(select).toBeHidden();
    await expect(done).toBeVisible();
});

test('mission type counters stay readable in a narrow stack', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 800 });
    await page.goto('https://game.test/?lang=nl&theme=light');
    const tabs = page.locator('#missions-panel-main > .mission_selection');
    await expect(tabs).toHaveCount(5);
    expect(await tabs.evaluateAll(nodes => nodes.filter(tab => tab.scrollWidth > tab.clientWidth + 1).length)).toBe(0);
    for (const tab of await tabs.all()) await expect(tab).toBeInViewport({ ratio: 0.99 });
});

test('a narrow desktop accepts an edge drop when the moved panel frees enough space', async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 700 });
    await page.goto('https://game.test/?lang=en');
    await page.locator('.lssr-edit').click();
    const list = (await page.locator('#lssr-tile-missions').boundingBox())!;
    await drag(page, await handleCentre(page, 'Map'), { x: list.x + list.width - 16, y: list.y + list.height / 2 });
    await expect(page.locator('.lssr-stack').last()).toHaveAttribute('data-active', 'map');
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.locator('.lssr-stack').first()).toHaveAttribute('data-active', 'map');
});

test('a saved five-panel row or column stays reachable after shrinking the window', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    for (const direction of ['row', 'column']) {
        await page.setViewportSize({ width: 1600, height: 1200 });
        await page.evaluate(direction => {
            const children = ['missions', 'buildings', 'chat', 'radio', 'map'].map(id => ({ type: 'stack', panels: [id], active: 0 }));
            const tree = { type: 'split', direction, children, shares: [1, 1, 1, 1, 1] };
            localStorage.setItem('lssr2:game.test:desktop.layout', JSON.stringify({ version: 1, tree }));
        }, direction);
        await page.reload();
        const saved = await stored(page);
        await page.setViewportSize({ width: 800, height: 600 });
        const desktop = page.locator('#lssr-desktop');
        const axis = direction === 'row' ? 'overflow-x' : 'overflow-y';
        await expect(desktop).toHaveCSS(axis, 'auto');
        // Scroll the desktop itself, outside the game's independently scrolling panel bodies.
        await desktop.evaluate(root => root.scrollTo(root.scrollWidth, root.scrollHeight));
        await expect(page.locator('.lssr-edit')).toBeInViewport();
        await page.locator('.lssr-edit').click();
        await page.getByRole('button', { name: 'Cancel' }).click();
        expect(await stored(page)).toEqual(saved);
    }
});

test('resizing beside a minimum-width tile moves only the chosen divider by one step', async ({ page }) => {
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.goto('https://game.test/?lang=en');
    await page.evaluate(() => {
        const children = ['missions', 'map', 'buildings'].map(id => ({ type: 'stack', panels: [id], active: 0 }));
        const tree = { type: 'split', direction: 'row', children, shares: [0.1, 1.4, 1.5] };
        localStorage.setItem('lssr2:game.test:desktop.layout', JSON.stringify({ version: 1, tree }));
    });
    await page.reload();
    await page.locator('.lssr-edit').click();
    const bars = page.getByRole('separator', { name: 'Resize' });
    const positions = () => bars.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().left));
    const [first, second] = await positions();
    await bars.first().press('ArrowRight');
    const [moved, fixed] = await positions();
    expect(moved).toBeCloseTo(first + 24, 0);
    expect(fixed).toBeCloseTo(second, 0);
});

test('mission totals refresh when a hidden mission list becomes visible again', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    const total = page.locator('.lssr-list-foot b').first();
    await expect(total).toHaveText('1');
    await page.getByRole('tab', { name: 'Chat' }).click();
    await page.locator('#missions-panel-body').evaluate(async body => {
        const entry = document.createElement('div');
        entry.className = 'missionSideBarEntry';
        entry.innerHTML = '<div class="panel">Another mission</div>';
        body.append(entry);
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    await page.getByRole('tab', { name: 'Missions' }).click();
    await expect(total).toHaveText('2');
    await expect(page.locator('#missions-panel-body .lssr-list-new')).toHaveCount(0, { timeout: 500 });
});

test('single tiles keep a name when their tab is absent and station filters clear native controls', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    await expect(page.getByRole('tabpanel', { name: 'Missions' })).toBeVisible();
    await page.getByRole('tab', { name: 'Buildings' }).click();
    const geometry = await page.locator('#building_panel_body').evaluate(body => {
        const button = body.querySelector('button')!.getBoundingClientRect();
        const filters = body.querySelector('#btn-group-building-select')!.getBoundingClientRect();
        return { overlap: button.bottom - filters.top, clipped: body.getBoundingClientRect().left - filters.left };
    });
    expect(geometry.overlap).toBeLessThanOrEqual(0);
    expect(geometry.clipped).toBeLessThanOrEqual(0);
    await expect(page.locator('#lssr-tile-map')).toHaveAccessibleName('Map');
});

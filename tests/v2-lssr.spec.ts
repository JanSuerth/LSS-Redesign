import type { Page } from '@playwright/test';
import { fulfillFixture } from './read-fixture.ts';
import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { skins } from '../src/v2/modules/skins/tokens.ts';

// The LSSR window (#171) on the synthetic overview: header item, tabs, and the Layout tab driving the panel desktop.
let script: string;

test.beforeAll(async () => {
    script = await buildV2();
});

test.beforeEach(async ({ context, page }) => {
    await context.route('https://game.test/**', route => {
        const { pathname } = new URL(route.request().url());
        return fulfillFixture(route, pathname, { '/': 'overview.html' });
    });
    await context.addInitScript(source => {
        window.unsafeWindow = window;
        new Function(source)();
    }, script);
    await page.setViewportSize({ width: 1440, height: 860 });
});

const open = async (page: Page) => {
    await page.getByRole('button', { name: 'LSSR' }).click();
    return page.getByRole('dialog', { name: 'LSS-Redesign' });
};

test('the header item opens the LSSR window with its settings categories, and Escape closes it', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    const item = page.getByRole('button', { name: 'LSSR' });
    await expect(item).toHaveAttribute('aria-expanded', 'false');
    const window = await open(page);
    await expect(window).toBeVisible();
    await expect(item).toHaveAttribute('aria-expanded', 'true');
    await expect(window.getByRole('tab')).toHaveText(['Layout', 'Mission list & chat', 'Mission window', 'Features', 'Skins', 'Language & updates', 'Backup', 'Changelog']);
    await expect(window.getByRole('tab', { name: 'Layout' })).toBeFocused();
    // Arrow keys move between the tabs.
    await page.keyboard.press('ArrowDown');
    await expect(window.getByRole('tab', { name: 'Mission list & chat' })).toHaveAttribute('aria-selected', 'true');
    await window.getByRole('tab', { name: 'Skins' }).click();
    await expect(window.getByRole('tabpanel').getByRole('group', { name: 'Skin' }).getByRole('radio')).toHaveCount(skins.length);
    await window.getByRole('tab', { name: 'Language & updates' }).click();
    // The language: Automatic and each locale file.
    await expect(window.getByRole('tabpanel').getByRole('group', { name: 'Language' }).getByRole('radio')).toHaveCount(4);
    // No backdrop: the desktop beside it stays usable.
    expect(await page.evaluate(() => document.elementFromPoint(20, 400)?.closest('#lssr-desktop') !== null)).toBe(true);
    await page.keyboard.press('Escape');
    await expect(window).toBeHidden();
    await expect(item).toBeFocused();
    await expect(item).toHaveAttribute('aria-expanded', 'false');
});

test('a narrow settings window keeps every category reachable without horizontal scrolling', async ({ page }) => {
    await page.goto('https://game.test/?lang=de&theme=dark');
    const dialog = await open(page);
    const tabs = dialog.getByRole('tablist');
    await expect(tabs).toHaveAttribute('aria-orientation', 'vertical');
    const left = (await dialog.locator('[data-edge="w"]').boundingBox())!;
    await page.mouse.move(left.x + 4, left.y + 100);
    await page.mouse.down();
    await page.mouse.move(left.x + 350, left.y + 100, { steps: 5 });
    await page.mouse.up();
    await expect(tabs).toHaveAttribute('aria-orientation', 'horizontal');
    await tabs.getByRole('tab').first().focus();
    for (const tab of await tabs.getByRole('tab').all()) {
        await expect(tab).toBeFocused();
        await expect(tab).toHaveAttribute('aria-selected', 'true');
        expect(await dialog.getByRole('tabpanel').evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
        await page.keyboard.press('ArrowRight');
    }
    await expect(tabs.getByRole('tab').first()).toBeFocused();
});

test('compact SimModus rows keep native controls and remember the choice', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    const row = page.locator('.missionSideBarEntry > .panel').first();
    const prepare = () => row.evaluate(panel => {
        panel.querySelector('[data-native-action]')?.remove();
        panel.querySelector('.panel-heading')!.innerHTML =
            '<a href="#" class="mission-alarm-button">Alarm</a>'
            + '<a href="#" class="map_position_mover">Training exercise <small>Example street</small></a>'
            + '<span class="mission_overview_countdown">04:12</span>';
    });
    await prepare();
    const address = row.locator('.map_position_mover small');
    const height = () => row.evaluate(panel => panel.getBoundingClientRect().height);
    const window = await open(page);
    await window.getByRole('tab', { name: 'Mission list & chat' }).click();
    const compact = window.getByLabel('Compact mission rows in SimModus');
    await expect(compact).not.toBeChecked();
    const normal = await height();
    const nodes = await row.evaluateHandle(panel => [...panel.querySelectorAll('a, small, span, .progress-bar')]);
    await compact.press('Space');
    await expect(compact).toBeChecked();
    await expect(address).toHaveCSS('clip-path', 'inset(50%)');
    await expect(row.getByRole('link', { name: /Example street/u })).toBeVisible();
    await expect(row.locator('.mission-alarm-button')).toHaveCSS('height', '24px');
    await expect(row.getByText('04:12')).toBeVisible();
    expect(await height()).toBeLessThan(normal);
    expect(await row.evaluate((panel, original) => original.every((node, i) =>
        panel.querySelectorAll('a, small, span, .progress-bar')[i] === node), nodes)).toBe(true);

    await page.reload();
    await prepare();
    await expect(address).toHaveCSS('clip-path', 'inset(50%)');
    await open(page);
    await window.getByRole('tab', { name: 'Mission list & chat' }).click();
    await expect(compact).toBeChecked();
    await compact.uncheck();
    await expect(address).toHaveCSS('clip-path', 'none');
    expect(await height()).toBe(normal);
});

test('compact rows follow other tabs and leave the Game skin alone', async ({ context, page }) => {
    const other = await context.newPage();
    await Promise.all([page, other].map(tab => tab.goto('https://game.test/?lang=en')));
    const window = await open(page);
    await window.getByRole('tab', { name: 'Mission list & chat' }).click();
    const compact = window.getByLabel('Compact mission rows in SimModus');
    const row = other.locator('.missionSideBarEntry > .panel').first();
    await compact.check();
    await expect(row).toHaveCSS('min-height', '36px');
    await window.getByRole('tab', { name: 'Skins' }).click();
    await window.getByRole('radio', { name: /Game/u }).check();
    await expect(row).toHaveCSS('display', 'block');
    await expect(row).not.toHaveCSS('min-height', '36px');
    await window.getByRole('radio', { name: /SimModus/u }).check();
    await expect(row).toHaveCSS('min-height', '36px');
    await (await open(other)).getByRole('tab', { name: 'Mission list & chat' }).click();
    await other.getByLabel('Compact mission rows in SimModus').uncheck();
    await window.getByRole('tab', { name: 'Mission list & chat' }).click();
    await expect(compact).not.toBeChecked();
});

test('the Layout tab shows and hides panels, and the game default brings them all back', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    const window = await open(page);
    const boxes = window.getByRole('group', { name: 'Panels' }).getByRole('checkbox');
    await expect(boxes).toHaveCount(5);
    for (const box of await boxes.all()) await expect(box).toBeChecked();

    await window.getByRole('checkbox', { name: 'Chat' }).uncheck();
    await expect(page.getByRole('tab', { name: 'Chat', exact: true })).toHaveCount(0);
    expect(await page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('lssr2:game.test:desktop.layout')!).tree)))
        .not.toContain('chat');
    await window.getByRole('checkbox', { name: 'Map' }).uncheck();
    await expect(page.locator('#lssr-desktop #lssr-tile-map')).toHaveCount(0);

    // Removing a panel by its grip updates the tab too.
    await page.locator('#lssr-desktop .lssr-edit').click();
    await page.getByRole('button', { name: 'Move Missions or open its menu' }).click();
    await page.getByRole('menuitem', { name: 'Remove Missions' }).click();
    await page.locator('#lssr-desktop-editor button').last().click();
    await expect(window.getByRole('checkbox', { name: 'Missions' })).not.toBeChecked();

    await window.getByRole('checkbox', { name: 'Chat' }).check();
    await expect(page.locator('#lssr-desktop #lssr-tile-chat')).toBeAttached();
    await window.getByRole('button', { name: 'Apply: Game default' }).click();
    for (const box of await boxes.all()) await expect(box).toBeChecked();
    await expect(window.getByRole('status')).toHaveText('“Game default” applied.');
    await expect(page.locator('#lssr-tile-map > #map_outer')).toBeVisible();
});

test('the LSSR window moves and resizes like a game window and opens where it was left', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    let window = await open(page);
    const before = (await window.boundingBox())!;
    // By default beside the right edge, below the header.
    expect(Math.round(before.x + before.width)).toBe(1440 - 35);
    const title = (await window.getByRole('heading', { name: 'LSS-Redesign' }).boundingBox())!;
    await page.mouse.move(title.x + 40, title.y + 10);
    await page.mouse.down();
    await page.mouse.move(title.x - 300, title.y + 90, { steps: 8 });
    await page.mouse.up();
    await expect.poll(async () => { const box = (await window.boundingBox())!; return [Math.round(box.x - before.x), Math.round(box.y - before.y)]; })
        .toEqual([-340, 80]);
    const left = (await window.locator('[data-edge="w"]').boundingBox())!;
    await page.mouse.move(left.x + 4, left.y + left.height / 2);
    await page.mouse.down();
    await page.mouse.move(left.x - 96, left.y + left.height / 2, { steps: 6 });
    await page.mouse.up();
    const moved = (await window.boundingBox())!;
    expect(Math.round(moved.width)).toBe(Math.round(before.width + 100));

    await page.reload();
    window = await open(page);
    await expect.poll(async () => { const box = (await window.boundingBox())!; return [box.x, box.y, box.width].map(Math.round); })
        .toEqual([moved.x, moved.y, moved.width].map(Math.round));
});

for (const theme of ['light', 'dark']) {
    test(`the LSSR window and header item pass axe in the ${theme} theme`, async ({ page }) => {
        await page.goto(`https://game.test/?lang=de${theme === 'dark' ? '&theme=dark' : ''}`);
        await page.getByRole('button', { name: 'LSSR' }).click();
        await expect(page.getByRole('dialog', { name: 'LSS-Redesign' })).toBeVisible();
        const results = await new AxeBuilder({ page }).include('#lssr-window').include('#lssr-menu-item').analyze();
        expect(results.violations).toEqual([]);
    });
}

test('a ready-made layout applies, and own layouts are saved, applied, overwritten, renamed and deleted', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    const window = await open(page);
    await window.getByRole('button', { name: 'Apply: Large map + tabs' }).click();
    await expect(page.locator('#lssr-desktop').getByRole('tab')).toHaveText(['Missions', 'Buildings', 'Chat', 'Radio']);
    await expect(window.getByRole('status').first()).toHaveText('“Large map + tabs” applied.');

    // Save it under a name.
    await window.getByRole('button', { name: '+ Save current layout' }).click();
    await window.getByRole('textbox', { name: 'Name' }).fill('Evening');
    await window.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(window.getByRole('list').nth(1).getByRole('listitem')).toHaveText([/Evening/]);
    await expect(window.getByRole('button', { name: 'Apply: Evening' })).toBeFocused();

    // Another layout, then back to the own one.
    await window.getByRole('button', { name: 'Apply: Three columns' }).click();
    await expect(page.locator('#lssr-desktop').getByRole('tab')).toHaveText(['Missions', 'Buildings']);
    await window.getByRole('button', { name: 'Apply: Evening' }).click();
    await expect(page.locator('#lssr-desktop').getByRole('tab')).toHaveText(['Missions', 'Buildings', 'Chat', 'Radio']);

    // Overwrite with the game default, rename, and it survives a reload.
    await window.getByRole('button', { name: 'Apply: Game default' }).click();
    await window.getByRole('button', { name: 'More actions for “Evening”' }).click();
    await window.getByRole('button', { name: 'Overwrite with current' }).click();
    await window.getByRole('button', { name: 'More actions for “Evening”' }).click();
    await window.getByRole('button', { name: 'Rename' }).click();
    await window.getByRole('textbox', { name: 'Name' }).fill('Night');
    await page.keyboard.press('Enter');
    await page.reload();
    const again = await open(page);
    await again.getByRole('button', { name: 'Apply: Large map + tabs' }).click();
    await again.getByRole('button', { name: 'Apply: Night' }).click();
    await expect(page.locator('#lssr-desktop').getByRole('tab')).toHaveCount(0);

    // Delete asks first.
    await again.getByRole('button', { name: 'More actions for “Night”' }).click();
    await again.getByRole('button', { name: 'Delete' }).click();
    await expect(again.getByText('Delete “Night”?')).toBeVisible();
    await again.getByRole('button', { name: 'Delete' }).click();
    await expect(again.getByText('No own layouts yet.')).toBeVisible();
    await expect(again.getByRole('button', { name: '+ Save current layout' })).toBeFocused();
});

test('restoring a fresh backup resets First Responder defaults and restores the original mission choice', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    const window = await open(page);
    const tab = (name: string) => window.getByRole('tab', { name }).click();
    await tab('Mission window');
    const original = window.getByLabel('Use the original mission window');
    await original.check();
    await tab('Features');
    await window.getByRole('switch', { name: 'First Responder' }).check();
    const mode = window.getByLabel('Dispatch mode');
    await expect(mode).toHaveValue('alarmNext');
    await tab('Backup');
    const [download] = await Promise.all([page.waitForEvent('download'), window.getByRole('button', { name: 'Download backup' }).click()]);
    const file = JSON.parse(readFileSync(await download.path(), 'utf8'));
    const restore = async () => {
        await tab('Backup');
        await window.getByLabel('Backup file').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
        await window.getByRole('button', { name: 'Restore', exact: true }).click();
        await tab('Mission window');
        await expect(original).toBeChecked();
        await tab('Features');
    };
    await tab('Mission window');
    await original.uncheck();
    await tab('Features');
    await mode.selectOption('alarm');
    await restore();
    await expect(mode).toHaveValue('alarmNext');

    // Older backups omitted these fields. Keep the current preferences in that case.
    delete file.settings.missionOriginal;
    delete file.settings.features.firstResponder.values['firstResponder.mode'];
    await mode.selectOption('alarm');
    await restore();
    await expect(mode).toHaveValue('alarm');
});

test('one invalid reply template rejects the whole backup before changing settings', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    const window = await open(page);
    await window.getByRole('tab', { name: 'Backup' }).click();
    const [download] = await Promise.all([page.waitForEvent('download'), window.getByRole('button', { name: 'Download backup' }).click()]);
    const file = JSON.parse(readFileSync(await download.path(), 'utf8'));
    file.settings.features.replyTemplates.values['mission.replyTemplates'] = [{ name: 'Valid', text: 'Ready' }, { name: 'Invalid', text: '' }];
    await window.getByLabel('Backup file').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
    await expect(window.getByRole('status').last()).toHaveText('This file is not an LSS-Redesign v2 backup.');
    await expect(window.getByRole('button', { name: 'Restore', exact: true })).toBeHidden();
});

test('a backup holds layout, own layouts and window places, and restores them with or without the places', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    let window = await open(page);
    await window.getByRole('button', { name: 'Apply: Three columns' }).click();
    await window.getByRole('tab', { name: 'Mission list & chat' }).click();
    await expect(window.getByRole('radio', { name: 'Coloured bar' })).toBeChecked();
    await window.getByRole('radio', { name: 'Icon', exact: true }).check();
    await window.getByLabel('Compact mission rows in SimModus').check();
    await window.getByRole('tab', { name: 'Layout' }).click();
    await window.getByRole('button', { name: '+ Save current layout' }).click();
    await window.getByRole('textbox', { name: 'Name' }).fill('Mine');
    await page.keyboard.press('Enter');
    await page.evaluate(() => localStorage.setItem('lssr2:game.test:windows.places', JSON.stringify({
        version: 1, places: { missions: { x: 0.1, y: 0.1, width: 0.5, height: 0.5 } } })));
    await window.getByRole('tab', { name: 'Backup' }).click();
    const [download] = await Promise.all([page.waitForEvent('download'), window.getByRole('button', { name: 'Download backup' }).click()]);
    expect(download.suggestedFilename()).toMatch(/^lss-redesign-v2-game\.test-\d{4}-\d{2}-\d{2}\.json$/u);
    const text = readFileSync(await download.path(), 'utf8');
    const file = JSON.parse(text);
    expect(file).toMatchObject({ format: 'lss-redesign-v2', version: 1, edition: 'game.test', settings: { skin: 'sim', compactMissions: true, missionStatus: 'shape' } });
    expect(file.presets.presets.map((preset: { name: string }) => preset.name)).toEqual(['Mine']);
    expect(Object.keys(file.windows.places)).toEqual(['missions']);

    // Everything changes, then the backup comes back without the window places.
    await page.evaluate(() => {
        localStorage.removeItem('lssr2:game.test:desktop.presets');
        localStorage.setItem('lssr2:game.test:windows.places', JSON.stringify({ version: 1, places: {} }));
    });
    await page.reload();
    window = await open(page);
    await window.getByRole('tab', { name: 'Mission list & chat' }).click();
    await window.getByRole('radio', { name: 'Both', exact: true }).check();
    await window.getByLabel('Compact mission rows in SimModus').uncheck();
    await window.getByRole('tab', { name: 'Layout' }).click();
    await window.getByRole('button', { name: 'Apply: Game default' }).click();
    await window.getByRole('tab', { name: 'Backup' }).click();
    await window.getByLabel('Backup file').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(text) });
    await expect(window.getByText('Contains: layout, 1 own layouts, window positions for 1 window types.')).toBeVisible();
    await window.getByRole('checkbox', { name: 'Restore window positions' }).uncheck();
    await window.getByRole('button', { name: 'Restore', exact: true }).click();
    await expect(window.getByRole('status').last()).toHaveText('Backup restored.');
    await expect(page.locator('#lssr-desktop').getByRole('tab')).toHaveText(['Missions', 'Buildings']);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('lssr2:game.test:windows.places')!).places)).toEqual({});
    await window.getByRole('tab', { name: 'Mission list & chat' }).click();
    await expect(window.getByRole('radio', { name: 'Icon', exact: true })).toBeChecked();
    await expect(page.locator('#missions_outer')).toHaveAttribute('data-lssr-status', 'shape');
    await expect(window.getByLabel('Compact mission rows in SimModus')).toBeChecked();
    await expect(page.locator('#missions_outer')).toHaveAttribute('data-lssr-compact', '');
    await window.getByRole('tab', { name: 'Layout' }).click();
    await expect(window.getByRole('button', { name: 'Apply: Mine' })).toBeVisible();

    // Files of another edition, from v1, or anything else are refused.
    const refuse = async (content: string, message: string) => {
        await window.getByRole('tab', { name: 'Backup' }).click();
        await window.getByLabel('Backup file').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(content) });
        await expect(window.getByRole('status').last()).toHaveText(message);
        await expect(window.getByRole('button', { name: 'Restore', exact: true })).toBeHidden();
    };
    await refuse(JSON.stringify({ ...file, edition: 'www.missionchief.com' }), 'This backup belongs to www.missionchief.com, not to this game edition.');
    await refuse(JSON.stringify({ format: 'lss-redesign-settings', schema: 3 }), 'Files from version 1 cannot be imported.');
    await refuse(JSON.stringify({ ...file, presets: undefined }), 'This file is not an LSS-Redesign v2 backup.');
    await refuse(JSON.stringify({ ...file, layout: { version: 1, tree: {} } }), 'This file is not an LSS-Redesign v2 backup.');
    await refuse(JSON.stringify({ ...file, settings: { ...file.settings, missionLayouts: {} } }), 'This file is not an LSS-Redesign v2 backup.');
    const incomplete = structuredClone(file);
    delete incomplete.windows.places.missions.height;
    await refuse(JSON.stringify(incomplete), 'This file is not an LSS-Redesign v2 backup.');
    await refuse('not json', 'This file is not an LSS-Redesign v2 backup.');
});

test('a backup holds the language and each feature with its own settings, and restores only what is known and valid', async ({ page }) => {
    // The page is German, the stored choice English: the file must hold the choice, not the page's language.
    await page.goto('https://game.test/?lang=de');
    await page.evaluate(() => {
        const set = (key: string, value: unknown) => localStorage.setItem(`lssr2:game.test:${key}`, JSON.stringify(value));
        set('language', 'en');
        set('feature.firstResponder', true);
        set('firstResponder.mode', 'alarm');
        set('firstResponder.types', [3, 'x', -1, 7]);
    });
    await page.reload();
    const window = await open(page);
    await expect(page.locator('html')).toHaveAttribute('lang', 'de');
    await window.getByRole('tab', { name: 'Backup' }).click();
    const [download] = await Promise.all([page.waitForEvent('download'), window.getByRole('button', { name: 'Download backup' }).click()]);
    const file = JSON.parse(readFileSync(await download.path(), 'utf8'));
    expect(file.settings.language).toBe('en');
    expect(file.settings.features).toEqual({
        clearSelection: { on: false, values: {} },
        vehicleSuggestion: { on: false, values: {} },
        replyTemplates: { on: false, values: { 'mission.replyTemplates': [] } },
        firstResponder: { on: true, values: { 'firstResponder.mode': 'alarm', 'firstResponder.types': [3, 7], 'firstResponder.hotkey': '' } },
    });

    // The player changes everything in the open window, then restores the file: the open tabs show the restored
    // values again, without a reload.
    await window.getByRole('tab', { name: 'Features' }).click();
    await window.getByLabel('Dispatch mode').selectOption('alarmNext');
    await window.getByRole('switch', { name: 'First Responder' }).uncheck();
    await window.getByRole('tab', { name: 'Language & updates' }).click();
    await window.getByRole('radio', { name: 'Automatic' }).check();
    const restore = async (content: unknown) => {
        await window.getByRole('tab', { name: 'Backup' }).click();
        await window.getByLabel('Backup file').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(content)) });
        await window.getByRole('button', { name: 'Restore', exact: true }).click();
        await expect(window.getByRole('status').last()).toHaveText('Backup restored.');
    };
    await restore(file);
    await window.getByRole('tab', { name: 'Language & updates' }).click();
    await expect(window.getByRole('radio', { name: 'English' })).toBeChecked();
    await window.getByRole('tab', { name: 'Features' }).click();
    await expect(window.getByRole('switch', { name: 'First Responder' })).toBeChecked();
    await expect(window.getByLabel('Dispatch mode')).toHaveValue('alarm');

    // Each value passes its check; unknown features, keys and languages are skipped.
    const stored = () => page.evaluate(() => Object.fromEntries(Object.keys(localStorage)
        .filter(key => /^lssr2:game\.test:(?:language|feature\.|firstResponder\.|unknown)/u.test(key))
        .map(key => [key.slice('lssr2:game.test:'.length), JSON.parse(localStorage.getItem(key)!)])));
    const odd = structuredClone(file);
    odd.settings.language = 'xx';
    odd.settings.compactMissions = 'true';
    odd.settings.features.firstResponder.values['firstResponder.hotkey'] = 'F';
    odd.settings.features.firstResponder.values['firstResponder.other'] = 'kept out';
    odd.settings.features.unknown = { on: true, values: { 'unknown.key': 1 } };
    await restore(odd);
    await expect(page.locator('#missions_outer')).not.toHaveAttribute('data-lssr-compact', '');
    expect(await stored()).toEqual({
        language: 'auto',
        'feature.firstResponder': true,
        'feature.clearSelection': false,
        'feature.vehicleSuggestion': false,
        'feature.replyTemplates': false,
        'firstResponder.mode': 'alarm',
        'firstResponder.types': [3, 7],
        'firstResponder.hotkey': '',
    });

    // A malformed feature entry changes nothing, and never switches the feature off.
    for (const entry of [[], { values: { 'firstResponder.mode': 'alarmNext' } }, { on: 'no' }]) {
        await restore({ ...file, settings: { ...file.settings, features: { firstResponder: entry } } });
        expect((await stored())['feature.firstResponder']).toBe(true);
    }
    expect((await stored())['firstResponder.mode']).toBe('alarmNext');
});

test('an empty desktop cannot erase an existing layout or claim to save a new one', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    const window = await open(page);
    const save = window.getByRole('button', { name: '+ Save current layout' });
    await save.click();
    await window.getByRole('textbox', { name: 'Name' }).fill('Evening');
    await page.keyboard.press('Enter');
    for (const box of await window.getByRole('group', { name: 'Panels' }).getByRole('checkbox').all()) await box.uncheck();
    await window.getByRole('button', { name: 'More actions for “Evening”' }).click();
    await window.getByRole('button', { name: 'Overwrite with current' }).click();
    await expect(window.locator('[data-preset]')).toHaveCount(1);
    await save.click();
    await expect(window.getByRole('status')).toHaveText('Show at least one panel before saving a layout.');
    await page.reload();
    await open(page);
    await window.getByRole('button', { name: 'Apply: Evening' }).click();
    await expect(page.locator('#lssr-tile-map > #map_outer')).toBeVisible();
});

test('a full preset list rejects the next save before it can be lost on reload', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    await page.evaluate(() => {
        const tree = { type: 'stack', panels: ['map'], active: 0 };
        const presets = Array.from({ length: 30 }, (_, i) => ({ id: 'own-' + i, name: 'Layout ' + i, tree }));
        localStorage.setItem('lssr2:game.test:desktop.presets', JSON.stringify({ version: 1, presets }));
    });
    const window = await open(page);
    await window.getByRole('button', { name: '+ Save current layout' }).click();
    await expect(window.getByRole('status')).toHaveText('You have 30 layouts. Delete one before saving another.');
    await expect(window.getByRole('textbox', { name: 'Name' })).toHaveCount(0);
});

test('a remote template update keeps an unfinished reply template', async ({ context, page }) => {
    await page.goto('https://game.test/?lang=en');
    const dialog = await open(page);
    await dialog.getByRole('tab', { name: 'Features' }).click();
    await dialog.locator('#lssr-feature-replyTemplates').check();
    const draft = dialog.locator('.lssr-feature textarea');
    await draft.fill('Unfinished');
    const other = await context.newPage();
    await other.goto('https://game.test/?lang=en');
    await other.evaluate(() => localStorage.setItem('lssr2:game.test:mission.replyTemplates',
        JSON.stringify([{ name: 'Remote template', text: 'Ready' }])));
    await expect(dialog.getByRole('button', { name: 'Remote template', exact: true })).toBeVisible();
    await expect(draft).toHaveValue('Unfinished');
});

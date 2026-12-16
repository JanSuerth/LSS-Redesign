import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { buildV2 } from '../scripts/build-v2.mts';
import type { Item } from '../src/v2/modules/mission-window/types.ts';
import { fulfillFixture, readFixture } from './read-fixture.ts';

let script: string;
test.beforeAll(async () => { script = await buildV2(); });

const fixture = `<div id="col_left" class="col-lg-6">
    <div id="mission_reload_request_1"><a href="/missions/1" data-count="reload">Refresh</a></div>
    <a id="mission_finish_now_btn" href="/missions/1/finish" data-count="finish" data-confirm="Confirm charge">Finish for 2 coins</a>
    <a id="mission_alliance_share_btn" href="/missions/1/alliance" data-count="share">Share</a>
    <a href="/missions/1/backalarm/driving" data-count="driving">Recall driving</a>
    <a href="/missions/1/backalarm" data-count="recall">Recall all</a>
    <button class="missing_vehicles_load" type="button" disabled data-count="load">More</button></div>`;

async function open(page: Page, options: Partial<Item> = {}, params = 'kind=own&theme=dark') {
    await page.route('https://game.test/**', route => {
        const { pathname } = new URL(route.request().url());
        if (pathname === '/missions/1') return route.fulfill({
            contentType: 'text/html',
            body: readFixture('mission.html').replace('<div id="col_left" class="col-lg-6"></div>', fixture),
        });
        return fulfillFixture(route, pathname, {});
    });
    const root: Item = { kind: 'panel', panel: 'actions', view: 'compact', quickPosition: 'header',
        quick: ['reload', 'help', 'recall', 'share'], ...options };
    await page.addInitScript(({ source, root }) => {
        window.unsafeWindow = window;
        document.addEventListener('click', event => {
            const node = (event.target as Element).closest<HTMLElement>('[data-count],#mission_help,#group_max_distance a');
            if (!node) return;
            event.preventDefault();
            if (node.dataset.confirm && !confirm(node.dataset.confirm)) return;
            document.body.dataset.presses = (document.body.dataset.presses ?? '') + (node.dataset.count || node.textContent) + ',';
        });
        if (!localStorage.getItem('lssr2:game.test:mission.presets')) {
            const id = 'own-actions';
            localStorage.setItem('lssr2:game.test:mission.presets', JSON.stringify({
                version: 1, active: id, personal: [{ id, name: 'Actions', root, navigation: 'footer' }],
            }));
        }
        new Function(source)();
    }, { source: script, root });
    await page.goto('https://game.test/missions/1?missionType=1&lang=en&unitTables&distance&' + params);
    await expect(page.locator('.mw-action-list')).toBeVisible();
}

test('overview and quick access forward just one press, retain paid confirmation and reject synthetic events', async ({ page }) => {
    await open(page, { quick: ['finish', 'reload', 'recall'] });
    const bar = page.locator('.mission_header_info .mw-quick');
    const finish = bar.locator('[data-mw-action=finish]');
    await expect(finish).toHaveAttribute('title', /coins/i);
    await finish.evaluate(button => (button as HTMLElement).click());
    expect(await page.locator('body').getAttribute('data-presses')).toBeNull();
    page.once('dialog', async dialog => { await dialog.dismiss(); });
    await finish.click();
    expect(await page.locator('body').getAttribute('data-presses')).toBeNull();
    page.once('dialog', async dialog => { await dialog.accept(); });
    await page.locator('.mw-action-list [data-mw-action=finish]').press('Enter');
    await bar.locator('[data-mw-action=reload]').click();
    await bar.locator('[data-mw-action=recall]').click();
    await expect(page.locator('body')).toHaveAttribute('data-presses', 'finish,reload,recall,');
    await page.locator('#mission_finish_now_btn').evaluate(el => el.setAttribute('aria-disabled', 'true'));
    await expect(finish).toBeDisabled();
    await page.locator('#mission_reload_request_1').evaluate(el => { el.setAttribute('hidden', ''); });
    await expect(bar.locator('[data-mw-action=reload]')).toBeDisabled();
    await page.locator('[data-count=recall]').evaluate(el => el.remove());
    await expect(bar.locator('[data-mw-action=recall]')).toBeDisabled();
    await expect(page.locator('body')).toHaveAttribute('data-presses', 'finish,reload,recall,');
});

test('filter preferences persist per layout and remain separate from shortcuts', async ({ page }) => {
    await open(page, { quickPosition: 'footer', buttonStyle: 'both', hiddenColumns: ['recall'],
        columns: ['share', 'help', 'finish'], disabledOptions: ['unavailable'] });
    const list = page.locator('.mw-action-list');
    const bar = page.locator('.mw-navigation .mw-quick');
    await expect(list.locator('details').first()).toHaveAttribute('data-category', 'alliance');
    await expect(list.locator('[data-entry=recall]')).toBeHidden();
    await expect(list.locator('[data-entry=load]')).toBeHidden();
    await expect(bar.locator('[data-mw-action=recall]')).toBeEnabled();
    await list.locator('input').fill('coins');
    await expect(list.locator('.mw-action-row:visible')).toHaveCount(1);
    await list.locator('[data-entry=finish] button[aria-pressed]').click();
    await list.locator('input').clear();
    await list.locator('.mw-action-filters button').click();
    await page.reload();
    await expect(list.locator('.mw-action-row:visible')).toHaveCount(1);
    await expect(list.locator('[data-entry=finish]')).toBeVisible();
    await expect(bar.locator('button')).toHaveCount(4);
    await expect(bar.locator('[data-mw-action=finish]')).toHaveCount(0);
    await list.locator('.mw-action-filters button').click();
    await list.locator('details[data-category=mission] summary').click();
    await expect(list.locator('[data-entry=finish]')).toBeHidden();
    await page.locator('#mw-layout').selectOption('sim');
    await expect(page.locator('.mission_header_info .mw-quick button')).toHaveCount(4);
    await expect(page.locator('.mw-action-filters button').first()).toHaveAttribute('aria-pressed', 'false');
    await page.locator('#mw-layout').selectOption('own-actions');
    await expect(list.locator('[data-entry=finish]')).toBeHidden();
    await expect(page.locator('.mw-action-options')).toHaveCount(1);
    await expect(page.locator('#mission_finish_now_btn')).toHaveCount(1);
});

test('alliance status, dynamic availability, narrow tiles and shortcut placement', async ({ page }) => {
    await page.setViewportSize({ width: 760, height: 660 });
    await open(page, { view: 'table', quickPosition: 'panel', disabledOptions: ['search', 'completed'] }, 'kind=alliance&theme=light&gameFrame');
    const list = page.locator('.mw-action-list');
    await expect(list.locator('input')).toHaveCount(0);
    await expect(list.locator('[data-entry=share]')).toBeHidden();
    await expect(page.locator('.mw-live > .mw-quick [data-mw-action=share]')).toBeDisabled();
    await expect(list.locator('[data-mw-action=load]')).toBeDisabled();
    await page.locator('[data-count=load]').evaluate(el => el.removeAttribute('disabled'));
    await list.locator('[data-mw-action=load]').click();
    await expect(page.locator('body')).toHaveAttribute('data-presses', 'load,');
    expect(await list.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
});

test('selection menus recheck status before activation and never substitute another vehicle', async ({ page }) => {
    await open(page, { view: 'native', quick: ['distance', 'requests'] });
    const bar = page.locator('.mw-quick');
    await bar.locator('[data-mw-action=distance]').click();
    const dialog = page.locator('dialog.mw-action-options');
    await dialog.getByRole('button', { name: '10 km', exact: true }).click();
    await expect(page.locator('body')).toHaveAttribute('data-presses', '10 km,');
    await bar.locator('[data-mw-action=requests]').click();
    await page.locator('#vehicle_row_12 .building_list_fms').evaluate(el => { el.setAttribute('class', 'building_list_fms building_list_fms_4'); el.textContent = '4'; });
    await dialog.getByRole('button', { name: /Engine/ }).click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(bar.locator('[data-mw-action=requests]')).toBeDisabled();
    await expect(page.locator('body')).toHaveAttribute('data-presses', '10 km,');
});

test('SimModus keeps the original mission help link mounted even while actions are in a background tab', async ({ page }) => {
    await open(page);
    const original = await page.locator('#mission_help').elementHandle();
    await page.locator('#mw-layout').selectOption('sim');
    const help = page.locator('.mw-live[data-panel=help]');
    await expect(help.locator('#mission_help')).toBeVisible();
    await expect(help.locator(':scope > .mw-empty')).toBeHidden();
    await expect(page.locator('.mw-action-list')).toBeHidden();
    await page.locator('.mission_header_info [data-mw-action=help]').click();
    await expect(page.locator('body')).toHaveAttribute('data-presses', '?,');
    expect(await original.evaluate(node => document.getElementById('mission_help') === node)).toBe(true);
    await expect(help.locator('#mission_help')).toBeVisible();
});

test('native group and individual recalls remain separate and require choosing one target', async ({ page }) => {
    await open(page, { quick: ['groupRecall', 'unitRecall'] });
    await page.locator('#vehicle_row_11 td:last-child').evaluate(cell => {
        const link = document.createElement('a');
        link.href = '/vehicles/11/backalarm';
        link.dataset.count = 'individual';
        link.textContent = 'Recall';
        cell.append(link);
    });
    const bar = page.locator('.mw-quick');
    await bar.locator('[data-mw-action=groupRecall]').click();
    const dialog = page.locator('dialog.mw-action-options');
    expect(await page.locator('body').getAttribute('data-presses')).toBeNull();
    await dialog.getByRole('button', { name: 'Recall driving' }).click();
    await bar.locator('[data-mw-action=unitRecall]').click();
    await dialog.getByRole('button', { name: /Patrol/ }).click();
    await expect(page.locator('body')).toHaveAttribute('data-presses', 'driving,individual,');
});

test.describe('framed touch interaction', () => {
    test.use({ hasTouch: true });
    test('a tap activates one native control and missing actions stay unavailable', async ({ page }) => {
        await open(page, { buttonStyle: 'text' });
        await page.route('https://game.test/host', route => route.fulfill({
            contentType: 'text/html',
            body: '<iframe width="580" height="760" title="Mission" src="/missions/1?kind=own&lang=en&theme=light"></iframe>',
        }));
        await page.goto('https://game.test/host');
        const view = page.frameLocator('iframe');
        const bar = view.locator('.mw-quick');
        await bar.locator('[data-mw-action=share]').tap();
        await expect(view.locator('body')).toHaveAttribute('data-presses', 'share,');
        await expect(bar.locator('[data-mw-action=help]')).toBeDisabled();
        await view.locator('#mission_general_info').evaluate(el => {
            el.insertAdjacentHTML('beforeend', '<div class="mw-catalog"><a href="/einsaetze/2">Other type</a></div>');
        });
        await view.locator('[data-count=share]').evaluate(el => el.remove());
        await expect(bar.locator('[data-mw-action=share]')).toBeDisabled();
        await expect(bar.locator('[data-mw-action=help]')).toBeDisabled();
        await expect(view.locator('body')).toHaveAttribute('data-presses', 'share,');
    });
});

test('the First Responder shortcut is inert while a native action is being chosen', async ({ page }) => {
    await page.addInitScript(() => {
        localStorage.setItem('lssr2:game.test:feature.firstResponder', 'true');
        localStorage.setItem('lssr2:game.test:firstResponder.types', '[8]');
        localStorage.setItem('lssr2:game.test:firstResponder.hotkey', '"f"');
    });
    await open(page, { quick: ['distance'] }, 'kind=own&vehicleTable&firstResponder=own');
    await page.locator('.mw-quick [data-mw-action=distance]').click();
    await expect(page.locator('dialog.mw-action-options')).toBeVisible();
    await page.keyboard.press('f');
    expect(await page.evaluate(() => window.__firstResponderActions)).toEqual([]);
    await page.keyboard.press('Escape');
    await page.keyboard.press('f');
    expect(await page.evaluate(() => window.__firstResponderActions)).toEqual(['select:1', 'alarmNext']);
});

test('SimModus filters actions per session and counts live requests without dispatching', async ({ page }) => {
    await open(page, {}, 'kind=alliance&theme=light');
    await page.selectOption('#mw-layout', 'sim');
    await page.locator('.mw-sim-frame > .mw-tabs > .mw-tabbar button').nth(3).click();
    const list = page.locator('.mw-action-list');
    const rail = list.locator('.mw-action-rail');
    const only = list.getByRole('button', { name: 'Available only' });
    const done = list.getByRole('button', { name: 'Show done' });
    await expect(only).toHaveAttribute('aria-pressed', 'true');
    await expect(done).toHaveAttribute('aria-pressed', 'true');
    await expect(list.locator('[data-entry=load]')).toBeHidden();
    await expect(list.locator('[data-entry=share]')).toBeVisible();
    await done.click();
    await expect(list.locator('[data-entry=share]')).toBeHidden();
    await only.press('Enter');
    await expect(list.locator('[data-entry=load]')).toBeVisible();
    const urgent = rail.locator('[data-group=open]');
    await expect(urgent.locator('b')).toHaveText('2');
    await urgent.click();
    await expect(list.locator('.mw-action-row:visible')).toHaveCount(2);
    await page.locator('#vehicle_row_11 .building_list_fms').evaluate(el =>
        el.classList.replace('building_list_fms_4', 'building_list_fms_5'));
    await expect(urgent.locator('b')).toHaveText('3');
    await expect(rail.locator('[data-group=radio] b')).toHaveText('2');
    await list.locator('input').fill('Missing action');
    await expect(list.locator('.mw-empty')).toBeVisible();
    await page.reload();
    await expect(only).toHaveAttribute('aria-pressed', 'false');
    await expect(done).toHaveAttribute('aria-pressed', 'false');
    await expect(urgent).toHaveAttribute('aria-pressed', 'true');
    await expect(list.locator('input')).toHaveValue('');
    await urgent.focus();
    await page.locator('#mission_reload_request_1').evaluate(node => node.setAttribute('hidden', ''));
    await page.locator('.building_list_fms_5').evaluateAll(nodes => {
        for (const node of nodes) node.classList.replace('building_list_fms_5', 'building_list_fms_4');
    });
    await expect(urgent).toBeHidden();
    await expect(rail.locator('[data-group=all]')).toBeFocused();
    await expect(rail.locator('[data-group=all]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('body')).not.toHaveAttribute('data-presses');
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

for (const [width, theme] of [[1280, 'light'], [640, 'dark']] as const) {
    test('SimModus keeps paid confirmation and accessible action filters at ' + width, async ({ page }) => {
        await page.setViewportSize({ width, height: 760 });
        await open(page, {}, 'kind=own&theme=' + theme);
        await page.selectOption('#mw-layout', 'sim');
        await expect(page.locator('.mw-quick [data-mw-action=finish]')).toHaveCount(0);
        await page.locator('.mw-sim-frame > .mw-tabs > .mw-tabbar button').nth(3).click();
        const finish = page.locator('.mw-action-list [data-mw-action=finish]');
        await expect(finish).toBeVisible();
        await expect(finish).toContainText('Costs coins');
        await expect(finish).toHaveAccessibleName(/Costs coins/);
        await finish.evaluate(button => (button as HTMLElement).click());
        await expect(page.locator('body')).not.toHaveAttribute('data-presses');
        page.once('dialog', dialog => dialog.dismiss());
        await finish.click();
        await expect(page.locator('body')).not.toHaveAttribute('data-presses');
        page.once('dialog', dialog => dialog.accept());
        await finish.press('Enter');
        await expect(page.locator('body')).toHaveAttribute('data-presses', 'finish,');
        await page.locator('#mission_finish_now_btn').evaluate(el => el.setAttribute('aria-disabled', 'true'));
        await expect(finish).toBeDisabled();
        await page.locator('.mw-sim-frame > .mw-tabs > .mw-tabbar button').nth(3).click();
        const list = page.locator('.mw-action-list');
        await list.getByRole('button', { name: 'Available only' }).click();
        expect(await list.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
        const audit = await new AxeBuilder({ page }).include('.mw-action-list').include('.mw-quick')
            .withRules(['color-contrast', 'button-name', 'label-content-name-mismatch']).analyze();
        expect(audit.violations.map(rule => [rule.id, rule.nodes[0].target])).toEqual([]);
        await page.locator('#mw-edit').click();
        const editor = page.locator('.lssr-mw-editor');
        await expect(editor.locator('.mw-quick [data-mw-action=finish]')).toHaveCount(0);
        await expect(editor.locator('.mw-action-rail')).toHaveJSProperty('inert', true);
        await expect(page.locator('body')).toHaveAttribute('data-presses', 'finish,');
    });
}

test('SimModus exposes distance choices while its own vehicle filters are folded and respects native disabling', async ({ page }) => {
    await open(page);
    await page.selectOption('#mw-layout', 'sim');
    await page.locator('.mw-sim-frame > .mw-tabs > .mw-tabbar button').nth(3).click();
    const distance = page.locator('.mw-action-list [data-mw-action=distance]');
    const group = page.locator('#group_max_distance:not(.visible-xs)');
    await expect(group).toBeHidden();
    await expect(distance).toBeVisible({ timeout: 1500 });
    await group.locator('a').first().evaluate(node => node.setAttribute('aria-disabled', 'true'));
    await distance.click();
    const picker = page.locator('.mw-action-options');
    await expect(picker.getByRole('button', { name: '1 km', exact: true })).toBeDisabled();
    await group.locator('a').nth(1).evaluate(node => node.setAttribute('hidden', ''));
    await picker.getByRole('button', { name: '5 km', exact: true }).click();
    await expect(page.locator('body')).not.toHaveAttribute('data-presses');
    await picker.getByRole('button', { name: '10 km', exact: true }).click();
    await expect(page.locator('body')).toHaveAttribute('data-presses', '10 km,');
});

test('SimModus asks before spending coins when there is no native confirmation', async ({ page }) => {
    await open(page, {}, 'kind=own');
    await page.selectOption('#mw-layout', 'sim');
    await page.locator('#mission_finish_now_btn').evaluate(el => el.removeAttribute('data-confirm'));
    await page.locator('.mw-sim-frame > .mw-tabs > .mw-tabbar button').nth(3).click();
    const finish = page.locator('.mw-action-list [data-mw-action=finish]');
    const messages: string[] = [];
    page.on('dialog', async dialog => {
        messages.push(dialog.message());
        if (messages.length === 1) await dialog.dismiss();
        else await dialog.accept();
    });
    await finish.click();
    await expect(page.locator('body')).not.toHaveAttribute('data-presses');
    await finish.press('Enter');
    expect(messages).toEqual(Array(2).fill('Spend coins to finish this mission immediately?'));
    await expect(page.locator('body')).toHaveAttribute('data-presses', 'finish,');
});

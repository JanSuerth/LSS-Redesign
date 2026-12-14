import AxeBuilder from '@axe-core/playwright';
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { prepare } from './harness.ts';

// The mission list's layout (arrangement) and design (look) are separate choices (issue #146).
const origin = 'https://game.test';
const head = '#missions-panel-head';
const entry = '#missions-panel-body .missionSideBarEntry > .panel';
const setOption = (page: Page, name: string, value: string | boolean) => page.evaluate(([key, value]) => GM_setValue(`${location.origin}:${key}`, value),
    [`option.${name}`, value]);

async function open(context: BrowserContext, page: Page, { layout, design, theme = 'light', width = 1280 }: { layout?: string; design?: string; theme?: string; width?: number } = {}) {
    const harness = await prepare(context, { bridge: true });
    if (layout) harness.saved[`${origin}:option.missionList`] = layout;
    if (design) harness.saved[`${origin}:option.missionListDesign`] = design;
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`${origin}/?theme=${theme}`);
    const changelogClose = page.locator('.lssw-changelog-header button');
    if (await changelogClose.isVisible()) await changelogClose.click();
    return harness;
}

test('until chosen, the list keeps the Custom layout and design the redesign showed before', async ({ context, page }) => {
    const harness = await open(context, page);
    const body = page.locator('body');
    await expect(body).toHaveClass(/(^|\s)lssw-list-custom(\s|$)/u);
    await expect(body).toHaveClass(/(^|\s)lssw-list-look(\s|$)/u);
    await expect(body).not.toHaveAttribute('data-lssw-list-design');
    await expect(page.locator(`${head} + .lssw-mission-search`)).toHaveCount(1);
    expect(await page.locator(head).evaluate(node => getComputedStyle(node).borderTopLeftRadius)).toBe('8px');
    expect(harness.errors).toEqual([]);
});

test('the SimModus design keeps the game\'s arrangement and only changes the look', async ({ context, page }) => {
    const harness = await open(context, page, { layout: 'standard', design: 'sim' });
    const body = page.locator('body');
    await expect(body).toHaveAttribute('data-lssw-list-design', 'sim');
    await expect(body).not.toHaveClass(/(^|\s)lssw-list-(custom|look)(\s|$)/u);
    // Nothing moves: no search row, no actions menu, the game's filter toggle stays in its place.
    await expect(page.locator('.lssw-mission-search, .lssw-mission-menu, .lssw-filter-toggle')).toHaveCount(0);
    await expect(page.locator('#missions-panel-head #search_input_field_missions')).toHaveCount(1);
    // The mission is a row with a state stripe instead of a framed card; its native controls stay.
    const style = await page.locator(entry).first().evaluate(node => {
        const own = getComputedStyle(node);
        return { shadow: own.boxShadow, radius: own.borderTopLeftRadius, font: getComputedStyle(document.querySelector('#missions_outer')!).fontFamily };
    });
    expect(style.shadow).toContain('inset');
    expect(style.radius).toBe('0px');
    expect(style.font).toContain('Noto Sans');
    await expect(page.locator(`${entry} [data-native-action]`).first()).toBeVisible();
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

test('the list layout switches live and returns every moved node to the game\'s place', async ({ context, page }) => {
    await open(context, page);
    const search = page.locator('#search_input_field_missions');
    await expect(page.locator(`${head} + .lssw-mission-search`)).toHaveCount(1);
    await setOption(page, 'missionList', 'standard');
    await expect(page.locator('.lssw-mission-search, .lssw-mission-menu')).toHaveCount(0);
    expect(await search.evaluate(node => Boolean(node.closest('#missions-panel-head')))).toBe(true);
    // The Custom design stays on its own: the head keeps LSS-Redesign's frame in the game's arrangement.
    expect(await page.locator(head).evaluate(node => getComputedStyle(node).borderTopLeftRadius)).toBe('8px');
    await setOption(page, 'missionList', 'custom');
    await expect(page.locator(`${head} + .lssw-mission-search`)).toHaveCount(1);
});

test('the Standard design leaves the game\'s look to the Custom arrangement', async ({ context, page }) => {
    await open(context, page, { design: 'standard' });
    await expect(page.locator('body')).not.toHaveClass(/(^|\s)lssw-list-look(\s|$)/u);
    await expect(page.locator('body')).not.toHaveClass(/(^|\s)lssw-mission-cards(\s|$)/u);
    await expect(page.locator(`${head} + .lssw-mission-search`)).toHaveCount(1);
    expect(await page.locator(head).evaluate(node => getComputedStyle(node).borderTopLeftRadius)).toBe('0px');
});

for (const theme of ['light', 'dark']) {
    for (const width of [390, 1280]) {
        test(`axe: mission list in the SimModus design, ${theme}, ${width}px has no WCAG A/AA violations`, async ({ context, page }) => {
            await open(context, page, { layout: 'standard', design: 'sim', theme, width });
            await expect(page.locator('body')).toHaveAttribute('data-lssw-list-design', 'sim');
            const results = await new AxeBuilder({ page }).include('#missions_outer')
                .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
            expect(results.violations).toEqual([]);
        });
    }
}

// Synthetic missions the way the game lists them: one per state, the second with patients.
const addMissions = (page: Page) => page.evaluate(() => {
    const body = document.querySelector('#missions-panel-body')!;
    const list = document.createElement('div');
    list.id = 'mission_list';
    const states = [['unattended', 'red', 'danger'], ['attended', 'yellow', 'warning'], ['finishing', 'green', 'success']];
    list.innerHTML = states.map(([state, color, bar], index) => `
        <div class="missionSideBarEntry mission_visibility" data-mission-state-filter="${state}" id="mission_${900 + index}">
            <div class="panel panel-default mission_panel_${color}">
                <div class="panel-heading"><a href="#" class="btn btn-default btn-xs mission-alarm-button" data-native-action>Alarm</a>
                    <span class="glyphicon glyphicon-asterisk${index ? ' hidden' : ''}" id="mission_participant_new_${900 + index}"></span>
                    <a href="#" class="map_position_mover" id="mission_caption_${900 + index}">Synthetic mission ${index + 1}, <small id="mission_address_${900 + index}">1 Test Street, Testtown</small></a></div>
                <div class="panel-body"><div class="row"><div class="col-xs-1"><img class="mission_vehicle_state" src="/images/fire_rot.png" alt="${state}"></div>
                    <div class="col-xs-11"><div class="mission_overview_countdown">${index === 2 ? '' : '12:34'}</div>
                        <div class="progress mission_progress"><div class="progress-bar progress-bar-${bar}" style="width: ${30 * (index + 1)}%"></div></div>
                        <div id="mission_missing_${900 + index}" class="alert alert-danger">${index ? '' : '<b>Missing:</b> 1 fire engine'}</div>
                        <div id="mission_patients_${900 + index}" class="row">${index === 1 ? '<div id="patient_1"></div><div id="patient_2"></div>' : ''}</div>
                    </div></div></div>
            </div></div>`).join('');
    body.append(list);
});

test('the SimModus layout shows one row per mission, grouped by state, and leaves on switching back', async ({ context, page }) => {
    const harness = await open(context, page, { layout: 'sim', design: 'sim' });
    await addMissions(page);
    const body = page.locator('body');
    await expect(body).toHaveClass(/(^|\s)lssw-list-sim(\s|$)/u);
    await expect(body).toHaveClass(/(^|\s)lssw-list-grouped(\s|$)/u);
    await expect(body).not.toHaveClass(/(^|\s)lssw-list-(custom|look)(\s|$)/u);
    const groups = page.locator('#missions-panel-body > .lssw-list-group');
    await expect(groups).toHaveCount(3);
    await expect(groups.nth(0)).toHaveAttribute('data-count', '1');
    await expect(groups.nth(0)).toHaveText(/Dispatch needed|Disponierung erforderlich/u);
    const rows = page.locator('#mission_list .missionSideBarEntry > .panel');
    const first = await rows.first().evaluate(node => ({ display: getComputedStyle(node).display, height: node.getBoundingClientRect().height }));
    expect(first.display).toBe('grid');
    expect(first.height).toBeLessThan(60);
    // Patients come from the game's patient list; the details stay hidden until the row is hovered.
    await expect(rows.nth(1)).toHaveAttribute('data-lssw-patients', '2');
    const missing = page.locator('#mission_missing_900');
    await expect(missing).toBeHidden();
    await rows.first().hover();
    await expect(missing).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(missing).toBeHidden();
    // Each state's group sits above its missions.
    const tops = await page.evaluate(() => ['unattended', 'attended', 'finishing'].map(state => [
        document.querySelector(`.lssw-list-group[data-state="${state}"]`)!.getBoundingClientRect().top,
        document.querySelector(`[data-mission-state-filter="${state}"]`)!.getBoundingClientRect().top,
    ]).flat());
    expect([...tops].sort((a, b) => a - b)).toEqual(tops);
    // A mission the game adds later flashes.
    await page.evaluate(() => {
        const copy = document.querySelector('#mission_902')!.cloneNode(true) as HTMLElement;
        copy.id = 'mission_903';
        document.querySelector('#mission_list')!.append(copy);
    });
    await expect(page.locator('#mission_903 > .panel')).toHaveClass(/lssw-list-new/u);
    await expect(groups.nth(2)).toHaveAttribute('data-count', '2');
    await setOption(page, 'missionList', 'standard');
    await expect(groups).toHaveCount(0);
    await expect(page.locator('[data-lssw-patients]')).toHaveCount(0);
    expect(await rows.first().evaluate(node => getComputedStyle(node).display)).toBe('block');
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

test('the SimModus layout arranges the head in rows, adds a footer and returns every node on switching away', async ({ context, page }) => {
    const harness = await open(context, page, { layout: 'sim', design: 'sim' });
    await addMissions(page);
    const tools = page.locator(`${head} > #missions-panel-main + .lssw-list-tools`);
    await expect(tools).toHaveCount(1);
    // Search, sorting and speed share the row below the tabs, in that order; the filters follow it.
    expect(await tools.evaluate(row => [...row.children].map(node => node.id || node.className))).toEqual(
        ['search_input_field_missions', 'mission-sorting', 'dropdown']);
    await expect(page.locator(`${head} > .lssw-list-tools + #mission-filters-block`)).toHaveCount(1);
    await expect(page.locator(`${head} .filters-display-control`)).toBeHidden();
    // The type filters are tabs with their total as a count; a click still reaches the game.
    const firstType = page.locator('#missions-panel-main > .mission_selection').first();
    await expect(firstType.locator('.lssw-count-total')).toHaveText('1');
    await expect(firstType.locator('.lssw-count-unattended')).toBeHidden();
    expect(await firstType.evaluate(node => node.getBoundingClientRect().height)).toBeGreaterThanOrEqual(24);
    const before = await page.evaluate(() => window.__nativeActions);
    await firstType.click();
    expect(await page.evaluate(() => window.__nativeActions)).toBe(before + 1);
    // The footer counts the listed missions (the fixture's own and the three added) and their patients.
    const foot = page.locator('#missions-panel-body + .lssw-list-foot');
    await expect(foot).toHaveText(/4\s+(missions|Einsätze)\s*2\s+(patients|Patienten)/u);
    await setOption(page, 'missionList', 'custom');
    await expect(tools).toHaveCount(0);
    await expect(foot).toHaveCount(0);
    await expect(page.locator(`${head} + .lssw-mission-search #search_input_field_missions`)).toHaveCount(1);
    await setOption(page, 'missionList', 'standard');
    await expect(page.locator('#mission-filters-block > #search_input_field_missions')).toHaveCount(1);
    await expect(page.locator('#mission-filters-block .mission-sorting')).toHaveCount(1);
    await expect(page.locator('#missions-panel-main > .dropdown')).toHaveCount(1);
    await expect(page.locator('.lssw-count-total, .lssw-count-unattended')).toHaveCount(0);
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

test('the SimModus layout can drop the groups and the address line', async ({ context, page }) => {
    await open(context, page, { layout: 'sim', design: 'standard' });
    await addMissions(page);
    await expect(page.locator('body')).toHaveAttribute('data-lssw-list-design', 'standard');
    await setOption(page, 'missionListGroups', false);
    await setOption(page, 'missionListDensity', 'compact');
    await expect(page.locator('body')).not.toHaveClass(/(^|\s)lssw-list-grouped(\s|$)/u);
    await expect(page.locator('.lssw-list-group').first()).toBeHidden();
    await expect(page.locator('#mission_address_900')).toBeHidden();
});

for (const theme of ['light', 'dark']) {
    for (const design of ['standard', 'custom', 'sim']) {
        test(`axe: SimModus list layout in the ${design} design, ${theme}, has no WCAG A/AA violations`, async ({ context, page }) => {
            await open(context, page, { layout: 'sim', design, theme });
            await addMissions(page);
            await expect(page.locator('.lssw-list-group').first()).toHaveAttribute('data-count', '1');
            const results = await new AxeBuilder({ page }).include('#missions_outer')
                .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
            expect(results.violations).toEqual([]);
        });
    }
}

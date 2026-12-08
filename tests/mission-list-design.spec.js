import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';
import { prepare } from './harness.js';

// The mission list's layout (arrangement) and design (look) are separate choices (issue #146).
const origin = 'https://game.test';
const head = '#missions-panel-head';
const entry = '#missions-panel-body .missionSideBarEntry > .panel';
const setOption = (page, name, value) => page.evaluate(([key, value]) => GM_setValue(`${location.origin}:${key}`, value),
    [`option.${name}`, value]);

async function open(context, page, { layout, design, theme = 'light', width = 1280 } = {}) {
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
        return { shadow: own.boxShadow, radius: own.borderTopLeftRadius, font: getComputedStyle(document.querySelector('#missions_outer')).fontFamily };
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

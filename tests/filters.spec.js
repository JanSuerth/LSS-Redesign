import { test, expect } from '@playwright/test';
import { prepare } from './harness.js';

for (const width of [390, 1280]) {
    for (const theme of ['light', 'dark']) {
        test(`mission filter grid: ${theme}, ${width}px`, async ({ context, page }) => {
            await prepare(context);
            await page.setViewportSize({ width, height: 900 });
            await page.goto(`https://game.test/?theme=${theme}`);
            const changelogClose = page.locator('.lssw-changelog-header button');
            if (await changelogClose.isVisible()) await changelogClose.click();
            const filters = page.locator('#missions-panel-main > .mission_selection');
            const widths = () => filters.evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().width));
            await expect(filters).toHaveCount(5);
            const groupWidths = await page.locator('.mission-filters-row .mission_selection')
                .evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().width));
            expect(Math.max(...groupWidths) - Math.min(...groupWidths)).toBeLessThan(1);
            const categoryRows = await filters.evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().top));
            expect(Math.max(...categoryRows) - Math.min(...categoryRows)).toBeLessThan(1);
            const disclosure = page.locator('.filters-display-control');
            await expect(disclosure).toHaveAttribute('aria-expanded', 'true');
            await expect(disclosure).toContainText('5 of 5 active');
            const before = await widths();
            expect(Math.max(...before) - Math.min(...before)).toBeLessThan(1);
            await filters.first().evaluate(node => {
                window.__filterNode = node;
                node.lastChild.textContent = ' 99999/99999';
            });
            expect(await widths()).toEqual(before);
            await filters.first().click();
            expect(await page.evaluate(() => window.__nativeActions)).toBe(1);
            const counter = page.locator('.counter').first();
            await counter.evaluate(node => { window.__filterCounter = node; node.textContent = '99999'; });
            await expect(counter).toHaveText('99999');
            await page.getByLabel('Sort missions').selectOption({ label: 'Newest' });
            await page.getByLabel('Search missions').fill('Training');
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
            await disclosure.focus();
            await page.keyboard.press('Enter');
            await expect(disclosure).toHaveAttribute('aria-expanded', 'false');
            await expect(counter).toBeHidden();
            const option = page.locator('.mission-filters-row .mission_selection').first();
            await option.evaluate(node => node.classList.replace('btn-success', 'btn-danger'));
            await expect(disclosure).toContainText('4 of 5 active');
            const options = page.locator('.mission-filters-row .mission_selection');
            await options.evaluateAll(nodes => nodes.forEach(node => node.classList.replace('btn-success', 'btn-danger')));
            await expect(disclosure).toContainText('0 of 5 active');
            await expect(page.getByLabel('Search missions')).toBeVisible();
            await expect(page.getByLabel('Sort missions')).toBeVisible();
            expect(await page.locator('#missions-panel-head').evaluate(n => n.getBoundingClientRect().height)).toBeLessThan(115);
            await page.keyboard.press('Space');
            await expect(counter).toBeVisible();
            await expect(disclosure).toBeFocused();
            await page.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
            await expect(page.locator('#mission-filters-block .mission-sorting #missions-sortable-select')).toHaveCount(1);
            await expect(page.locator('#mission-filters-block > #search_input_field_missions')).toHaveCount(1);
            await expect(page.locator('#missions-panel-main > .filters-display-control')).toHaveCount(1);
            await expect(disclosure).not.toHaveAttribute('aria-expanded');
            expect(await filters.first().evaluate(node => node === window.__filterNode)).toBe(true);
            expect(await counter.evaluate(node => node === window.__filterCounter)).toBe(true);
            await expect(page.locator('#missions-panel-main')).not.toHaveCSS('display', 'grid');
        });
    }
}

test('alliance creation actions stay above the list and keep native delegation', async ({ context, page }) => {
    const harness = await prepare(context, { gameOrigin: 'https://www.leitstellenspiel.de' });
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('https://www.leitstellenspiel.de/?lang=de&theme=dark&allianceActions');
    const group = page.locator('#missions-panel-head > .alliance_events_buttons');
    const mission = group.getByRole('link', { name: 'Verbands-Großeinsatz erstellen' });
    const event = group.getByRole('link', { name: 'Verbands-Event starten' });
    const original = page.locator('.fixture-alliance-actions-origin');
    await expect(mission).toBeVisible();
    await expect(event).toBeVisible();
    expect(await group.evaluate(node => node === window.__allianceActionsGroup)).toBe(true);
    await expect(group.locator('a')).toHaveCount(2);
    const filterBlock = page.locator('#mission-filters-block');
    const counter = filterBlock.locator('.counter').first();
    await counter.evaluate(node => { window.__allianceFixtureCounter = node; });
    await filterBlock.evaluate(node => { node.style.display = 'none'; });
    await expect(counter).toBeHidden();
    await expect(event).toBeVisible();
    await event.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#lssw-tab-buildings')).toHaveAttribute('aria-selected', 'true');
    expect(await page.evaluate(() => window.__nativeActions)).toBe(1);

    await page.setViewportSize({ width: 390, height: 900 });
    await expect(group).toBeVisible();
    await expect(page.locator('.lssw-workspace')).toHaveCount(0);
    await group.evaluate(node => { node.style.display = 'none'; });
    await expect(group).toBeHidden();
    await group.evaluate(node => { node.style.display = ''; });
    await expect(mission).toBeVisible();
    await page.evaluate(() => { document.body.classList.replace('dark', 'bright'); });
    await expect(mission).toBeVisible();
    expect(await group.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
    expect(await counter.evaluate(node => node === window.__allianceFixtureCounter)).toBe(true);

    await page.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
    await expect(group).toHaveCount(0);
    const restored = original.locator('.alliance_events_buttons');
    expect(await restored.evaluate(node => node === window.__allianceActionsGroup)).toBe(true);
    await expect(restored.locator('a')).toHaveText(['Verbands-Großeinsatz erstellen', 'Verbands-Event starten']);
    await restored.evaluate(node => { node.querySelector('#btn-alliance-new-event').remove(); });
    await page.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'layout'));
    await expect(mission).toBeVisible();
    await expect(event).toHaveCount(0);

    await original.evaluate(origin => {
        const replacement = window.__allianceActionsGroup.cloneNode(true);
        origin.replaceChildren(replacement);
        window.__allianceActionsGroup = replacement;
    });
    await expect.poll(() => group.evaluate(node => node === window.__allianceActionsGroup)).toBe(true);
    await expect(mission).toBeVisible();
    await expect(page.locator('.alliance_events_buttons')).toHaveCount(1);
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

test('overview names follow the game locale and preserve native names', async ({ context, page }) => {
    await prepare(context);
    await page.goto('https://game.test/?lang=de_DE');
    const mapFilter = page.locator('.map-filters-btn');
    const search = page.locator('#search_input_field_missions');
    const sort = page.locator('#missions-sortable-select');
    await expect(mapFilter).toHaveAccessibleName('Kartenfilter');
    await expect(search).toHaveAccessibleName('Einsätze suchen');
    await expect(sort).toHaveAccessibleName('Einsätze sortieren');
    await expect(page.locator('.lssw-filter-toggle')).toContainText('5 von 5 aktiv');

    await page.evaluate(() => { document.documentElement.lang = 'nl-NL'; });
    await expect(mapFilter).toHaveAccessibleName('Kaartfilters');
    await expect(search).toHaveAccessibleName('Inzetten zoeken');
    await expect(sort).toHaveAccessibleName('Inzetten sorteren');
    await expect(page.locator('.lssw-filter-toggle')).toContainText('5 van 5 actief');

    await page.evaluate(() => {
        document.querySelector('.map-filters-btn').textContent = 'Native map filter';
        const search = document.querySelector('#search_input_field_missions');
        const label = document.createElement('label');
        label.htmlFor = search.id;
        label.textContent = 'Native search';
        search.before(label);
        document.querySelector('#missions-sortable-select').title = 'Native sorting';
    });
    await expect(mapFilter).toHaveAccessibleName('Native map filter');
    await expect(search).toHaveAccessibleName('Native search');
    await expect(sort).toHaveAccessibleName('Native sorting');
    for (const control of [mapFilter, search, sort]) {
        await expect(control).not.toHaveAttribute('aria-label');
    }

    await page.evaluate(() => {
        const mapFilter = document.querySelector('.map-filters-btn');
        mapFilter.textContent = '';
        mapFilter.setAttribute('aria-label', 'Extension filter');
        const sort = document.querySelector('#missions-sortable-select');
        sort.removeAttribute('title');
        sort.setAttribute('aria-labelledby', 'fixture-sort-name');
        const name = document.createElement('span');
        name.id = 'fixture-sort-name';
        name.textContent = 'Game sort';
        sort.before(name);
    });
    await expect(mapFilter).toHaveAccessibleName('Extension filter');
    await expect(sort).toHaveAccessibleName('Game sort');
    await expect(sort).not.toHaveAttribute('aria-label');
    await page.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
    await expect(mapFilter).toHaveAttribute('aria-label', 'Extension filter');
    await expect(sort).toHaveAttribute('aria-labelledby', 'fixture-sort-name');
});

test('filter state follows native changes and releases its attributes in Original view', async ({ context, page }) => {
    await prepare(context);
    await page.goto('https://game.test/?theme=dark');
    const changelogClose = page.locator('.lssw-changelog-header button');
    if (await changelogClose.isVisible()) await changelogClose.click();
    const filter = page.locator('#fixture-category-0');
    await expect(filter).toHaveAttribute('aria-pressed', 'true');
    const width = await filter.evaluate(node => node.getBoundingClientRect().width);
    await filter.evaluate(node => {
        node.addEventListener('click', () => node.classList.replace('btn-success', 'btn-danger'), { once: true });
    });
    await filter.click();
    await expect(page.getByRole('button', { name: /0\/1/, pressed: false }).first()).toBeVisible();
    await expect(filter).toHaveCSS('border-bottom-style', 'dashed');
    expect(await filter.evaluate(node => node.getBoundingClientRect().width)).toBe(width);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(1);

    await filter.evaluate(node => node.classList.add('btn-success'));
    await expect(filter).not.toHaveAttribute('aria-pressed');
    await filter.evaluate(node => node.classList.remove('btn-danger'));
    await expect(filter).toHaveAttribute('aria-pressed', 'true');
    await filter.evaluate(node => {
        node.setAttribute('aria-pressed', 'mixed');
        node.classList.replace('btn-success', 'btn-danger');
    });
    await expect(filter).toHaveAttribute('aria-pressed', 'mixed');
    const nativePressed = page.locator('#fixture-category-2');
    await nativePressed.evaluate(node => node.setAttribute('aria-pressed', 'true'));
    await page.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
    await expect(filter).toHaveAttribute('aria-pressed', 'mixed');
    await expect(nativePressed).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#fixture-category-1')).not.toHaveAttribute('aria-pressed');
    await expect(page.locator('.map-filters-btn')).not.toHaveAttribute('aria-label');
    await expect(page.locator('#search_input_field_missions')).not.toHaveAttribute('aria-label');
    await expect(page.locator('#missions-sortable-select')).not.toHaveAttribute('aria-label');
    await expect(filter).not.toHaveCSS('border-bottom-style', 'dashed');
    await page.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'appearance'));
    await expect(page.locator('#fixture-category-1')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.map-filters-btn')).toHaveAccessibleName('Map filters');
});

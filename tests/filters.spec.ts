import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';
import { prepare } from './harness.ts';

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
            // The grid keeps the filters visible, so the game's collapse toggle is hidden.
            await expect(disclosure).toBeHidden();
            // The visible label names the toggle while styled (issue #13); the native name returns when off.
            await expect(disclosure).not.toHaveAttribute('aria-label');
            // Two rows of 32 px plus padding; narrow windows may wrap the counts.
            expect(await page.locator('#missions-panel-head').evaluate(n => n.getBoundingClientRect().height)).toBeLessThan(width < 500 ? 130 : 90);
            const before = await widths();
            expect(Math.max(...before) - Math.min(...before)).toBeLessThan(1);
            await filters.first().evaluate(node => {
                window.__filterNode = node;
                node.lastChild!.textContent = ' 99999/99999';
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
            await disclosure.evaluate((node: HTMLElement) => node.click());
            await expect(counter).toBeVisible();
            const option = page.locator('.mission-filters-row .mission_selection').first();
            await option.evaluate(node => node.classList.replace('btn-success', 'btn-danger'));
            await expect(page.getByLabel('Search missions')).toBeVisible();
            await expect(page.getByLabel('Search missions')).toHaveAttribute('placeholder', 'Search missions');
            await expect(page.getByLabel('Sort missions')).toBeVisible();
            await page.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
            await expect(page.locator('#mission-filters-block .mission-sorting #missions-sortable-select')).toHaveCount(1);
            await expect(page.locator('#mission-filters-block > #search_input_field_missions')).toHaveCount(1);
            await expect(page.locator('#missions-panel-main > .filters-display-control')).toHaveCount(1);
            await expect(disclosure).not.toHaveAttribute('aria-expanded');
            await expect(disclosure).toHaveAttribute('aria-label', 'Toggle filters');
            expect(await filters.first().evaluate(node => node === window.__filterNode)).toBe(true);
            expect(await counter.evaluate(node => node === window.__filterCounter)).toBe(true);
            await expect(page.locator('#missions-panel-main')).not.toHaveCSS('display', 'grid');
        });
    }
}

test('alliance creation actions sit in a menu next to search and keep native delegation', async ({ context, page }) => {
    const harness = await prepare(context, { gameOrigin: 'https://www.leitstellenspiel.de' });
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('https://www.leitstellenspiel.de/?lang=de&theme=dark&allianceActions');
    const group = page.locator('#missions-panel-head > .lssw-mission-menu > .alliance_events_buttons');
    const mission = group.getByRole('link', { name: 'Verbands-Großeinsatz erstellen' });
    const event = group.getByRole('link', { name: 'Verbands-Event starten' });
    const original = page.locator('.fixture-alliance-actions-origin');
    const menu = page.locator('.lssw-mission-menu-toggle');
    // The game's own link texts name the button, so every edition reads it in its language.
    await expect(menu).toHaveAccessibleName('Verbands-Großeinsatz erstellen, Verbands-Event starten');
    // Speed and actions, types and filters share the framed head; search and sorting follow below it.
    await expect(page.locator('#missions-panel-head + .lssw-mission-search')).toHaveCount(1);
    await expect(page.locator('#missions-panel-head > .lssw-filter-toggle + #mission-filters-block')).toHaveCount(1);
    // Our grid has no collapse: the game's toggle is hidden and the filters stay visible, even if collapsed natively.
    const filterToggle = page.locator('.lssw-filter-toggle');
    await expect(filterToggle).toBeHidden();
    await page.locator('#mission-filters-block .mission-filters').evaluate(node => node.classList.add('hidden'));
    await expect(page.locator('#mission-filters-block .mission_selection').first()).toBeVisible();
    await page.locator('#mission-filters-block .mission-filters').evaluate(node => node.classList.remove('hidden'));
    await expect(mission).toBeHidden();
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await expect(menu).toHaveText('+');
    // Types and filters form one 2 × 5 grid; the actions square spans both rows on the right.
    const types = page.locator('#missions-panel-main > .mission_selection');
    const filters = page.locator('#mission-filters-block .mission_selection');
    for (let index = 0; index < 5; index++) {
        const [top, bottom] = await Promise.all([types.nth(index), filters.nth(index)].map(item => item.boundingBox()));
        expect(Math.abs(top!.x - bottom!.x)).toBeLessThan(1);
        expect(Math.abs(top!.width - bottom!.width)).toBeLessThan(1);
    }
    const [square, firstTop, lastTop, lastBottom] = await Promise.all([menu, types.first(), types.last(), filters.last()]
        .map(item => item.boundingBox()));
    // The square sits centred beside both rows.
    expect([Math.round(square!.width), Math.round(square!.height)]).toEqual([48, 48]);
    const middle = (firstTop!.y + lastBottom!.y + lastBottom!.height) / 2;
    expect(Math.abs(square!.y + square!.height / 2 - middle)).toBeLessThan(1);
    expect(square!.x).toBeGreaterThan(lastTop!.x + lastTop!.width);
    const speed = page.locator('#missions-panel-main > .dropdown').evaluate(dropdown => {
        // Replace the fixture's placeholder text with the game's speed markup.
        for (const node of [...dropdown.childNodes]) if (node.nodeType === Node.TEXT_NODE) node.remove();
        dropdown.insertAdjacentHTML('afterbegin', '<a id="mission_speed_pause" class="label-speedbutton label label-warning dropdown-toggle" style="display: none;" aria-label="Einsatz-Geschwindigkeit, Pause" role="button"><span class="glyphicon glyphicon-pause"></span> Pause</a>'
            + '<a id="mission_speed_play" class="label-speedbutton label label-success dropdown-toggle" aria-label="Einsatz-Geschwindigkeit, 0x" role="button"><span class="glyphicon glyphicon-play"></span> 2x</a>');
    });
    await speed;
    const play = page.locator('#mission_speed_play');
    await expect(play).toHaveAttribute('data-lssw-speed', 'fast');
    await expect(play).toHaveAttribute('title', 'Einsatz-Geschwindigkeit: 2x');
    // The text is hidden behind the symbol, so the name follows it instead of the game's stale "0x".
    await expect(play).toHaveAccessibleName('Einsatz-Geschwindigkeit, 2x');
    await expect(page.locator('#mission_speed_pause')).toHaveAttribute('data-lssw-speed', 'pause');
    await play.evaluate(node => { node.lastChild!.textContent = ' 0.5x'; });
    await expect(play).toHaveAttribute('data-lssw-speed', 'slow');
    await expect(play).toHaveAccessibleName('Einsatz-Geschwindigkeit, 0.5x');
    const [playSize, menuSize] = await Promise.all([play, menu].map(item => item.evaluate((node: HTMLElement) => [node.offsetWidth, node.offsetHeight])));
    expect(playSize).toEqual(menuSize);
    expect(playSize[0]).toBe(playSize[1]);
    // The hidden text must not push the symbol out of the middle of the square.
    await expect(play).toHaveCSS('gap', '0px');
    // The same gap on both sides of the grid.
    const [speedBox, typeBox, lastBox, menuBox] = await Promise.all([play, types.first(), types.last(), menu].map(item => item.boundingBox()));
    expect(Math.round(typeBox!.x - (speedBox!.x + speedBox!.width))).toBe(Math.round(menuBox!.x - (lastBox!.x + lastBox!.width)));

    // Known game controls show an emoji instead of the game's icon; it adds nothing to the name.
    await page.locator('#fixture-category-1').evaluate(node => { node.id = 'mission_select_krankentransporte'; });
    const ambulance = page.locator('#mission_select_krankentransporte');
    expect(await ambulance.evaluate(node => getComputedStyle(node, '::before').content)).toContain('🚑');
    await expect(ambulance.locator('.icon')).toBeHidden();
    await expect(ambulance).toHaveAccessibleName(/^\s*10$/u);
    await ambulance.evaluate(node => { node.id = 'fixture-category-1'; });

    // Mission types show only the total; the unattended count moves to the tooltip, and the text stays intact.
    const firstType = page.locator('#fixture-category-0');
    await expect(firstType).toHaveText(/◆\s*1$/u, { useInnerText: true });
    expect(await firstType.evaluate(node => node.textContent.replace(/\s+/gu, ''))).toBe('◆0/1');
    await expect(firstType).toHaveAttribute('title', /1 · Unbearbeitet: 0$/u);
    // A changed total is marked once; the first value and a changed unattended count are not.
    await expect(firstType).not.toHaveClass(/lssw-count-changed/);
    await firstType.evaluate(node => { node.innerHTML = '<span class="icon">◆</span> 1/1'; });
    await expect(firstType).toHaveAttribute('title', /1 · Unbearbeitet: 1$/u);
    await expect(firstType).not.toHaveClass(/lssw-count-changed/);
    await firstType.evaluate(node => { node.innerHTML = '<span class="icon">◆</span> 1/2'; });
    await expect(firstType).toHaveClass(/lssw-count-changed/);
    // It lights up briefly and shows the change.
    await expect(firstType).toHaveAttribute('data-lssw-delta', '+1');
    expect(await firstType.evaluate(node => [getComputedStyle(node).animationName, getComputedStyle(node, '::after').animationName,
        getComputedStyle(node, '::after').content])).toEqual(['lssw-count-flash', 'lssw-count-delta', '"+1"']);
    await expect(firstType).not.toHaveClass(/lssw-count-changed/, { timeout: 3000 });
    await expect(firstType).not.toHaveAttribute('data-lssw-delta');
    await menu.click();
    await expect(menu).toHaveAttribute('aria-expanded', 'true');
    await expect(mission).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(mission).toBeHidden();
    await expect(menu).toBeFocused();
    await page.keyboard.press('Enter');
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
    await expect(event).toBeHidden();
    // The chosen action closes with the menu and shows the buildings tab, which takes the keyboard focus.
    await expect(page.locator('#lssw-tab-buildings')).toBeFocused();

    await page.setViewportSize({ width: 390, height: 900 });
    await menu.click();
    await expect(group).toBeVisible();
    // Without tabs the head stays in view, so focus returns from the chosen action to the toggle.
    await mission.focus();
    await page.keyboard.press('Enter');
    await expect(mission).toBeHidden();
    await expect(menu).toBeFocused();
    await menu.click();
    await expect(group).toBeVisible();
    await expect(page.locator('.lssw-workspace')).toHaveCount(0);
    await group.evaluate(node => { node.style.display = 'none'; });
    await expect(group).toBeHidden();
    await expect(menu).toBeHidden();
    await group.evaluate(node => { node.style.display = ''; });
    await expect(mission).toBeVisible();
    await page.evaluate(() => { document.body.classList.replace('dark', 'bright'); });
    await expect(mission).toBeVisible();
    expect(await group.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
    expect(await counter.evaluate(node => node === window.__allianceFixtureCounter)).toBe(true);

    // A title the game writes while the layout runs becomes the new original.
    await firstType.evaluate((node: HTMLElement) => { node.title = 'Neue Einsätze'; });
    await expect(firstType).toHaveAttribute('title', 'Neue Einsätze: 2 · Unbearbeitet: 1');
    await firstType.evaluate(node => { node.innerHTML = '<span class="icon">◆</span> 1/3'; });
    await expect(firstType).toHaveClass(/lssw-count-changed/);

    await page.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
    await expect(group).toHaveCount(0);
    // Switching off ends a running change mark at once and hands back the game's title and label.
    await expect(firstType).not.toHaveClass(/lssw-count-changed/, { timeout: 500 });
    await expect(firstType).not.toHaveAttribute('data-lssw-delta', { timeout: 500 });
    await expect(firstType).toHaveAttribute('title', 'Neue Einsätze');
    await expect(play).toHaveAttribute('aria-label', 'Einsatz-Geschwindigkeit, 0x');
    const restored = original.locator('.alliance_events_buttons');
    expect(await restored.evaluate(node => node === window.__allianceActionsGroup)).toBe(true);
    await expect(restored.locator('a')).toHaveText(['Verbands-Großeinsatz erstellen', 'Verbands-Event starten']);
    await restored.evaluate(node => { node.querySelector('#btn-alliance-new-event')!.remove(); });
    await page.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'layout'));
    await menu.click();
    await expect(mission).toBeVisible();
    await expect(event).toHaveCount(0);

    await original.evaluate(origin => {
        const replacement = window.__allianceActionsGroup.cloneNode(true) as HTMLElement;
        origin.replaceChildren(replacement);
        window.__allianceActionsGroup = replacement;
    });
    await expect.poll(() => group.evaluate(node => node === window.__allianceActionsGroup)).toBe(true);
    if (await menu.getAttribute('aria-expanded') !== 'true') await menu.click();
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
        document.querySelector('.map-filters-btn')!.textContent = 'Native map filter';
        const search = document.querySelector('#search_input_field_missions')!;
        const label = document.createElement('label');
        label.htmlFor = search.id;
        label.textContent = 'Native search';
        search.before(label);
        document.querySelector<HTMLElement>('#missions-sortable-select')!.title = 'Native sorting';
    });
    await expect(mapFilter).toHaveAccessibleName('Native map filter');
    await expect(search).toHaveAccessibleName('Native search');
    await expect(sort).toHaveAccessibleName('Native sorting');
    for (const control of [mapFilter, search, sort]) {
        await expect(control).not.toHaveAttribute('aria-label');
    }

    await page.evaluate(() => {
        const mapFilter = document.querySelector('.map-filters-btn')!;
        mapFilter.textContent = '';
        mapFilter.setAttribute('aria-label', 'Extension filter');
        const sort = document.querySelector('#missions-sortable-select')!;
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
    // The type shows only its total, so its name ends with the total.
    await expect(page.getByRole('button', { name: /◆\s*1$/u, pressed: false }).first()).toBeVisible();
    await expect(filter).toHaveCSS('background-image', /linear-gradient/u);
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
    await expect(filter).toHaveCSS('background-image', 'none');
    await page.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'appearance'));
    await expect(page.locator('#fixture-category-1')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.map-filters-btn')).toHaveAccessibleName('Map filters');
});

for (const count of [4, 6]) {
    test(`mission head grid follows an edition with ${count} mission types`, async ({ context, page }) => {
        const harness = await prepare(context, { gameOrigin: 'https://www.leitstellenspiel.de' });
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto('https://www.leitstellenspiel.de/?lang=de&theme=light&allianceActions');
        const changelogClose = page.locator('.lssw-changelog-header button');
        if (await changelogClose.isVisible()) await changelogClose.click();
        const types = page.locator('#missions-panel-main > .mission_selection');
        await expect(types).toHaveCount(5);
        await page.evaluate(wanted => {
            const all = [...document.querySelectorAll('#missions-panel-main > .mission_selection')];
            if (wanted < all.length) all.at(-1)!.remove();
            else all.at(-1)!.after(Object.assign(all.at(-1)!.cloneNode(true), { id: 'fixture-category-5' }));
        }, count);
        await expect(types).toHaveCount(count);
        await expect(page.locator('#missions-panel-head')).toHaveAttribute('style', new RegExp(`--lssw-head-types: ${count}`));

        // One row of types between the speed square and the menu, the filters below spanning the same width.
        const boxes = await types.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON()));
        const menu = (await page.locator('#missions-panel-head > .lssw-mission-menu').boundingBox())!;
        const speed = (await page.locator('#missions-panel-main > .dropdown').boundingBox())!;
        const filters = (await page.locator('#mission-filters-block').boundingBox())!;
        expect(new Set(boxes.map(box => Math.round(box.top))).size).toBe(1);
        expect(boxes[0].left).toBeGreaterThan(speed.x + speed.width);
        expect(boxes.at(-1).right).toBeLessThan(menu.x);
        expect(Math.abs(filters.x - boxes[0].left)).toBeLessThan(1);
        expect(Math.abs(filters.x + filters.width - boxes.at(-1).right)).toBeLessThan(1);
        expect(harness.errors).toEqual([]);
    });
}

test('building type filters are separate toggles that say whether a type is shown', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/?theme=light&lang=en');
    const changelogClose = page.locator('.lssw-changelog-header button');
    if (await changelogClose.isVisible()) await changelogClose.click();
    await page.locator('#lssw-tab-buildings').click();
    const fire = page.getByRole('button', { name: 'Fire', exact: true });
    const ambulance = page.getByRole('button', { name: 'Ambulance', exact: true });
    const police = page.getByRole('button', { name: 'Police', exact: true });
    await expect(fire).toHaveAttribute('aria-pressed', 'true');
    await expect(ambulance).toHaveAttribute('aria-pressed', 'false');
    // Hidden types are struck through like excluded mission filters, so the state does not rely on red and green alone.
    await expect(ambulance).toHaveCSS('background-image', /linear-gradient/u);
    await expect(fire).toHaveCSS('background-image', 'none');
    await expect(ambulance).toHaveCSS('text-decoration-line', 'none');
    // Separate chips with a gap and 24 px targets.
    const boxes = await page.locator('#btn-group-building-select > .btn').evaluateAll(nodes =>
        nodes.map(node => node.getBoundingClientRect().toJSON()));
    // Every item, the game's "show all" link included, is one 24 px line.
    for (const box of boxes) expect(box.height).toBe(24);
    expect(boxes[1].left - boxes[0].right).toBeGreaterThanOrEqual(4);
    expect(await page.locator('#building-list-header-buttons > .btn').evaluate(node => node.getBoundingClientRect().height)).toBeGreaterThanOrEqual(24);
    // Hover shows the outline in both states.
    for (const chip of [fire, ambulance]) {
        const color = await chip.evaluate(node => getComputedStyle(node).color);
        await chip.hover();
        await expect(chip).toHaveCSS('border-top-color', color);
    }

    // Enter and Space toggle like a button; a held Space toggles once; the page does not scroll.
    await fire.focus();
    await page.keyboard.press('Space');
    await expect(fire).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.press('Enter');
    await expect(fire).toHaveAttribute('aria-pressed', 'true');
    const clicks = await page.evaluate(() => window.__buildingFilterClicks);
    await page.keyboard.down('Space');
    await page.keyboard.down('Space');
    await page.keyboard.up('Space');
    expect(await page.evaluate(() => window.__buildingFilterClicks)).toBe(clicks + 1);
    await expect(fire).toHaveAttribute('aria-pressed', 'false');
    expect(await page.evaluate(() => scrollY)).toBe(0);
    // The game's double click shows only that type; every state follows.
    await police.dblclick();
    await expect(police).toHaveAttribute('aria-pressed', 'true');
    await expect(fire).toHaveAttribute('aria-pressed', 'false');
    await expect(ambulance).toHaveAttribute('aria-pressed', 'false');

    // A role the game writes, even the same one, stays the game's; Space keeps working while it is a button.
    await fire.evaluate(node => node.setAttribute('role', 'button'));
    await fire.focus();
    await page.keyboard.press('Space');
    await expect(fire).toHaveAttribute('aria-pressed', 'true');
    // A group the game replaces is enhanced again.
    await page.evaluate(() => {
        const group = document.querySelector('#btn-group-building-select')!;
        const fresh = group.cloneNode(true) as HTMLElement;
        for (const filter of fresh.children) for (const name of ['role', 'aria-pressed']) filter.removeAttribute(name);
        group.replaceWith(fresh);
        window.__bindBuildingFilters();
    });
    await expect(page.getByRole('button', { name: 'Ambulance', exact: true })).toHaveAttribute('aria-pressed', 'false');
    await page.getByRole('button', { name: 'Ambulance', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Ambulance', exact: true })).toHaveAttribute('aria-pressed', 'true');

    // The original view restores the game's links.
    await page.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
    await expect(page.locator('#btn-group-building-select > [aria-pressed]')).toHaveCount(0);
    await expect(page.locator('#btn-group-building-select > [role]')).toHaveCount(0);
    await page.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'layout'));
    await expect(page.getByRole('button', { name: 'Police', exact: true })).toHaveAttribute('aria-pressed', 'true');
    expect(harness.errors).toEqual([]);
});

for (const theme of ['light', 'dark']) {
    test(`axe: buildings tab filters, ${theme}`, async ({ context, page }) => {
        const harness = await prepare(context);
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.goto(`https://game.test/?theme=${theme}&lang=en`);
        const changelogClose = page.locator('.lssw-changelog-header button');
        if (await changelogClose.isVisible()) await changelogClose.click();
        await page.locator('#lssw-tab-buildings').click();
        await expect(page.locator('#btn-group-building-select')).toBeVisible();
        const results = await new AxeBuilder({ page }).include('#buildings_outer')
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        expect(results.violations.flatMap(violation => violation.nodes.map(node => `${violation.id}: ${node.target.join(' ')}`))).toEqual([]);
        expect(harness.errors).toEqual([]);
    });
}

import type { Page } from '@playwright/test';
import { fulfillFixture } from './read-fixture.ts';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';

// Accessible names on the synthetic overview (v2 names module): unnamed controls and top bar pictures get names, a
// name set by others stays, and nothing visible changes.
const origin = 'https://game.test';
const picture = '/images/synthetic.png';
let script: string;

test.beforeAll(async () => {
    script = await buildV2();
});

test.beforeEach(async ({ context, page }) => {
    await context.route(/^https:\/\/game\.test\//u, route => {
        const { pathname } = new URL(route.request().url());
        if (pathname === picture) return route.fulfill({ contentType: 'image/svg+xml',
            body: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="#666"/></svg>' });
        return fulfillFixture(route, pathname, { '/': 'overview.html', '/missions/1': 'mission.html' });
    });
    await context.addInitScript(source => {
        window.unsafeWindow = window;
        new Function(source)();
    }, script);
    await page.setViewportSize({ width: 1440, height: 860 });
});

// The game's top bar: logo, credits and coins that show only a number, icons beside labels, and the daily reward
// button whose label is shown only at narrow widths.
const addGameBar = (page: Page) => page.evaluate(picture => {
    document.title = 'SYNTHETIC-GAME.TEST - A synthetic dispatch game';
    document.head.insertAdjacentHTML('beforeend', '<style>.visible-xs { display: none !important; } .dropdown-menu { display: none; }</style>');
    document.getElementById('col_navbar_holder')!.innerHTML = `
        <a class="navbar-brand" href="/"><img src="${picture}" class="logoSmall"></a>
        <ul class="nav navbar-nav">
            <li><a id="navigation_top" href="/credits"><img class="navbar-icon" src="${picture}"> <span class="credits-value">1,234</span></a></li>
            <li><a id="coins_top" href="/coins"><img class="navbar-icon" src="${picture}"> <span class="coins-value">56</span></a></li>
            <li><div class="tasks_and_events_navbar"><img class="icon" src="${picture}" width="24" height="24">Tasks</div></li>
            <li class="dropdown"><a href="#" id="menu_daily_rewards" role="button" class="dropdown-toggle">
                <span class="glyphicon glyphicon-gift"></span> <span class="visible-xs">Daily rewards</span> <b class="caret"></b></a></li>
            <li class="dropdown"><a href="#" id="menu_alliance" class="dropdown-toggle"><img src="${picture}" alt="Alliance"> <span class="visible-xs">Team</span></a></li>
            <li class="dropdown"><a href="#" id="menu_profile" class="dropdown-toggle">Profile</a>
                <ul class="dropdown-menu"><li><a href="/note"><img class="icon" src="${picture}" width="24" height="24">Note</a></li></ul></li>
        </ul>`;
}, picture);

test('the map filter button, the mission search and the sorting have names in the game language', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(`${origin}/?lang=en`);
    await expect(page.locator('.map-filters-btn')).toHaveAccessibleName('Map filters');
    await expect(page.locator('#search_input_field_missions')).toHaveAccessibleName('Search missions');
    await expect(page.locator('#missions-sortable-select')).toHaveAccessibleName('Sort missions');
    // The picture the game adds to the map filter button only repeats the name.
    const button = page.locator('.map-filters-btn');
    await button.evaluate((node, src) => node.insertAdjacentHTML('beforeend', `<img src="${src}" style="width:24px;height:24px">`), picture);
    await expect(button.locator('img')).toHaveAttribute('alt', '');
    // Nothing visible: no placeholder or title is added.
    await expect(page.locator('#search_input_field_missions')).not.toHaveAttribute('placeholder');
    await expect(button).not.toHaveAttribute('title');

    await page.goto(`${origin}/?lang=de`);
    await expect(page.locator('#search_input_field_missions')).toHaveAccessibleName('Einsätze suchen');
    await expect(page.locator('#missions-sortable-select')).toHaveAccessibleName('Einsätze sortieren');
    expect(errors).toEqual([]);
});

test('a control the game names itself keeps its name', async ({ page }) => {
    await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
        document.getElementById('search_input_field_missions')!.setAttribute('title', 'Find');
        document.querySelector('.map-filters-btn')!.setAttribute('aria-label', 'Layers');
    }, { once: true }));
    await page.goto(`${origin}/?lang=en`);
    await expect(page.locator('#missions-sortable-select')).toHaveAccessibleName('Sort missions');
    await expect(page.locator('#search_input_field_missions')).not.toHaveAttribute('aria-label');
    await expect(page.locator('#search_input_field_missions')).toHaveAccessibleName('Find');
    await expect(page.locator('.map-filters-btn')).toHaveAttribute('aria-label', 'Layers');
});

test('top bar: pictures are named or marked as decoration and the daily reward button has a name', async ({ page }) => {
    await page.goto(`${origin}/?lang=en`);
    await addGameBar(page);
    await expect(page.locator('.logoSmall')).toHaveAttribute('alt', 'SYNTHETIC-GAME.TEST');
    await expect(page.locator('#navigation_top')).toHaveAccessibleName('Credits 1,234');
    await expect(page.locator('#coins_top')).toHaveAccessibleName('Coins 56');
    await expect(page.locator('.tasks_and_events_navbar img')).toHaveAttribute('alt', '');
    await expect(page.locator('a[href="/note"] img')).toHaveAttribute('alt', '');
    await expect(page.locator('#menu_daily_rewards')).toHaveAccessibleName('Daily rewards');
    // A visible label or a named picture is the name already.
    await expect(page.locator('#menu_profile')).not.toHaveAttribute('aria-label');
    await expect(page.locator('#menu_alliance')).not.toHaveAttribute('aria-label');
    await expect(page.locator('#menu_alliance')).toHaveAccessibleName('Alliance');
    const results = await new AxeBuilder({ page }).include('#col_navbar_holder')
        .withRules(['image-alt', 'link-name', 'role-img-alt']).analyze();
    expect(results.violations.flatMap(violation => violation.nodes.map(node => `${violation.id}: ${node.target.join(' ')}`))).toEqual([]);
});

test('top bar: a name changed by others stays, and a name follows text and width changes', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${origin}/?lang=en`);
    await addGameBar(page);
    const credits = page.locator('#navigation_top img');
    const daily = page.locator('#menu_daily_rewards');
    await expect(credits).toHaveAttribute('alt', 'Credits');
    await credits.evaluate(node => node.setAttribute('alt', 'Money'));
    // The game rewrites the count; the name set by others stays.
    await page.locator('#navigation_top .credits-value').evaluate(node => { node.textContent = '1,240'; });
    await expect(page.locator('#navigation_top')).toHaveAccessibleName('Money 1,240');
    await expect(credits).toHaveAttribute('alt', 'Money');
    // The game rewrites only the text node.
    await expect(daily).toHaveAttribute('aria-label', 'Daily rewards');
    await daily.evaluate(node => { (node.querySelector('.visible-xs')!.firstChild as Text).data = 'Daily reward ready'; });
    await expect(daily).toHaveAttribute('aria-label', 'Daily reward ready');
    // A breakpoint shows the label: the module's name is no longer needed, and comes back when it is hidden again.
    await page.evaluate(() => document.head.insertAdjacentHTML('beforeend',
        '<style>@media (max-width: 1100px) { #menu_daily_rewards .visible-xs { display: inline !important; } }</style>'));
    await page.setViewportSize({ width: 1000, height: 800 });
    await expect(daily).not.toHaveAttribute('aria-label');
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(daily).toHaveAttribute('aria-label', 'Daily reward ready');
    // A child that names the link, and an SVG link, are left alone.
    await page.locator('#col_navbar_holder .navbar-nav').evaluate(list => list.insertAdjacentHTML('beforeend', `
        <li><a id="help_top" href="/help"><svg role="img" aria-label="Game help" width="20" height="20"></svg><span class="visible-xs">More</span></a></li>
        <li><svg width="40" height="20"><a href="/svg"><text x="0" y="15">Map</text></a></svg></li>`));
    await page.locator('#coins_top .coins-value').evaluate(node => { node.textContent = '57'; });
    await expect(page.locator('#coins_top')).toHaveAccessibleName('Coins 57');
    await expect(page.locator('#help_top')).not.toHaveAttribute('aria-label');
    await expect(page.locator('#help_top')).toHaveAccessibleName('Game help');
});

test('mission cards: the progress bar and the state picture have names that follow the game', async ({ page }) => {
    await page.goto(`${origin}/?lang=en`);
    const bar = page.locator('#mission_bar_1');
    const state = page.locator('#mission_vehicle_state_1');
    await expect(bar).toHaveAccessibleName('Mission progress');
    // The bar draws the work still left: a full bar is no progress yet.
    await expect(bar).toHaveAttribute('aria-valuenow', '0');
    await expect(state).toHaveAttribute('alt', 'Unattended');
    await bar.evaluate(node => { node.style.width = '25%'; });
    await expect(bar).toHaveAttribute('aria-valuenow', '75');
    await state.evaluate(node => node.setAttribute('src', '/images/fire_gruen.png'));
    await expect(state).toHaveAttribute('alt', 'In progress, all requirements met');
    // A new card is named; a value the game sets itself wins.
    await page.locator('#missions-panel-body').evaluate(body => {
        const card = body.querySelector('.missionSideBarEntry')!.cloneNode(true) as HTMLElement;
        for (const node of card.querySelectorAll('[id]')) node.id = node.id.replace(/_1$/u, '_2');
        for (const node of card.querySelectorAll('[alt], [aria-label], [aria-valuenow]')) {
            node.removeAttribute('alt'); node.removeAttribute('aria-label'); node.removeAttribute('aria-valuenow');
        }
        card.querySelector('#mission_vehicle_state_2')!.setAttribute('src', '/images/fire_gelb.png');
        body.append(card);
    });
    await expect(page.locator('#mission_vehicle_state_2')).toHaveAttribute('alt', 'Attended, not all requirements met');
    await expect(page.locator('#mission_bar_2')).toHaveAccessibleName('Mission progress');
    await bar.evaluate(node => node.setAttribute('aria-valuenow', '40'));
    await bar.evaluate(node => { node.style.width = '10%'; });
    await page.waitForTimeout(100);
    await expect(bar).toHaveAttribute('aria-valuenow', '40');
    // Overview and mission list together leave axe nothing to report on names.
    const results = await new AxeBuilder({ page }).include('#missions_outer').include('#map_outer')
        .withRules(['aria-progressbar-name', 'image-alt', 'button-name', 'label', 'select-name']).analyze();
    expect(results.violations.flatMap(violation => violation.nodes.map(node => `${violation.id}: ${node.target.join(' ')}`))).toEqual([]);
});

for (const view of ['list', 'mission', 'frame']) {
    test(`status images respect native names and describe unknown states in the ${view}`, async ({ page }) => {
        const path = '/missions/1?kind=own&vehicleTable&lang=de&theme=dark';
        if (view === 'frame') {
            await page.route(origin + '/host', route => route.fulfill({
                contentType: 'text/html', body: `<iframe width="580" height="800" src="${path}"></iframe>`,
            }));
        }
        await page.goto(origin + (view === 'frame' ? '/host' : view === 'list' ? '/?lang=de' : path));
        const root = view === 'frame' ? page.frameLocator('iframe') : page;
        const icon = root.locator(view === 'list' ? '.mission_vehicle_state' : '#mission_general_info img').first();
        const source = (src: string) => icon.evaluate((node, value) => node.setAttribute('src', value), src);
        await source('/images/unknown.svg');
        await expect(icon).toHaveAccessibleName('Einsatzstatus unbekannt');
        await source('/images/fire_rot.svg#icon');
        await expect(icon).toHaveAccessibleName('Unbearbeitet');
        await source('/images/unknown.svg');
        await expect(icon).toHaveAccessibleName('Einsatzstatus unbekannt');

        await icon.evaluate(node => {
            const label = node.ownerDocument.createElement('span');
            label.id = 'native-state';
            label.textContent = 'Native';
            node.ownerDocument.body.append(label);
        });
        for (const attr of ['title', 'aria-label', 'aria-labelledby']) {
            await icon.evaluate((node, name) => node.setAttribute(name, name === 'aria-labelledby' ? 'native-state' : 'Native'), attr);
            await expect(icon).not.toHaveAttribute('alt');
            await expect(icon).toHaveAccessibleName('Native');
            await icon.evaluate((node, name) => node.removeAttribute(name), attr);
            await expect(icon).toHaveAttribute('alt', 'Einsatzstatus unbekannt');
        }
        await icon.evaluate(node => node.setAttribute('role', 'presentation'));
        await expect(icon).not.toHaveAttribute('alt');
        await icon.evaluate(node => node.removeAttribute('role'));
        await expect(icon).toHaveAttribute('alt', 'Einsatzstatus unbekannt');
        await icon.evaluate(node => node.setAttribute('alt', 'Native'));
        await source('/images/fire_gruen.png');
        await expect(icon).toHaveAccessibleName('Native');
    });
}

test('mission window: the progress, the state picture and the icons have names; the game\'s own stay', async ({ page }) => {
    await page.goto(`${origin}/missions/1?kind=own&vehicleTable&lang=en`);
    const bar = page.locator('#mission_progress_info .progress-bar');
    await expect(bar).toHaveAccessibleName('Work remaining');
    // The bar draws the work still left.
    await expect(bar).toHaveAttribute('aria-valuenow', '75');
    await bar.evaluate(node => { node.style.width = '40%'; });
    await expect(bar).toHaveAttribute('aria-valuenow', '40');
    const state = page.locator('#mission_general_info img');
    await expect(state).toHaveAccessibleName('Mission status unknown');
    const headers = page.locator('#vehicle_show_table_all thead th');
    await expect(headers.nth(0)).toHaveAccessibleName('Select');
    await expect(headers.nth(1)).toHaveAccessibleName('Status');
    const audit = await new AxeBuilder({ page }).withRules(['image-alt', 'empty-table-header']).analyze();
    expect(audit.violations).toEqual([]);
    await state.evaluate(node => node.setAttribute('src', '/images/fire_gelb.png'));
    await expect(state).toHaveAttribute('alt', 'Attended, not all requirements met');
    await page.locator('#mission-form').evaluate(form => form.insertAdjacentHTML('beforeend', `
        <span class="capacity-info"><img src="/images/equipment_dark.svg"> 2/4</span>
        <span class="capacity-info"><img src="/images/water.svg"> 2000</span>
        <a href="#" class="show_hide_search"><span class="glyphicon glyphicon-search"></span></a>
        <a href="#" class="show_hide_search" id="named-search">Search</a>
        <a href="#" class="show_hide_search" id="labelled-search" aria-label="Find a vehicle"><span class="glyphicon glyphicon-search"></span></a>
        <a href="#" class="show_hide_search" id="titled-search" title="Find an available vehicle"><span class="glyphicon glyphicon-search"></span></a>`));
    await expect(page.locator('.capacity-info img').first()).toHaveAttribute('alt', 'Equipment');
    await expect(page.locator('.capacity-info img').last()).not.toHaveAttribute('alt');
    await expect(page.locator('a.show_hide_search').first()).toHaveAccessibleName('Search vehicles');
    await expect(page.locator('#named-search')).not.toHaveAttribute('aria-label');
    // A name the game set before the module saw the link stays.
    await expect(page.locator('#labelled-search')).toHaveAttribute('aria-label', 'Find a vehicle');
    await expect(page.locator('#titled-search')).not.toHaveAttribute('aria-label');
    // A range of the game's own keeps the module's value off.
    await bar.evaluate(node => node.setAttribute('aria-valuemax', '10'));
    await expect(bar).not.toHaveAttribute('aria-valuenow');
    await expect(bar).toHaveAttribute('aria-valuemax', '10');
    await expect(bar).toHaveAccessibleName('Work remaining');
});

test('a name given up stays given up, even when someone restores the same value', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`${origin}/?lang=en`);
    await addGameBar(page);
    const daily = page.locator('#menu_daily_rewards');
    await expect(daily).toHaveAttribute('aria-label', 'Daily rewards');
    // Another script writes its own name and then the same text again, within one frame: the name is now theirs.
    await daily.evaluate(node => {
        node.setAttribute('aria-label', 'Rewards');
        node.setAttribute('aria-label', 'Daily rewards');
    });
    await page.evaluate(() => document.head.insertAdjacentHTML('beforeend',
        '<style>#menu_daily_rewards .visible-xs { display: inline !important; }</style>'));
    await page.locator('#navigation_top .credits-value').evaluate(node => { node.textContent = '1,241'; });
    await page.waitForTimeout(150);
    await expect(daily).toHaveAttribute('aria-label', 'Daily rewards');

    // A card picture whose name someone removed stays without one when its state changes.
    const state = page.locator('#mission_vehicle_state_1');
    await expect(state).toHaveAttribute('alt', 'Unattended');
    await state.evaluate(node => node.removeAttribute('alt'));
    await state.evaluate(node => node.setAttribute('src', '/images/fire_gelb.png'));
    await page.waitForTimeout(150);
    await expect(state).not.toHaveAttribute('alt');
    // A bar named through a title keeps that name.
    await page.locator('#missions-panel-body').evaluate(body => {
        const card = body.querySelector('.missionSideBarEntry')!.cloneNode(true) as HTMLElement;
        for (const node of card.querySelectorAll('[id]')) node.id = node.id.replace(/_1$/u, '_3');
        for (const node of card.querySelectorAll('[alt], [aria-label], [aria-valuenow]')) {
            node.removeAttribute('alt'); node.removeAttribute('aria-label'); node.removeAttribute('aria-valuenow');
        }
        card.querySelector('#mission_bar_3')!.setAttribute('title', 'Work left');
        body.append(card);
    });
    await expect(page.locator('#mission_bar_3')).toHaveAttribute('aria-valuenow', '0');
    await expect(page.locator('#mission_bar_3')).not.toHaveAttribute('aria-label');
});

test('card names follow native titles, list replacements and cards moved out of the list', async ({ page }) => {
    await page.goto(`${origin}/?lang=en`);
    const bar = page.locator('#mission_bar_1');
    await expect(bar).toHaveAccessibleName('Mission progress');
    await bar.evaluate(node => node.setAttribute('title', 'Work remaining'));
    await expect(bar).toHaveAccessibleName('Work remaining');
    await bar.evaluate(node => node.removeAttribute('title'));
    await expect(bar).toHaveAccessibleName('Mission progress');

    await page.locator('#missions_outer').evaluate(list => {
        const replacement = list.cloneNode(true) as HTMLElement;
        replacement.querySelector('#mission_bar_1')!.removeAttribute('aria-label');
        replacement.querySelector('#mission_vehicle_state_1')!.removeAttribute('alt');
        list.replaceWith(replacement);
    });
    await expect(bar).toHaveAccessibleName('Mission progress');
    const icon = page.locator('#mission_vehicle_state_1');
    await expect(icon).toHaveAttribute('alt', 'Unattended');
    await icon.evaluate(node => document.body.append(node));
    await expect(icon).not.toHaveAttribute('alt');
});

test('mission filters announce native state changes and keep states set by the game', async ({ page }) => {
    await page.goto(origin + '/?lang=nl');
    const filters = page.locator('#missions-panel-head .mission_selection');
    await expect(filters).toHaveCount(10);
    await expect(page.locator('#missions-panel-head .mission_selection[aria-pressed=true]')).toHaveCount(10);
    const filter = filters.first();
    await filter.evaluate(node => node.addEventListener('click', () => node.classList.replace('btn-success', 'btn-danger')));
    await filter.click();
    await expect(filter).toHaveAttribute('aria-pressed', 'false');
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
});

test('station filters keep their positions and expose the game’s current selection', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto(origin + '/?lang=de');
    const group = page.locator('#btn-group-building-select');
    const links = group.locator('a.building_selection');
    const positions = () => group.locator('a').evaluateAll(nodes => nodes.map(node => {
        const { x, y } = node.getBoundingClientRect();
        return [x, y];
    }));
    const before = await positions();
    await links.nth(1).click();
    expect(await positions()).toEqual(before);
    const fire = group.getByRole('button', { name: 'Fire' });
    await expect(fire).toHaveAttribute('aria-pressed', 'true');
    await fire.focus();
    await page.keyboard.down('Space');
    await page.keyboard.down('Space');
    await page.keyboard.up('Space');
    await expect(fire).toHaveAttribute('aria-pressed', 'false');
    expect(await page.evaluate(() => window.__buildingFilterClicks)).toBe(2);
    await fire.press('Enter');
    await expect(fire).toHaveAttribute('aria-pressed', 'true');
    await links.last().dblclick();
    await expect(fire).toHaveAttribute('aria-pressed', 'false');
    await expect(group.getByRole('link', { name: 'Show all' })).not.toHaveAttribute('aria-pressed');
    await group.evaluate(node => {
        const fresh = node.cloneNode(true) as HTMLElement;
        for (const link of fresh.children) {
            link.removeAttribute('role');
            link.removeAttribute('aria-pressed');
        }
        fresh.firstElementChild!.setAttribute('role', 'link');
        node.replaceWith(fresh);
        window.__bindBuildingFilters();
    });
    await expect(group.getByRole('button', { name: 'Police' })).toHaveAttribute('aria-pressed', 'true');
    await expect(links.first()).not.toHaveAttribute('aria-pressed');
    await expect(links.first()).toHaveAttribute('role', 'link');
    await links.last().evaluate(node => node.removeAttribute('role'));
    await expect(links.last()).not.toHaveAttribute('aria-pressed');
    await expect(links.last()).not.toHaveAttribute('role');
});

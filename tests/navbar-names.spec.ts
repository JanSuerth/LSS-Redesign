import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { prepare } from './harness.ts';

const picture = '/images/synthetic.png';
// The game's top bar: logo, credits and coins that show only a number, icons beside labels, and the daily reward
// button whose label is shown only at phone width.
const addGameBar = (page: Page) => page.evaluate(picture => {
    document.title = 'SYNTHETIC-GAME.TEST - A synthetic dispatch game';
    document.head.insertAdjacentHTML('beforeend', '<style>.visible-xs { display: none !important; } .dropdown-menu { display: none; }</style>');
    document.getElementById('col_navbar_holder')!.innerHTML = `
        <a class="navbar-brand" href="/"><img src="${picture}" class="logoSmall"></a>
        <ul class="nav navbar-nav">
            <li><a id="navigation_top" class="lightbox-open" href="/credits"><img class="navbar-icon" src="${picture}"> <span class="credits-value">1,234</span></a></li>
            <li><a id="coins_top" class="lightbox-open" href="/coins"><img class="navbar-icon" src="${picture}"> <span class="coins-value">56</span></a></li>
            <li><div class="tasks_and_events_navbar"><img class="icon" src="${picture}" width="24" height="24">Tasks</div></li>
            <li class="dropdown"><a href="#" id="menu_daily_rewards" role="button" class="dropdown-toggle">
                <span class="glyphicon glyphicon-gift"></span> <span class="visible-xs">Daily rewards</span> <b class="caret"></b></a></li>
            <li class="dropdown"><a href="#" id="menu_alliance" class="dropdown-toggle"><img src="${picture}" alt="Alliance"> <span class="visible-xs">Team</span></a></li>
            <li class="dropdown"><a href="#" id="menu_profile" class="dropdown-toggle">Profile</a>
                <ul class="dropdown-menu"><li><a href="/note"><img class="icon" src="${picture}" width="24" height="24">Note</a></li></ul></li>
        </ul>`;
}, picture);

test('top bar: pictures are named or marked as decoration and the daily reward button has a name', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.route(`**${picture}`, route => route.fulfill({ contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="#666"/></svg>' }));
    await page.goto('https://game.test/?lang=en&theme=light');
    await expect(page.locator('.lssw-workspace')).toBeVisible();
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
    expect(harness.errors).toEqual([]);
});

test('top bar: names of others are kept and the original view removes the layout\'s', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/?lang=en&theme=light');
    await expect(page.locator('.lssw-workspace')).toBeVisible();
    await addGameBar(page);
    const credits = page.locator('#navigation_top img');
    const daily = page.locator('#menu_daily_rewards');
    await expect(credits).toHaveAttribute('alt', 'Credits');
    await credits.evaluate(node => node.setAttribute('alt', 'Money'));
    // The game rewrites the count; the name set by others stays.
    await page.locator('#navigation_top .credits-value').evaluate(node => { node.textContent = '1,240'; });
    await expect(credits).toHaveAttribute('alt', 'Money');
    // A label shown at every width makes the layout's name unnecessary.
    await expect(daily).toHaveAttribute('aria-label', 'Daily rewards');
    await daily.evaluate(node => node.querySelector('.visible-xs')!.classList.remove('visible-xs'));
    await expect(daily).not.toHaveAttribute('aria-label');
    await page.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
    await expect(page.locator('body')).not.toHaveClass(/lssw-tone/);
    await expect(page.locator('.logoSmall')).not.toHaveAttribute('alt');
    await expect(credits).toHaveAttribute('alt', 'Money');
    await expect(page.locator('.tasks_and_events_navbar img')).not.toHaveAttribute('alt');
    expect(harness.errors).toEqual([]);
});

test('map filter button: its picture is marked as decoration beside the button name', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/?lang=en&theme=light');
    await expect(page.locator('.lssw-workspace')).toBeVisible();
    const button = page.locator('.map-filters-btn');
    await button.evaluate(node => node.insertAdjacentHTML('beforeend', '<img src="/images/layer_filter_dark.svg" style="width:24px;height:24px">'));
    const image = button.locator('img');
    await expect(image).toHaveAttribute('alt', '');
    await expect(button).toHaveAccessibleName('Map filters');
    await page.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
    await expect(page.locator('body')).not.toHaveClass(/lssw-tone/);
    await expect(image).not.toHaveAttribute('alt');
    expect(harness.errors).toEqual([]);
});

test('top bar: follows text and width changes, keeps a named child and ignores SVG links', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('https://game.test/?lang=en&theme=light');
    await expect(page.locator('.lssw-workspace')).toBeVisible();
    await addGameBar(page);
    const daily = page.locator('#menu_daily_rewards');
    await expect(daily).toHaveAttribute('aria-label', 'Daily rewards');
    // The game rewrites only the text node.
    await daily.evaluate(node => { (node.querySelector('.visible-xs')!.firstChild as Text).data = 'Daily reward ready'; });
    await expect(daily).toHaveAttribute('aria-label', 'Daily reward ready');
    // A breakpoint shows the label: the layout's name is no longer needed, and comes back when it is hidden again.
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
    expect(harness.errors).toEqual([]);
});

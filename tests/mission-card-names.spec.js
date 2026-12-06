import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { prepare } from './harness.js';

const openOverview = async (page, lang = 'en') => {
    await page.goto(`https://game.test/?lang=${lang}&theme=light`);
    await expect(page.locator('.lssw-workspace')).toBeVisible();
};

test('mission cards: each bar is named with the progress made and each state picture says the state', async ({ context, page }) => {
    const harness = await prepare(context);
    await openOverview(page);
    const bar = page.locator('#mission_bar_1');
    const state = page.locator('#mission_vehicle_state_1');
    await expect(page.getByRole('progressbar', { name: 'Mission progress' })).toHaveAttribute('aria-valuenow', '0');
    await expect(state).toHaveAttribute('alt', 'Unattended');
    // The game moves the bar and swaps the picture as units arrive.
    await bar.evaluate(node => { node.style.width = '30%'; });
    await expect(bar).toHaveAttribute('aria-valuenow', '70');
    await state.evaluate(node => node.setAttribute('src', '/images/fire_gruen.png'));
    await expect(state).toHaveAttribute('alt', 'In progress, all requirements met');
    // A new card is named as it arrives.
    await page.locator('#missions-panel-body').evaluate(body => {
        const card = body.querySelector('.missionSideBarEntry').cloneNode(true);
        for (const node of card.querySelectorAll('[id]')) node.id = node.id.replace(/_1$/, '_2');
        for (const node of card.querySelectorAll('[alt], [aria-label], [aria-valuenow]')) {
            for (const name of ['alt', 'aria-label', 'aria-valuenow']) node.removeAttribute(name);
        }
        card.querySelector('img').setAttribute('src', '/images/caraccident_gelb.png');
        card.querySelector('.progress-bar').style.width = '64.5%';
        body.append(card);
    });
    await expect(page.locator('#mission_vehicle_state_2')).toHaveAttribute('alt', 'Attended, not all requirements met');
    await expect(page.locator('#mission_bar_2')).toHaveAttribute('aria-valuenow', '35');
    await expect(page.locator('#mission_bar_2')).toHaveAttribute('aria-label', 'Mission progress');
    expect(harness.unexpected).toEqual([]);
    expect(harness.errors).toEqual([]);
});

test('mission cards: values of others are kept and the original view removes the layout\'s', async ({ context, page }) => {
    const harness = await prepare(context);
    await openOverview(page);
    const bar = page.locator('#mission_bar_1');
    const state = page.locator('#mission_vehicle_state_1');
    await expect(state).toHaveAttribute('alt', 'Unattended');
    await state.evaluate(node => node.setAttribute('alt', 'Fire'));
    await bar.evaluate(node => { node.style.width = '50%'; });
    await expect(bar).toHaveAttribute('aria-valuenow', '50');
    await expect(state).toHaveAttribute('alt', 'Fire');
    // A value the game sets itself wins.
    await bar.evaluate(node => node.setAttribute('aria-valuenow', '12'));
    await bar.evaluate(node => { node.style.width = '40%'; });
    await page.waitForTimeout(100);
    await expect(bar).toHaveAttribute('aria-valuenow', '12');
    // A bar that loses its class loses the layout's name.
    await bar.evaluate(node => node.classList.remove('progress-bar'));
    await expect(bar).not.toHaveAttribute('aria-label');
    await bar.evaluate(node => node.classList.add('progress-bar'));
    await expect(bar).toHaveAttribute('aria-label', 'Mission progress');
    await page.evaluate(() => window.GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
    await expect(page.locator('body')).not.toHaveClass(/lssw-tone/);
    await expect(bar).not.toHaveAttribute('aria-label');
    await expect(bar).toHaveAttribute('aria-valuenow', '12');
    await expect(state).toHaveAttribute('alt', 'Fire');
    expect(harness.errors).toEqual([]);
});

test('mission cards: names follow the game language', async ({ context, page }) => {
    const harness = await prepare(context);
    await openOverview(page, 'nl');
    await expect(page.locator('#mission_bar_1')).toHaveAttribute('aria-label', 'Inzetvoortgang');
    await expect(page.locator('#mission_vehicle_state_1')).toHaveAttribute('alt', 'Onverwerkt');
    expect(harness.errors).toEqual([]);
});

test('axe: mission cards have no unnamed bars or pictures', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.setViewportSize({ width: 1280, height: 900 });
    await openOverview(page);
    await expect(page.locator('#mission_bar_1')).toHaveAttribute('aria-label', 'Mission progress');
    const results = await new AxeBuilder({ page }).include('#missions-panel-body')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations.flatMap(violation => violation.nodes.map(node => `${violation.id}: ${node.target.join(' ')}`))).toEqual([]);
    expect(harness.errors).toEqual([]);
});

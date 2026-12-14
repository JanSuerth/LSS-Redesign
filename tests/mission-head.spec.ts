import { expect, test } from '@playwright/test';
import { prepare } from './harness.ts';

// Relative luminance contrast of two CSS rgb() colours.
const contrast = (first: string, second: string) => {
    const luminance = (color: string) => {
        const [r, g, b] = color.match(/\d+(\.\d+)?/g)!.slice(0, 3).map(Number).map(value => {
            const channel = value / 255;
            return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
    return (light + 0.05) / (dark + 0.05);
};

for (const theme of ['light', 'dark']) {
    test(`mission head, ${theme}: personnel counts and the dispatch count are readable`, async ({ context, page }) => {
        const harness = await prepare(context);
        await page.goto(`https://game.test/missions/1?lang=en&theme=${theme}`);
        await expect(page.locator('body')).toHaveClass(/lssw-game-buttons/);
        const counts = await page.locator('#amount_of_people .label, #mission_alarm_btn .badge').evaluateAll(nodes => nodes.map(node => ({
            text: node.textContent.trim(), fg: getComputedStyle(node).color, bg: getComputedStyle(node).backgroundColor,
        })));
        expect(counts).toHaveLength(4);
        for (const { text, fg, bg } of counts) expect(contrast(fg, bg), `${text}: ${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
        // Switched-off game buttons keep the game's colours.
        await page.evaluate(() => window.GM_setValue(`${location.origin}:spielbuttonsOptik`, false));
        await expect(page.locator('#amount_of_people .label-warning')).toHaveCSS('background-color', 'rgb(240, 173, 78)');
        await expect(page.locator('#mission_alarm_btn .badge')).toHaveCSS('color', 'rgb(92, 184, 92)');
        expect(harness.errors).toEqual([]);
    });
}

test('mission head: the progress bar is named and shows the progress made', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/missions/1?lang=en&theme=light');
    const bar = page.getByRole('progressbar', { name: 'Mission progress' });
    // The game draws the work still left: 75 % left is 25 % done.
    await expect(bar).toHaveAttribute('aria-valuenow', '25');
    await expect(bar).toHaveAttribute('aria-valuemin', '0');
    await expect(bar).toHaveAttribute('aria-valuemax', '100');
    // The picture's state is named: the fixture's picture carries none, the game's red, yellow and green ones do.
    const state = page.locator('#mission_general_info img');
    await expect(state).toHaveAttribute('alt', '');
    for (const [file, name] of [['fire_gelb.png', 'Attended, not all requirements met'], ['clock_gruen.png?1', 'In progress, all requirements met'],
        ['fire_rot.png', 'Unattended']]) {
        await state.evaluate((node, source) => node.setAttribute('src', `/images/${source}`), file);
        await expect(state).toHaveAttribute('alt', name);
    }
    await page.locator('#mission_bar_1').evaluate(node => { node.style.width = '40%'; });
    await expect(bar).toHaveAttribute('aria-valuenow', '60');
    // Only an empty bar is complete, and a width that is no share of the track gives no value.
    await page.locator('#mission_bar_1').evaluate(node => { node.style.width = '0.4%'; });
    await expect(bar).toHaveAttribute('aria-valuenow', '99');
    await page.locator('#mission_bar_1').evaluate(node => { node.style.width = '40px'; });
    await expect(bar).not.toHaveAttribute('aria-valuenow');
    await page.locator('#mission_bar_1').evaluate(node => { node.style.width = '0%'; });
    await expect(bar).toHaveAttribute('aria-valuenow', '100');
    await page.locator('#mission_bar_1').evaluate(node => { node.style.width = '40%'; });
    await expect(bar).toHaveAttribute('aria-valuenow', '60');
    // A range the game sets itself is kept whole.
    await page.locator('#mission_bar_1').evaluate(node => node.setAttribute('aria-valuenow', '7'));
    await expect(bar).not.toHaveAttribute('aria-valuemin');
    await expect(bar).not.toHaveAttribute('aria-valuemax');
    await expect(bar).toHaveAttribute('aria-valuenow', '7');
    // The original view gives back the game's markup, also a value the game sets just before.
    await page.locator('#mission_bar_1').evaluate(node => node.removeAttribute('aria-valuenow'));
    await expect(bar).toHaveAttribute('aria-valuenow', '60');
    await page.evaluate(() => {
        document.getElementById('mission_bar_1')!.setAttribute('aria-valuenow', '7');
        window.GM_setValue(`${location.origin}:ansichtsmodus`, 'off');
    });
    await expect(page.locator('body')).not.toHaveClass(/lssw-mission/);
    await expect(page.locator('#mission_bar_1')).not.toHaveAttribute('aria-label');
    await expect(page.locator('#mission_bar_1')).toHaveAttribute('aria-valuenow', '7');
    await expect(page.locator('#mission_general_info img')).not.toHaveAttribute('alt');
    await page.evaluate(() => window.GM_setValue(`${location.origin}:ansichtsmodus`, 'layout'));
    await expect(page.locator('#mission_bar_1')).toHaveAttribute('aria-label', 'Mission progress');
    expect(harness.errors).toEqual([]);
});

test('mission head: a bar that becomes one later is named', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/missions/1?lang=en&theme=light');
    await expect(page.getByRole('progressbar', { name: 'Mission progress' })).toHaveCount(1);
    await page.locator('#mission_bar_1').evaluate(node => node.classList.remove('progress-bar'));
    await expect(page.locator('#mission_bar_1')).not.toHaveAttribute('aria-label');
    await page.locator('#mission_bar_1').evaluate(node => node.classList.add('progress-bar'));
    await expect(page.locator('#mission_bar_1')).toHaveAttribute('aria-label', 'Mission progress');
    expect(harness.errors).toEqual([]);
});

for (const [lang, name] of [['de', 'Einsatzfortschritt'], ['nl', 'Inzetvoortgang']]) {
    test(`mission head: the progress bar is named in ${lang}`, async ({ context, page }) => {
        const harness = await prepare(context);
        await page.goto(`https://game.test/missions/1?lang=${lang}&theme=light`);
        await expect(page.getByRole('progressbar', { name })).toHaveAttribute('aria-valuenow', '25');
        expect(harness.errors).toEqual([]);
    });
}

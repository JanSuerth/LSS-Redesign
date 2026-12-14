import AxeBuilder from '@axe-core/playwright';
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
    test(`tasks window, ${theme}: counts sit beside a slim bar in readable colours`, async ({ context, page }) => {
        const harness = await prepare(context);
        await page.goto(`https://game.test/tasks/index?lang=en&theme=${theme}`);
        await expect(page.locator('body')).toHaveClass(/lssw-window/);
        const bars = await page.locator('.task_panel .progress').evaluateAll(nodes => nodes.map(progress => {
            const fill = progress.querySelector('.progress-bar')!;
            const count = progress.lastElementChild!;
            const track = getComputedStyle(progress, '::before');
            const surface = getComputedStyle(document.body).backgroundColor;
            return {
                text: count.textContent.trim(), fg: getComputedStyle(count).color, surface,
                fill: getComputedStyle(fill).backgroundColor, track: track.backgroundColor,
                fillWidth: fill.getBoundingClientRect().width, trackWidth: progress.getBoundingClientRect().width
                    - count.getBoundingClientRect().width,
                countLeft: count.getBoundingClientRect().left, fillRight: progress.getBoundingClientRect().left
                    + progress.getBoundingClientRect().width - count.getBoundingClientRect().width,
                height: fill.getBoundingClientRect().height,
            };
        }));
        expect(bars.map(({ text }) => text)).toEqual(['40/40', '600/1,500', '0/1']);
        for (const bar of bars) {
            expect(contrast(bar.fg, bar.surface), `${bar.text}: ${bar.fg} on ${bar.surface}`).toBeGreaterThanOrEqual(4.5);
            // The filled share stays distinguishable from the rest of the track.
            expect(contrast(bar.fill, bar.track), `${bar.fill} on ${bar.track}`).toBeGreaterThanOrEqual(3);
            // The count no longer overlaps the bar.
            expect(bar.countLeft).toBeGreaterThanOrEqual(bar.fillRight - 0.01); // subpixel rounding in Firefox
            expect(bar.height).toBe(8);
        }
        // The fill keeps the game's share of the track: full, 40 % and empty.
        const [full, partial, empty] = bars;
        expect(full.fillWidth).toBeGreaterThan(partial.fillWidth);
        expect(Math.abs(partial.fillWidth / (partial.trackWidth - 8) - 0.4)).toBeLessThan(0.02);
        expect(empty.fillWidth).toBe(0);
        const badge = page.locator('.finished-tasks-tab');
        const [badgeFg, badgeBg] = await badge.evaluate(node => [getComputedStyle(node).color, getComputedStyle(node).backgroundColor]);
        expect(contrast(badgeFg, badgeBg)).toBeGreaterThanOrEqual(4.5);
        const heading = page.locator('.panel-success > .panel-heading');
        const [headFg, headBg, headImage] = await heading.evaluate(node => [
            getComputedStyle(node).color, getComputedStyle(node).backgroundColor, getComputedStyle(node).backgroundImage]);
        expect(contrast(headFg, headBg)).toBeGreaterThanOrEqual(4.5);
        expect(headImage).toBe('none');
        expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
        expect(harness.errors).toEqual([]);
    });
}

test('tasks window: every bar is named by its task and carries its count', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/tasks/index?lang=en&theme=light');
    await expect(page.locator('body')).toHaveClass(/lssw-window/);
    const bars = page.getByRole('progressbar');
    await expect(bars).toHaveCount(3);
    await expect(page.getByRole('progressbar', { name: '[Training] Treat 1,500 patients' })).toHaveAttribute('aria-valuetext', '600/1,500');
    const values = await bars.evaluateAll(nodes => nodes.map(node => ['aria-valuemin', 'aria-valuenow', 'aria-valuemax']
        .map(name => node.getAttribute(name))));
    expect(values).toEqual([['0', '40', '40'], ['0', '600', '1500'], ['0', '0', '1']]);
    // The count is read once, as the bar's value.
    await expect(page.locator('.task_panel .progress > :not(.progress-bar)').first()).toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('.task_panel img.navbar-icon').first()).toHaveAttribute('alt', '');
    // The selected tab is exposed like in the other windows.
    await expect(page.getByRole('tab', { name: 'All tasks' })).toHaveAttribute('aria-selected', 'true');
    // A count the game updates is followed, whether it replaces the text or edits it in place.
    const count = page.locator('.task_panel').nth(1).locator('.progress > :not(.progress-bar)');
    await count.evaluate(node => { node.textContent = '700/1,500'; });
    await expect(bars.nth(1)).toHaveAttribute('aria-valuenow', '700');
    await expect(bars.nth(1)).toHaveAttribute('aria-valuetext', '700/1,500');
    await count.evaluate(node => { (node.firstChild as Text).data = '800/1,500'; });
    await expect(bars.nth(1)).toHaveAttribute('aria-valuenow', '800');
    await expect(bars.nth(1)).toHaveAttribute('aria-valuetext', '800/1,500');
    // A renamed task renames its bar.
    await page.locator('.task_panel').nth(1).locator('.panel-heading > div > div:first-child').evaluate(node => {
        (node.lastChild as Text).data = ' Treat 2,000 patients';
    });
    await expect(bars.nth(1)).toHaveAccessibleName('[Training] Treat 2,000 patients');
    expect(harness.errors).toEqual([]);
});

test('tasks window: a count without a usable value stays readable as text', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/tasks/index?lang=en&theme=light');
    const bar = page.getByRole('progressbar').nth(2);
    const count = page.locator('.task_panel').nth(2).locator('.progress > :not(.progress-bar)');
    await expect(count).toHaveAttribute('aria-hidden', 'true');
    for (const text of ['0/0', 'Done']) {
        await count.evaluate((node, value) => { node.textContent = value; }, text);
        await expect(count).not.toHaveAttribute('aria-hidden');
        for (const name of ['aria-valuetext', 'aria-valuenow', 'aria-valuemin', 'aria-valuemax']) await expect(bar).not.toHaveAttribute(name);
        await expect(bar).toHaveAccessibleName('[Training] Build 1 station');
    }
    expect(harness.errors).toEqual([]);
});

test('tasks window: a range the game sets itself is kept whole', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/tasks/index?lang=en&theme=light');
    const bar = page.getByRole('progressbar').nth(1);
    const count = page.locator('.task_panel').nth(1).locator('.progress > :not(.progress-bar)');
    await expect(bar).toHaveAttribute('aria-valuemax', '1500');
    // The game exposes a percentage: none of the layout's count values may mix with it.
    await bar.evaluate(node => node.setAttribute('aria-valuemax', '100'));
    for (const name of ['aria-valuetext', 'aria-valuenow', 'aria-valuemin']) await expect(bar).not.toHaveAttribute(name);
    await expect(bar).toHaveAttribute('aria-valuemax', '100');
    await expect(count).not.toHaveAttribute('aria-hidden');
    // Once the game removes it again, the count values return.
    await bar.evaluate(node => node.removeAttribute('aria-valuemax'));
    await expect(bar).toHaveAttribute('aria-valuemax', '1500');
    await expect(bar).toHaveAttribute('aria-valuenow', '600');
    await expect(count).toHaveAttribute('aria-hidden', 'true');
    expect(harness.errors).toEqual([]);
});

test('tasks window: the original view gives back the game\'s bars and names', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/tasks/index?lang=en&theme=light');
    const bar = page.locator('.task_panel .progress-bar').first();
    const count = page.locator('.task_panel .progress > :not(.progress-bar)').first();
    await expect(bar).toHaveAttribute('aria-label', /./);
    await page.evaluate(() => window.GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
    await expect(page.locator('body')).not.toHaveClass(/lssw-window/);
    await expect(page.locator('.task_panel .progress').first()).toHaveCSS('background-color', 'rgb(119, 119, 119)');
    await expect(count).toHaveCSS('color', 'rgb(255, 255, 255)');
    for (const name of ['aria-label', 'aria-valuetext', 'aria-valuenow', 'aria-valuemin', 'aria-valuemax']) {
        await expect(bar).not.toHaveAttribute(name);
    }
    await expect(count).not.toHaveAttribute('aria-hidden');
    await expect(page.locator('.task_panel img.navbar-icon').first()).not.toHaveAttribute('alt');
    expect(harness.errors).toEqual([]);
});

test('tasks window: the signed installer starts the layout there', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    await page.goto('https://game.test/tasks/index?lang=en&theme=light');
    await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
    await expect(page.locator('body')).toHaveClass(/lssw-window/);
    expect(await page.evaluate(() => [...window.__menuCommands.keys()])).toEqual([]);
    expect(harness.unexpected).toEqual([]);
    expect(harness.errors).toEqual([]);
});

test('tasks window: the lightbox frame is restyled read-only, without picker or menu', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    await page.goto('https://game.test/window-frame?framePath=/tasks/index&lang=en&theme=light');
    const frame = page.frameLocator('iframe');
    await expect(frame.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
    await expect(frame.locator('body')).toHaveClass(/lssw-window/);
    await expect(frame.getByRole('progressbar').first()).toHaveAttribute('aria-valuetext', '40/40');
    await expect(frame.locator('#lssw-version-dialog')).toHaveCount(0);
    await expect(frame.locator('.lssw-workspace')).toHaveCount(0);
    const child = page.frames().find(candidate => candidate.url().includes('/tasks/index'))!;
    expect(await child.evaluate(() => [...window.__menuCommands.keys()])).toEqual([]);
    expect(harness.requests.map(({ path }) => path).filter(path => !path.startsWith('/layouts/'))).toEqual([]);
    expect(harness.unexpected).toEqual([]);
    expect(harness.errors).toEqual([]);
});

for (const theme of ['light', 'dark']) for (const width of [900, 1280]) {
    test(`axe: tasks window, ${theme}, ${width}px`, async ({ context, page }) => {
        const harness = await prepare(context);
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`https://game.test/tasks/index?lang=en&theme=${theme}`);
        await expect(page.locator('body')).toHaveClass(/lssw-window/);
        await expect(page.getByRole('progressbar').first()).toHaveAttribute('aria-label', /./);
        const results = await new AxeBuilder({ page }).include('#iframe-inside-container')
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        expect(results.violations.flatMap(violation => violation.nodes.map(node => `${violation.id}: ${node.target.join(' ')}`))).toEqual([]);
        expect(harness.errors).toEqual([]);
    });
}

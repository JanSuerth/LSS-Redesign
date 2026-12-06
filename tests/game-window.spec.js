import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { prepare } from './harness.js';

// Relative luminance contrast of two CSS rgb() colours.
const contrast = (first, second) => {
    const luminance = color => {
        const [r, g, b] = color.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map(value => {
            const channel = value / 255;
            return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a);
    return (light + 0.05) / (dark + 0.05);
};

const colours = page => page.locator('#iframe-inside-container :is(.btn, .label, .badge)').evaluateAll(nodes => nodes.map(node => ({
    text: node.textContent.trim() || node.getAttribute('aria-label'),
    fg: getComputedStyle(node).color,
    bg: getComputedStyle(node).backgroundColor,
    height: node.getBoundingClientRect().height,
})));

for (const path of ['/buildings/1', '/vehicles/1']) for (const theme of ['light', 'dark']) {
    test(`game window ${path}, ${theme}: buttons and labels are readable and small buttons reach 24px`, async ({ context, page }) => {
        const harness = await prepare(context);
        await page.goto(`https://game.test${path}?lang=en&theme=${theme}`);
        await expect(page.locator('body')).toHaveClass(/lssw-window/);
        await expect(page.locator('body')).toHaveClass(/lssw-game-buttons/);
        for (const { text, fg, bg } of await colours(page)) {
            expect(contrast(fg, bg), `${text}: ${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
        }
        const small = await page.locator('#iframe-inside-container .btn-xs').evaluateAll(nodes =>
            nodes.map(node => node.getBoundingClientRect().height));
        for (const height of small) expect(height).toBeGreaterThanOrEqual(24);
        // Status chips and badges that already pass keep the game's colours.
        await expect(page.locator('.building_list_fms_2')).toHaveCSS('background-color', 'rgb(248, 163, 91)');
        await expect(page.locator('.badge-feuerwehr')).toHaveCSS('background-color', 'rgb(201, 48, 44)');
        // Restyling acts on nothing: no game action was triggered.
        expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
        expect(harness.errors).toEqual([]);
    });
}

test('game window: buttons keep the shared inner ring, other controls get one outside', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/buildings/1?lang=en&theme=light');
    await expect(page.locator('body')).toHaveClass(/lssw-window/);
    const ring = async selector => {
        await page.locator(selector).first().focus();
        await page.keyboard.press('Shift+Tab');
        await page.keyboard.press('Tab');
        await expect(page.locator(selector).first()).toBeFocused();
        return page.evaluate(() => {
            const style = getComputedStyle(document.activeElement);
            return { style: style.outlineStyle, offset: parseFloat(style.outlineOffset), color: style.outlineColor, bg: style.backgroundColor };
        });
    };
    // Inside the button: no clipping container can hide it, and it contrasts with the fill.
    const button = await ring('#building-navigation-container a');
    expect(button.style).toBe('solid');
    expect(button.offset).toBeLessThan(0);
    expect(contrast(button.color, button.bg)).toBeGreaterThanOrEqual(3);
    // Outside a text link, against the page.
    const link = await ring('#vehicle_table tbody a:not(.btn)');
    expect(link.style).toBe('solid');
    expect(link.offset).toBeGreaterThan(0);
    expect(contrast(link.color, 'rgb(255, 255, 255)')).toBeGreaterThanOrEqual(3);
    expect(harness.errors).toEqual([]);
});

test('game window: the original view and switched-off game buttons keep the native look', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/buildings/1?lang=en&theme=light');
    const previous = page.locator('#building-navigation-container a').first();
    await expect(previous).not.toHaveCSS('background-color', 'rgb(92, 184, 92)');

    await page.evaluate(() => window.GM_setValue(`${location.origin}:spielbuttonsOptik`, false));
    await expect(page.locator('body')).not.toHaveClass(/lssw-game-buttons/);
    await expect(previous).toHaveCSS('background-color', 'rgb(92, 184, 92)');
    await expect(page.locator('.label-default')).toHaveCSS('background-color', 'rgb(119, 119, 119)');

    await page.evaluate(() => window.GM_setValue(`${location.origin}:spielbuttonsOptik`, true));
    await expect(previous).not.toHaveCSS('background-color', 'rgb(92, 184, 92)');
    await page.evaluate(() => window.GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
    await expect(page.locator('body')).not.toHaveClass(/lssw-window/);
    await expect(previous).toHaveCSS('background-color', 'rgb(92, 184, 92)');
    expect(harness.errors).toEqual([]);
});

test('game window: a same-origin lightbox frame is restyled', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/window-frame?lang=en&theme=light');
    const frame = page.frameLocator('iframe');
    await expect(frame.locator('body')).toHaveClass(/lssw-window/);
    await expect(frame.locator('.label-success')).toHaveCSS('background-color', 'rgb(35, 107, 80)');
    // The overview layout never starts inside the window.
    await expect(frame.locator('.lssw-workspace')).toHaveCount(0);
    expect(harness.errors).toEqual([]);
});

test('game window: the signed installer starts the layout read-only, without picker, menu or update checks', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    await page.goto('https://game.test/buildings/1?lang=en&theme=light');
    await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
    await expect(page.locator('body')).toHaveClass(/lssw-game-buttons/);
    await expect(page.locator('#lssw-version-dialog')).toHaveCount(0);
    expect(await page.evaluate(() => [...window.__menuCommands.keys()])).toEqual([]);
    // The page may read and watch preferences, but a write through the bridge is refused.
    await page.evaluate(() => document.getElementById('lss-redesign-pages-runtime')?.dispatchEvent(new CustomEvent(
        'lssw-pages-request', { detail: JSON.stringify(['set', 'lssw-update-check-v1', { checkedAt: 1 }]) })));
    await page.waitForTimeout(300);
    expect(harness.saved['lssw-update-check-v1']).toBeUndefined();
    // Only the module itself was fetched: no release, catalog or package check.
    expect(harness.requests.map(({ path }) => path).filter(path => !path.startsWith('/layouts/'))).toEqual([]);
    expect(harness.unexpected).toEqual([]);
    expect(harness.errors).toEqual([]);
});

test('game window: a selected older layout keeps the window native and starts nothing', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true, initialSelection: '1.8.4' });
    await page.goto('https://game.test/buildings/1?lang=en&theme=light');
    await page.waitForTimeout(500);
    await expect(page.locator('html')).not.toHaveAttribute('data-lssw-runtime', /./);
    await expect(page.locator('body')).not.toHaveClass(/lssw-window/);
    expect(harness.requests).toEqual([]);
    expect(harness.errors).toEqual([]);
});

test('game window: a failed selected module there does not hold back the layout elsewhere', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true, badModule: true });
    harness.saved['https://game.test:lssw-layout-selection-v1'] = harness.saved['lssw-pages-release-v1'];
    await page.goto('https://game.test/buildings/1?lang=en&theme=light');
    await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'bundled');
    await expect(page.locator('body')).toHaveClass(/lssw-window/);
    expect(harness.saved['lssw-pages-load-failure-v1:https://game.test']).toBeUndefined();
    expect(harness.errors).toEqual([]);
});

test('game window: a frame from another origin is left alone', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    await page.goto('https://other-game.test/window-frame?frameOrigin=https://game.test&lang=en&theme=light');
    const frame = page.frameLocator('iframe');
    await expect(frame.locator('#iframe-inside-container')).toBeVisible();
    await page.waitForTimeout(500);
    await expect(frame.locator('body')).not.toHaveClass(/lssw-window/);
    await expect(frame.locator('html')).not.toHaveAttribute('data-lssw-runtime', /./);
    expect(harness.errors).toEqual([]);
});

test('game window: labels inside buttons keep their colours', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/buildings/1?lang=en&theme=light');
    await expect(page.locator('body')).toHaveClass(/lssw-window/);
    await page.locator('.form-actions .btn-default').evaluate(button => {
        button.insertAdjacentHTML('beforeend', ' <span class="label label-default">3</span>');
    });
    // Another script's counter inside a button keeps the game's grey instead of the window palette.
    await expect(page.locator('.form-actions .btn-default .label')).toHaveCSS('background-color', 'rgb(119, 119, 119)');
    expect(harness.errors).toEqual([]);
});

for (const theme of ['light', 'dark']) for (const width of [390, 1280]) {
    test(`axe: game window, ${theme}, ${width}px`, async ({ context, page }) => {
        const harness = await prepare(context);
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`https://game.test/buildings/1?lang=en&theme=${theme}`);
        await expect(page.locator('body')).toHaveClass(/lssw-window/);
        const results = await new AxeBuilder({ page }).include('#iframe-inside-container')
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        expect(results.violations.flatMap(violation => violation.nodes.map(node => `${violation.id}: ${node.target.join(' ')}`))).toEqual([]);
        expect(harness.errors).toEqual([]);
    });
}

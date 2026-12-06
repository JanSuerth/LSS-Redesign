import { expect, test } from '@playwright/test';
import { prepare } from './harness.js';

const mission = (theme = 'light') => `https://game.test/missions/1?kind=alliance&lang=en&theme=${theme}`;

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

const measure = page => page.evaluate(() => {
    const box = selector => document.querySelector(selector).getBoundingClientRect();
    const form = box('#new_mission_reply');
    return {
        form,
        heading: box('#h2_write_feedback'),
        label: box('#new_mission_reply .checkbox label'),
        field: box('#new_mission_reply .input-group'),
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
});

for (const width of [1208, 390]) {
    test(`reply form: heading and alliance chat switch share a row above the field at ${width}px`, async ({ context, page }) => {
        const harness = await prepare(context);
        await page.setViewportSize({ width, height: 900 });
        await page.goto(mission());
        await expect(page.locator('body')).toHaveClass(/lssw-mission/);
        const styled = await measure(page);
        // One row: the switch sits beside the heading, centred on it.
        expect(Math.abs((styled.label.top + styled.label.bottom) / 2 - (styled.heading.top + styled.heading.bottom) / 2)).toBeLessThan(4);
        expect(styled.label.left).toBeGreaterThan(styled.heading.left);
        // The field spans the form below them.
        expect(styled.field.top).toBeGreaterThanOrEqual(styled.label.bottom);
        expect(Math.round(styled.field.width)).toBe(Math.round(styled.form.width));
        expect(styled.label.height).toBeGreaterThanOrEqual(24);
        expect(styled.overflow).toBe(0);

        // The original view keeps the game's three rows and is taller.
        await page.evaluate(() => window.GM_setValue(`${location.origin}:einsatzfensterOptik`, false));
        await expect(page.locator('body')).not.toHaveClass(/lssw-mission/);
        const native = await measure(page);
        expect(native.label.top).toBeGreaterThanOrEqual(native.heading.bottom);
        expect(native.form.height).toBeGreaterThan(styled.form.height + 15);
        expect(harness.errors).toEqual([]);
    });
}

test('reply form: the field is named by its heading only while the mission style is on', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto(mission());
    const field = page.locator('#mission_reply_content');
    await expect(field).toHaveAccessibleName('Write a reply');
    await expect(page.getByRole('checkbox', { name: 'Post in alliance chat' })).toBeChecked();

    await page.evaluate(() => window.GM_setValue(`${location.origin}:einsatzfensterOptik`, false));
    await expect(field).not.toHaveAttribute('aria-labelledby');
    await page.evaluate(() => window.GM_setValue(`${location.origin}:einsatzfensterOptik`, true));
    await expect(field).toHaveAttribute('aria-labelledby', 'h2_write_feedback');
    expect(harness.errors).toEqual([]);
});

test('reply form: an existing name from the game or another script is kept', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto(mission());
    const field = page.locator('#mission_reply_content');
    await expect(field).toHaveAttribute('aria-labelledby', 'h2_write_feedback');
    await page.evaluate(() => window.GM_setValue(`${location.origin}:einsatzfensterOptik`, false));
    await field.evaluate(node => node.setAttribute('aria-label', 'Own name'));
    await page.evaluate(() => window.GM_setValue(`${location.origin}:einsatzfensterOptik`, true));
    await expect(page.locator('body')).toHaveClass(/lssw-mission/);
    await expect(field).toHaveAccessibleName('Own name');
    await expect(field).not.toHaveAttribute('aria-labelledby');
    expect(harness.errors).toEqual([]);
});

for (const theme of ['light', 'dark']) {
    test(`reply form: send button text meets contrast and every control shows focus, ${theme}`, async ({ context, page }) => {
        const harness = await prepare(context);
        await page.goto(mission(theme));
        const send = page.getByRole('button', { name: 'Send', exact: true });
        const colors = await send.evaluate(node => ({ fg: getComputedStyle(node).color, bg: getComputedStyle(node).backgroundColor }));
        expect(contrast(colors.fg, colors.bg)).toBeGreaterThanOrEqual(4.5);

        // Hover keeps the shared hover colour instead of the game's gradient.
        await send.hover();
        const hover = await send.evaluate(node => getComputedStyle(node).backgroundColor);
        expect(hover).not.toBe(colors.bg);
        expect(contrast(colors.fg, hover)).toBeGreaterThanOrEqual(4.5);

        await page.locator('#mission_reply_alliance_chat').focus();
        for (const target of ['#mission_reply_alliance_chat', '#mission_reply_content', '#new_mission_reply .input-group-addon > .btn']) {
            await expect(page.locator(target)).toBeFocused();
            const outline = await page.locator(target).evaluate(node => getComputedStyle(node).outlineStyle);
            expect(outline).toBe('solid');
            await page.keyboard.press('Tab');
        }
        // Sending stays with the player: focus and hover alone sent nothing.
        expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
        expect(harness.errors).toEqual([]);
    });
}

test('reply form: the game colours stay when game button styling is off', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved['https://game.test:spielbuttonsOptik'] = false;
    await page.goto(mission());
    await expect(page.locator('body')).toHaveClass(/lssw-mission/);
    await expect(page.locator('body')).not.toHaveClass(/lssw-game-buttons/);
    const addon = await page.locator('#new_mission_reply .input-group-addon').evaluate(node => getComputedStyle(node).backgroundImage);
    expect(addon).toContain('linear-gradient');
    expect(harness.errors).toEqual([]);
});

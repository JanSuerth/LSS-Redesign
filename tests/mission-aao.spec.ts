import { expect, test, type Page } from '@playwright/test';
import { prepare } from './harness.ts';

const mission = (theme = 'light') => `https://game.test/missions/1?kind=own&lang=en&aaoGrid&theme=${theme}`;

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

// Room left for a name in a full-width button, and how every button sits in its column.
const measure = (page: Page) => page.locator('#mission_aao_no_category').evaluate(grid => {
    const context = document.createElement('canvas').getContext('2d')!;
    return [...grid.querySelectorAll('.aao_btn')].map(button => {
        const column = button.parentElement!;
        const columnStyle = getComputedStyle(column);
        const style = getComputedStyle(button);
        const mark = button.querySelector('.label')!.getBoundingClientRect().width;
        const inner = column.clientWidth - parseFloat(columnStyle.paddingLeft) - parseFloat(columnStyle.paddingRight);
        context.font = style.font;
        const name = button.textContent.trim();
        const room = inner - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
            - parseFloat(style.borderLeftWidth) - parseFloat(style.borderRightWidth) - mark - context.measureText(' ').width;
        const box = button.getBoundingClientRect();
        const columnBox = column.getBoundingClientRect();
        return {
            name, room, width: context.measureText(name).width, height: box.height,
            overflow: box.right - (columnBox.right - parseFloat(columnStyle.paddingRight)),
        };
    });
});

test('dispatch rules: names get more room, fit on one line when they can and stay inside their column', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.setViewportSize({ width: 1208, height: 900 });
    await page.goto(mission());
    await expect(page.locator('body')).toHaveClass(/lssw-mission/);
    const styled = await measure(page);
    for (const button of styled) {
        expect(button.overflow, button.name).toBeLessThanOrEqual(0.5);
        // A name that fits beside the mark stays on one line.
        if (button.width <= button.room - 1) expect(button.height, button.name).toBeLessThan(30);
    }

    // Compared with the game's own spacing, a name gets at least 6 px more room.
    await page.addStyleTag({ content: `
        .lssw-mission #mission-aao-group .row > [class*="col-"] > .aao_btn { padding-inline: 5px !important; }
        .lssw-mission #mission-aao-group .aao_btn > .label { padding-inline: .6em !important; }` });
    const native = await measure(page);
    expect(styled[0].room - native[0].room).toBeGreaterThanOrEqual(6);
    expect(harness.errors).toEqual([]);
});

for (const theme of ['light', 'dark']) {
    test(`dispatch rules: availability marks keep their hue and reach 3:1, ${theme}`, async ({ context, page }) => {
        const harness = await prepare(context);
        await page.goto(mission(theme));
        await expect(page.locator('body')).toHaveClass(/lssw-game-buttons/);
        for (const [selector, hue] of [['.label-success', 1], ['.label-danger', 0]] as const) {
            const mark = page.locator(`#mission_aao_no_category .aao_btn > ${selector}`).first();
            const { fg, bg } = await mark.evaluate(node => ({ fg: getComputedStyle(node).color, bg: getComputedStyle(node).backgroundColor }));
            expect(contrast(fg, bg), selector).toBeGreaterThanOrEqual(3);
            const channels = bg.match(/\d+/g)!.slice(0, 3).map(Number);
            expect(channels.indexOf(Math.max(...channels)), selector).toBe(hue);
        }
        expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
        expect(harness.errors).toEqual([]);
    });
}

test('dispatch rules: game button styling off and the original view keep the native marks and spacing', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto(mission());
    const mark = page.locator('#mission_aao_no_category .label-success').first();
    const button = page.locator('#mission_aao_no_category .aao_btn').first();
    await expect(button).toHaveCSS('padding-left', '4px');

    await page.evaluate(() => window.GM_setValue(`${location.origin}:spielbuttonsOptik`, false));
    await expect(mark).toHaveCSS('background-color', 'rgb(92, 184, 92)');
    await expect(button).toHaveCSS('padding-left', '4px');

    await page.evaluate(() => window.GM_setValue(`${location.origin}:einsatzfensterOptik`, false));
    await expect(page.locator('body')).not.toHaveClass(/lssw-mission/);
    await expect(button).toHaveCSS('padding-left', '5px');
    await expect(button).toHaveCSS('white-space', 'nowrap');
    expect(harness.errors).toEqual([]);
});

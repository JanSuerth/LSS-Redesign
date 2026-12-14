import { expect, test, type Page } from '@playwright/test';
import { prepare } from './harness.ts';

const mission = (theme = 'light') => `https://game.test/missions/1?kind=alliance&lang=en&theme=${theme}`;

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

const measure = (page: Page) => page.evaluate(() => {
    const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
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
            // The ring sits outside the control, so it is measured against what is behind the control.
            const ring = await page.locator(target).evaluate(node => {
                const style = getComputedStyle(node);
                let behind = node.parentElement;
                while (behind && ['rgba(0, 0, 0, 0)', 'transparent'].includes(getComputedStyle(behind).backgroundColor)) {
                    behind = behind.parentElement;
                }
                return {
                    style: style.outlineStyle, offset: parseFloat(style.outlineOffset), color: style.outlineColor,
                    behind: behind ? getComputedStyle(behind).backgroundColor : 'rgb(255, 255, 255)',
                };
            });
            expect(ring.style).toBe('solid');
            expect(ring.offset).toBeGreaterThan(0);
            expect(contrast(ring.color, ring.behind)).toBeGreaterThanOrEqual(3);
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

test('reply form: the name follows a re-rendered form and never dangles or overrides another name', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto(mission());
    const field = page.locator('#mission_reply_content');
    await expect(field).toHaveAccessibleName('Write a reply');

    // The game renders the form again from its own markup, without the added name.
    await page.locator('#new_mission_reply').evaluate(form => {
        const copy = form.cloneNode(true) as HTMLElement;
        copy.querySelector('#mission_reply_content')!.removeAttribute('aria-labelledby');
        form.replaceWith(copy);
    });
    await expect(field).toHaveAttribute('aria-labelledby', 'h2_write_feedback');
    await expect(field).toHaveAccessibleName('Write a reply');

    // Without its heading, the field loses the reference instead of pointing at nothing.
    await page.locator('#h2_write_feedback').evaluate(heading => heading.remove());
    await expect(field).not.toHaveAttribute('aria-labelledby');

    // A name another script sets later survives switching the style off.
    await field.evaluate(node => {
        node.insertAdjacentHTML('beforebegin', '<span id="other-name" hidden>Other name</span>');
        node.setAttribute('aria-labelledby', 'other-name');
    });
    await page.evaluate(() => window.GM_setValue(`${location.origin}:einsatzfensterOptik`, false));
    await expect(page.locator('body')).not.toHaveClass(/lssw-mission/);
    await expect(field).toHaveAttribute('aria-labelledby', 'other-name');
    expect(harness.errors).toEqual([]);
});

test('reply form: German texts and long words wrap without widening the page at 390px and large text', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto('https://game.test/missions/1?kind=alliance&lang=de&theme=light');
    await expect(page.locator('body')).toHaveClass(/lssw-mission/);
    const layout = async () => page.evaluate(() => {
        const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
        return {
            heading: box('#h2_write_feedback'), label: box('#new_mission_reply .checkbox label'),
            field: box('#new_mission_reply .input-group'), form: box('#new_mission_reply'),
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
    });
    let result = await layout();
    expect(result.overflow).toBe(0);
    // Beside or below the heading, but always above the field.
    expect(result.label.top >= result.heading.bottom - 1 || result.label.left >= result.heading.right).toBe(true);
    expect(result.field.top).toBeGreaterThanOrEqual(result.label.bottom);

    await page.locator('#new_mission_reply').evaluate(form => {
        form.style.fontSize = '28px';
        form.querySelector<HTMLElement>('#h2_write_feedback')!.style.fontSize = '36px';
        const label = form.querySelector('.checkbox label')!;
        (label.lastChild as Text).data = 'Mitgliedschaftsbenachrichtigungen im Verbandschat posten';
    });
    result = await layout();
    expect(result.overflow).toBe(0);
    expect(result.label.right).toBeLessThanOrEqual(result.form.right + 1);
    expect(harness.errors).toEqual([]);
});

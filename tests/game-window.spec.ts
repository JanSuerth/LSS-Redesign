import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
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

const colours = (page: Page) => page.locator('#iframe-inside-container :is(.btn, .label, .badge)').evaluateAll(nodes => nodes.map(node => ({
    text: node.textContent.trim() || node.getAttribute('aria-label'),
    fg: getComputedStyle(node).color,
    bg: getComputedStyle(node).backgroundColor,
    height: node.getBoundingClientRect().height,
})));

for (const path of ['/buildings/1', '/vehicles/1', '/vehicles/2']) for (const theme of ['light', 'dark']) {
    test(`game window ${path}, ${theme}: buttons and labels are readable and small buttons reach 24px`, async ({ context, page }) => {
        const harness = await prepare(context);
        await page.goto(`https://game.test${path}?lang=en&theme=${theme}`);
        await expect(page.locator('body')).toHaveClass(/lssw-window/);
        await expect(page.locator('body')).toHaveClass(/lssw-game-buttons/);
        for (const { text, fg, bg } of await colours(page)) {
            expect(contrast(fg, bg), `${text}: ${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
        }
        const small = await page.locator('#iframe-inside-container :is(.btn-xs, .btn-group-xs > .btn)').evaluateAll(nodes =>
            nodes.map(node => node.getBoundingClientRect().height));
        for (const height of small) expect(height).toBeGreaterThanOrEqual(24);
        // Status chips and badges that already pass keep the game's colours.
        await expect(page.locator('.building_list_fms_2')).toHaveCSS('background-color', 'rgb(248, 163, 91)');
        if (path !== '/vehicles/2') await expect(page.locator('.badge-feuerwehr')).toHaveCSS('background-color', 'rgb(201, 48, 44)');
        // Restyling acts on nothing: no game action was triggered.
        expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
        expect(harness.errors).toEqual([]);
    });
}

test('game window: buttons keep the shared inner ring, other controls get one outside', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/buildings/1?lang=en&theme=light');
    await expect(page.locator('body')).toHaveClass(/lssw-window/);
    const ring = async (selector: string) => {
        await page.locator(selector).first().focus();
        await page.keyboard.press('Shift+Tab');
        await page.keyboard.press('Tab');
        await expect(page.locator(selector).first()).toBeFocused();
        return page.evaluate(() => {
            const style = getComputedStyle(document.activeElement!);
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

test('game window: a layout version pinned by an older installer is ignored', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true, initialSelection: '1.8.4' });
    await page.goto('https://game.test/buildings/1?lang=en&theme=light');
    await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
    await expect(page.locator('body')).toHaveClass(/lssw-window/);
    expect(harness.requests.some(request => request.path.startsWith('/layouts/1.8.4-'))).toBe(false);
    expect(harness.errors).toEqual([]);
});

test('game window: a failed module there does not hold back the layout elsewhere', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true, badModule: true });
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

for (const path of ['/buildings/1', '/vehicles/2', '/buildings/3']) for (const theme of ['light', 'dark']) for (const width of [390, 1280]) {
    test(`axe: game window ${path}, ${theme}, ${width}px`, async ({ context, page }) => {
        const harness = await prepare(context);
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`https://game.test${path}?lang=en&theme=${theme}`);
        await expect(page.locator('body')).toHaveClass(/lssw-window/);
        const results = await new AxeBuilder({ page }).include('#iframe-inside-container')
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        expect(results.violations.flatMap(violation => violation.nodes.map(node => `${violation.id}: ${node.target.join(' ')}`))).toEqual([]);
        expect(harness.errors).toEqual([]);
    });
}

test('vehicle window: icon buttons are named, and the selected tab and distance are exposed', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/vehicles/2?lang=en&theme=light');
    await expect(page.locator('body')).toHaveClass(/lssw-window/);
    // The arrows get our names; the edit and delete icons get the game's own tooltip text.
    for (const name of ['Previous vehicle', 'Next vehicle', 'Edit', 'Delete']) {
        await expect(page.getByRole('link', { name, exact: true })).toBeVisible();
    }
    await expect(page.getByRole('tab', { name: 'Own missions', selected: true })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Alliance missions', selected: false })).toBeVisible();
    const current = page.locator('#iframe-inside-container [aria-current="true"]');
    await expect(current).toHaveText('10 km');

    // The game replaces the pane on every distance or tab click; the state follows.
    await page.getByRole('link', { name: '50 km' }).click();
    await expect(current).toHaveText('50 km');
    await expect(current).toHaveCount(1);
    await page.getByRole('tab', { name: 'Alliance missions' }).click();
    await expect(page.getByRole('tab', { name: 'Alliance missions', selected: true })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Own missions', selected: false })).toBeVisible();
    await expect(page.locator('#alliance_missions [aria-current="true"]')).toHaveText('50 km');

    // A mouse click leaves no ring; keyboard focus gets the shared one.
    const tab = page.locator('#nav_alliance_missions');
    await expect(tab).toBeFocused();
    await expect(tab).toHaveCSS('outline-style', 'none');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(tab).toBeFocused();
    await expect(tab).toHaveCSS('outline-style', 'solid');
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);

    // The original view removes what the layout added and keeps what the game set.
    await page.evaluate(() => window.GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
    await expect(page.locator('body')).not.toHaveClass(/lssw-window/);
    await expect(page.locator('#iframe-inside-container :is([aria-selected], [aria-current], a[aria-label])')).toHaveCount(0);
    await expect(tab).toHaveAttribute('aria-expanded', 'true');
    expect(harness.errors).toEqual([]);
});

test('vehicle window: separate actions, stacked details, quiet tabs and a larger distance choice', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('https://game.test/vehicles/2?lang=en&theme=light');
    await expect(page.locator('body')).toHaveClass(/lssw-window/);
    const box = (locator: Locator) => locator.evaluate(node => node.getBoundingClientRect().toJSON());
    // Deleting sits apart from the other actions, at the end of its row.
    const remove = await box(page.locator('#vehicle_details ~ .btn-group > .btn-danger'));
    const others = await page.locator('#vehicle_details ~ .btn-group > .btn:not(.btn-danger)').evaluateAll(nodes =>
        nodes.map(node => node.getBoundingClientRect().toJSON()));
    for (const other of others.filter(other => Math.abs(other.top - remove.top) < 2)) {
        expect(remove.left - other.right).toBeGreaterThanOrEqual(8);
    }
    const group = await box(page.locator('#vehicle_details ~ .btn-group'));
    expect(Math.abs(group.right - remove.right)).toBeLessThan(2);
    // Arrows are separate 28px buttons.
    const arrows = await page.locator('.btn-group:has(> .btn > .glyphicon-arrow-left) > .btn').evaluateAll(nodes =>
        nodes.map(node => node.getBoundingClientRect().toJSON()));
    expect(arrows[1].left - arrows[0].right).toBeGreaterThanOrEqual(3.99);
    expect(arrows[0].width).toBeGreaterThanOrEqual(28);
    // Each detail name sits above its value.
    const [name, value] = await page.locator('#vehicle_details .row').first().locator(':scope > *').evaluateAll(nodes =>
        nodes.map(node => node.getBoundingClientRect().toJSON()));
    expect(value.top).toBeGreaterThanOrEqual(name.bottom - 1);
    // Tabs: the selected one is a raised segment.
    await expect(page.locator('.nav-pills > li:not(.active) > a')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    // Distance segments reach 28px and stay joined.
    const distances = await page.locator('#group_max_distance > .btn-distance-filter').evaluateAll(nodes =>
        nodes.map(node => node.getBoundingClientRect().toJSON()));
    expect(distances[0].height).toBeGreaterThanOrEqual(28);
    expect(Math.abs(distances[1].left - distances[0].right)).toBeLessThanOrEqual(1);
    expect(harness.errors).toEqual([]);
});

test('vehicle window: names follow the game language and the game\'s own labels win', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/vehicles/2?lang=de_DE&theme=light');
    await expect(page.getByRole('link', { name: 'Vorheriges Fahrzeug' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Nächstes Fahrzeug' })).toBeVisible();
    // A label the game supplies itself is never replaced or removed.
    await page.locator('a[href="#stats"]').evaluate(link => link.setAttribute('aria-label', 'Vehicle statistics'));
    const next = page.locator('a[href="#next-vehicle"]');
    await next.evaluate(link => link.setAttribute('aria-label', 'Zum nächsten'));
    await page.locator('#nav_own_missions').evaluate(tab => tab.parentElement!.classList.add('marked'));
    await expect(next).toHaveAttribute('aria-label', 'Zum nächsten');
    await page.evaluate(() => window.GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
    await expect(page.locator('body')).not.toHaveClass(/lssw-window/);
    await expect(next).toHaveAttribute('aria-label', 'Zum nächsten');
    await expect(page.locator('a[href="#stats"]')).toHaveAttribute('aria-label', 'Vehicle statistics');
    expect(harness.errors).toEqual([]);
});

test('vehicle window: the status switch wraps inside the detail card', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('https://game.test/vehicles/2?lang=en&theme=light');
    await expect(page.locator('body')).toHaveClass(/lssw-window/);
    const [button, card] = await Promise.all(['#change_fms', '#vehicle_details'].map(selector =>
        page.locator(selector).evaluate(node => node.getBoundingClientRect().toJSON())));
    expect(button.right).toBeLessThanOrEqual(card.right);
    expect(button.height).toBeGreaterThanOrEqual(24);
    expect(harness.errors).toEqual([]);
});

test('vehicle window: a distance chosen by keyboard keeps focus after the game rebuilds the filter', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/vehicles/2?lang=en&theme=light');
    await expect(page.locator('body')).toHaveClass(/lssw-window/);
    const filter = page.getByRole('link', { name: '50 km' });
    await filter.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#own_missions [aria-current="true"]')).toHaveText('50 km');
    await expect(filter).toBeFocused();
    await expect(filter).toHaveCSS('outline-style', 'solid');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: '1 km' })).not.toBeFocused();
    expect(harness.errors).toEqual([]);
});

test('vehicle window: added state follows the game and leaves its values alone', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/vehicles/2?lang=en&theme=light');
    const previous = page.locator('a[href="#previous-vehicle"]');
    const next = page.locator('a[href="#next-vehicle"]');
    await expect(previous).toHaveAttribute('aria-label', 'Previous vehicle');

    // A changed tooltip renames its button.
    await page.locator('a[href="#edit"] > .glyphicon').evaluate((icon: HTMLElement) => { icon.title = 'Rename'; });
    await expect(page.getByRole('link', { name: 'Rename', exact: true })).toBeVisible();
    // A button that is no longer an icon button loses the added name.
    await previous.evaluate(link => link.classList.remove('btn'));
    await expect(previous).not.toHaveAttribute('aria-label');
    // The game writing the very value the layout chose makes it the game's.
    await next.evaluate(link => link.setAttribute('aria-label', 'Next vehicle'));
    // A tab the game detaches no longer carries added state, and gets it back when it returns.
    const tab = await page.locator('#nav_alliance_missions').elementHandle();
    await tab.evaluate(link => { window.__parked = link.parentElement!; link.parentElement!.remove(); });
    await page.evaluate(() => window.GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
    await expect(page.locator('body')).not.toHaveClass(/lssw-window/);
    await expect(next).toHaveAttribute('aria-label', 'Next vehicle');
    expect(await tab.evaluate(link => link.hasAttribute('aria-selected'))).toBe(false);
    await page.evaluate(() => {
        document.querySelector('#nav_container [role="tablist"]')!.append(window.__parked);
        window.GM_setValue(`${location.origin}:ansichtsmodus`, 'layout');
    });
    await expect(page.locator('body')).toHaveClass(/lssw-window/);
    await expect(page.getByRole('tab', { name: 'Alliance missions', selected: false })).toBeVisible();
    expect(harness.errors).toEqual([]);
});

test('vehicle window: forced colours still show the selected tab and distance', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.emulateMedia({ forcedColors: 'active' });
    await page.goto('https://game.test/vehicles/2?lang=en&theme=light');
    await expect(page.locator('body')).toHaveClass(/lssw-window/);
    const decoration = (selector: string) => page.locator(selector).first().evaluate(node => getComputedStyle(node).textDecorationLine);
    expect(await decoration('#own_missions .btn-distance-filter[aria-current="true"]')).toBe('underline');
    expect(await decoration('#own_missions .btn-distance-filter:not([aria-current])')).toBe('none');
    expect(await decoration('#nav_own_missions')).toBe('underline');
    expect(await decoration('#nav_alliance_missions')).toBe('none');
    expect(harness.errors).toEqual([]);
});

test('vehicle window: only Bootstrap controls lose the mouse-click ring', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/vehicles/2?lang=en&theme=light');
    await expect(page.locator('body')).toHaveClass(/lssw-window/);
    // A page-owned focus target with its own ring, focused by script after a mouse click.
    await page.evaluate(() => {
        const style = document.createElement('style');
        style.textContent = '#probe:focus { outline: 3px solid rgb(200, 0, 0); }';
        document.head.append(style);
        const probe = document.createElement('h4');
        probe.id = 'probe';
        probe.tabIndex = -1;
        probe.textContent = 'Status changed';
        document.querySelector('#vehicle_details')!.append(probe);
        document.querySelector('#nav_alliance_missions')!.addEventListener('click', () => probe.focus());
    });
    await page.locator('#nav_alliance_missions').click();
    await expect(page.locator('#probe')).toBeFocused();
    await expect(page.locator('#probe')).toHaveCSS('outline-style', 'solid');
    expect(harness.errors).toEqual([]);
});

test('building window: facts rows and their actions get room', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('https://game.test/buildings/1?lang=en&theme=light');
    await expect(page.locator('body')).toHaveClass(/lssw-window/);
    const rects = await page.locator('.dl-horizontal dd > :is(.btn, .btn-group)').evaluateAll(nodes =>
        nodes.map(node => node.getBoundingClientRect().toJSON()));
    expect(rects).toHaveLength(3);
    // Actions in consecutive rows no longer touch.
    for (let index = 1; index < rects.length; index++) {
        expect(rects[index].top - rects[index - 1].bottom).toBeGreaterThanOrEqual(4);
    }
    // Each action keeps a gap after its value, and its label lines up with it.
    const gaps = await page.locator('.dl-horizontal dd').evaluateAll(rows => rows.map(row => {
        const action = row.querySelector(':scope > :is(.btn, .btn-group)')!;
        const range = document.createRange();
        range.setStartBefore(row.firstChild!);
        range.setEndBefore(action);
        const label = row.previousElementSibling!.getBoundingClientRect();
        const box = action.getBoundingClientRect();
        return { gap: box.left - range.getBoundingClientRect().right, offset: Math.abs((label.top + label.bottom) / 2 - (box.top + box.bottom) / 2) };
    }));
    for (const { gap, offset } of gaps) {
        // The measured range ends after the space before the action, so this is the added margin alone.
        expect(gap).toBeGreaterThanOrEqual(4);
        expect(offset).toBeLessThanOrEqual(2);
    }
    // The original view keeps the game's spacing.
    await page.evaluate(() => window.GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
    await expect(page.locator('.dl-horizontal dd').first()).toHaveCSS('margin-bottom', '0px');
    expect(harness.errors).toEqual([]);
});

test('building window: a quiet header, segmented tabs and compact vehicle rows', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('https://game.test/buildings/1?lang=en&theme=light');
    await expect(page.locator('body')).toHaveClass(/lssw-window/);
    // A breadcrumb with only the building's name repeats the title.
    await expect(page.locator('.breadcrumb')).toBeHidden();
    // Joined button groups become separate buttons.
    for (const group of ['#building-navigation-container', '.dl-horizontal dd > .btn-group']) {
        const boxes = await page.locator(`${group} > .btn`).evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON()));
        expect(boxes.length).toBeGreaterThan(1);
        for (let index = 1; index < boxes.length; index++) {
            // Firefox lays out on subpixels.
            expect(boxes[index].left - boxes[index - 1].right).toBeGreaterThanOrEqual(3.99);
        }
    }
    // The active tab is a raised segment; the others stay transparent.
    const active = page.locator('#tabs > li.active > a');
    const other = page.locator('#tabs > li:not(.active) > a');
    await expect(other).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(active).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    expect(await active.evaluate(node => getComputedStyle(node).boxShadow)).not.toBe('none');
    // Players choose their own vehicle graphics: large, wide and tall ones scale into 120 × 40 and keep their
    // proportions; the standard 77 × 38 picture and smaller ones keep their size.
    const sizes = [[77, 38], [160, 80], [400, 80], [60, 120], [30, 15], [600, 300]];
    await page.locator('#vehicle_table tbody').evaluate((body, list) => {
        const row = body.firstElementChild!;
        for (const [width, height] of list) {
            const copy = row.cloneNode(true) as HTMLTableRowElement;
            const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#c33"/></svg>`;
            copy.cells[0].insertAdjacentHTML('afterbegin',
                `<img class="vehicle_image_reload" alt="" src="data:image/svg+xml,${encodeURIComponent(svg)}">`);
            body.append(copy);
        }
    }, sizes);
    const pictures = await page.locator('#vehicle_table img.vehicle_image_reload').evaluateAll(images =>
        images.map(image => image.getBoundingClientRect().toJSON()));
    pictures.forEach(({ width, height }, index) => {
        const [naturalWidth, naturalHeight] = sizes[index];
        const scale = Math.min(1, 120 / naturalWidth, 40 / naturalHeight);
        expect(width).toBeCloseTo(naturalWidth * scale, 0);
        expect(height).toBeCloseTo(naturalHeight * scale, 0);
    });
    // The original view keeps the game's header.
    await page.evaluate(() => window.GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
    await expect(page.locator('.breadcrumb')).toBeVisible();
    expect(harness.errors).toEqual([]);
});

test('overview: the window close button is readable', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/?theme=light');
    await page.evaluate(() => document.body.insertAdjacentHTML('beforeend',
        '<div id="lightbox_box"><button type="button" class="close" id="lightbox_close" aria-label="Close"><span aria-hidden="true">×</span></button></div>'));
    const close = page.locator('#lightbox_close');
    await expect(close).toHaveCSS('opacity', '1');
    const box = (await close.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(24);
    expect(box.height).toBeGreaterThanOrEqual(24);
    expect(harness.errors).toEqual([]);
});

test('school window: selects reach 24px and every one has the name it shows', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/buildings/3?lang=en&theme=light');
    await expect(page.locator('body')).toHaveClass(/lssw-window/);
    for (const name of ['How many rooms should be used for this training?', 'Select Course', 'Share with the alliance', 'Earnings per day and trainees']) {
        await expect(page.getByRole('combobox', { name, exact: true })).toBeVisible();
    }
    const heights = await page.locator('#iframe-inside-container select').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().height));
    for (const height of heights) expect(height).toBeGreaterThanOrEqual(24);
    // The game's label keeps its target; only the accessible names change.
    await expect(page.locator('label[for="alliance_duration"]')).toHaveCount(1);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);

    // The original view restores the game's markup.
    await page.evaluate(() => window.GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
    await expect(page.locator('body')).not.toHaveClass(/lssw-window/);
    await expect(page.locator('#iframe-inside-container :is([aria-labelledby], [id^="lssw-"])')).toHaveCount(0);
    await expect(page.getByRole('combobox', { name: 'Earnings per day and trainees', exact: true })).toHaveId('alliance_duration');
    expect(harness.errors).toEqual([]);
});

test('school window: labels the game adds itself are kept', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/buildings/3?lang=en&theme=light');
    await expect(page.getByRole('combobox', { name: 'Select Course', exact: true })).toBeVisible();
    // The game labels the price itself and gives the course heading an id of its own.
    await page.evaluate(() => {
        const label = document.querySelector<HTMLLabelElement>('label[for="alliance_duration"]')!;
        label.htmlFor = 'alliance_cost';
        document.querySelector('#alliance_cost')!.setAttribute('aria-label', 'Price per place');
        document.querySelector('#education_select')!.previousElementSibling!.id = 'course-heading';
    });
    await expect(page.getByRole('combobox', { name: 'Price per place', exact: true })).toBeVisible();
    await expect(page.locator('#education_select')).toHaveAttribute('aria-labelledby', 'course-heading');
    await page.evaluate(() => window.GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
    await expect(page.locator('body')).not.toHaveClass(/lssw-window/);
    await expect(page.locator('#course-heading')).toHaveCount(1);
    await expect(page.locator('#alliance_cost')).toHaveAttribute('aria-label', 'Price per place');
    expect(harness.errors).toEqual([]);
});

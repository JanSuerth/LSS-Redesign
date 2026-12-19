import type { Page } from '@playwright/test';
import { fulfillFixture } from './read-fixture.ts';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';

// Free, resizable game windows (#170) on the synthetic overview. The game's window box is imitated with the inline
// styles it sets on every open; the frames load the synthetic mission and vehicle pages.
let script: string;

test.beforeAll(async () => {
    script = await buildV2();
});

test.beforeEach(async ({ context, page }) => {
    await context.route('https://game.test/**', route => {
        const { pathname } = new URL(route.request().url());
        return fulfillFixture(route, pathname, { '/': 'overview.html', '/missions/1': 'mission.html', '/vehicles/1': 'vehicle.html' });
    });
    await context.addInitScript(source => {
        window.unsafeWindow = window;
        new Function(source)();
    }, script);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('https://game.test/?lang=en');
    await expect(page.locator('html')).toHaveAttribute('data-lssr-desktop', 'tiled');
});

/** Opens a window the way the game does: one reused box, its size and place rewritten inline on every open. */
async function openWindow(page: Page, src: string) {
    await page.evaluate(address => {
        const make = (id: string, tag = 'div') => document.getElementById(id)
            ?? document.body.appendChild(Object.assign(document.createElement(tag), { id }));
        const background = make('lightbox_background');
        background.style.cssText = 'position: fixed; inset: 0; z-index: 10000; background: rgba(0, 0, 0, .5); display: block;';
        const box = make('lightbox_box');
        box.style.cssText = 'position: fixed; z-index: 10005; box-sizing: border-box; background: #fff; width: 1000px; '
            + 'height: 600px; display: block; left: 40px; top: 80px; border: 1px solid rgb(66, 66, 66);';
        let frame = box.querySelector('iframe');
        if (!frame) {
            frame = Object.assign(document.createElement('iframe'), { id: 'lightbox_iframe_1', className: 'lightbox_iframe' });
            box.append(frame);
        }
        // Below the panel desktop the game computes a far too small box (seen live in DE).
        box.style.width = '100px';
        box.style.height = '70px';
        frame.style.cssText = 'width: 98px; height: 68px; display: inline; border: 0;';
        frame.setAttribute('src', address);
    }, src);
    await expect(page.frameLocator('#lightbox_box iframe').locator('h1, h2').first()).toBeAttached();
    // Once the page has loaded, the game sizes its container to the box it set, less the footer.
    await page.evaluate(() => {
        const box = document.getElementById('lightbox_box')!;
        box.style.width = '100px';
        box.style.height = '70px';
        const frame = box.querySelector('iframe')!;
        frame.style.width = '98px';
        frame.style.height = '68px';
        Object.assign(frame.contentDocument!.getElementById('iframe-inside-container')!.style, { width: '98px', height: '36px' });
    });
}

const boxOf = (page: Page) => page.locator('#lightbox_box').evaluate(box => {
    const { left, top, width, height } = box.getBoundingClientRect();
    const frame = box.querySelector('iframe')!.getBoundingClientRect();
    return { x: left, y: top, width, height, frameWidth: frame.width, frameHeight: frame.height };
});

async function drag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }) {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 8, from.y + 2, { steps: 2 });
    await page.mouse.move(to.x, to.y, { steps: 8 });
    await page.mouse.up();
}

test('a game window has no backdrop and moves by its title bar', async ({ page }) => {
    await openWindow(page, '/missions/1');
    // No backdrop: the map and panels beside the window take the pointer.
    await expect(page.locator('#lightbox_background')).toBeHidden();
    expect(await page.evaluate(() => document.elementFromPoint(10, 400)?.closest('#lssr-desktop') !== null)).toBe(true);

    // Before the player moves it, a window opens where the game opens it on a normal page: 35px from the sides,
    // right below the header, 50px above the bottom.
    const header = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lssr-header')));
    await expect.poll(() => boxOf(page)).toEqual({ x: 35, y: header, width: 1210, height: 800 - header - 50,
        frameWidth: 1208, frameHeight: 800 - header - 52 });
    // The page inside follows, below the 39px title bar and with the game's own room for its footer.
    const inner = page.frameLocator('#lightbox_box iframe').locator('#iframe-inside-container');
    expect(await inner.evaluate(node => node.getBoundingClientRect().width)).toBeGreaterThan(1100);
    await expect(inner).toHaveCSS('height', `${800 - header - 52 - 32 - 39}px`);

    // Smaller first, so it can move down.
    const corner = (await page.locator('#lightbox_box > [data-edge="se"]').boundingBox())!;
    await drag(page, { x: corner.x + 9, y: corner.y + 9 }, { x: corner.x - 400, y: corner.y - 200 });
    const title = (await page.frameLocator('#lightbox_box iframe').locator('.lssr-bar-title').boundingBox())!;
    const from = { x: title.x + 40, y: title.y + title.height / 2 };
    await drag(page, from, { x: from.x + 100, y: from.y + 50 });
    await expect.poll(async () => { const box = await boxOf(page); return [box.x, box.y]; }).toEqual([135, header + 50]);
    const moved = await boxOf(page);

    // The game rewrites the box on the next open; the window comes back where the player left it.
    await openWindow(page, '/missions/1');
    await expect.poll(async () => { const box = await boxOf(page); return [box.x, box.y, box.width, box.height]; })
        .toEqual([135, header + 50, moved.width, moved.height]);
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('lssr2:game.test:windows.places')!));
    expect(Object.keys(stored.places)).toEqual(['missions']);

    // Each window type keeps its own place: a vehicle window opens where the game puts it.
    await openWindow(page, '/vehicles/1');
    await expect.poll(async () => { const box = await boxOf(page); return [box.x, box.y]; }).toEqual([35, header]);
});

test('a press on a link in the header does not move the window', async ({ page }) => {
    await openWindow(page, '/missions/1');
    const frame = page.frameLocator('#lightbox_box iframe');
    await frame.locator('.mission_header_info').evaluate(header => {
        header.insertAdjacentHTML('beforeend', '<a id="fixture-link" href="#here" style="display:inline-block;padding:8px">Link</a>');
    });
    const before = await boxOf(page);
    const link = (await frame.locator('#fixture-link').boundingBox())!;
    await drag(page, { x: link.x + 10, y: link.y + 10 }, { x: link.x + 200, y: link.y + 100 });
    expect(await boxOf(page)).toEqual(before);
});

test('the corner grip resizes the window within its minimum, and the frame follows', async ({ page }) => {
    await openWindow(page, '/missions/1');
    const grip = page.locator('#lightbox_box > [data-edge="se"]');
    const before = await boxOf(page);
    const corner = (await grip.boundingBox())!;
    const from = { x: corner.x + corner.width / 2, y: corner.y + corner.height / 2 };
    await drag(page, from, { x: from.x - 200, y: from.y - 100 });
    await expect.poll(() => boxOf(page)).toEqual({ x: before.x, y: before.y, width: before.width - 200,
        height: before.height - 100, frameWidth: before.width - 202, frameHeight: before.height - 102 });

    // Never smaller than the mission window's minimum, never past the browser window.
    const smaller = (await grip.boundingBox())!;
    await drag(page, { x: smaller.x + 9, y: smaller.y + 9 }, { x: 10, y: 10 });
    await expect.poll(async () => { const box = await boxOf(page); return [box.width, box.height]; }).toEqual([560, 360]);
    const larger = (await grip.boundingBox())!;
    await drag(page, { x: larger.x + 9, y: larger.y + 9 }, { x: 1279, y: 799 });
    await expect.poll(async () => { const box = await boxOf(page); return [box.x + box.width, box.y + box.height]; })
        .toEqual([1280, 800]);
});

test('a remembered window that would open outside the browser window moves back into view', async ({ page }) => {
    await page.evaluate(() => localStorage.setItem('lssr2:game.test:windows.places', JSON.stringify({
        version: 1, places: { missions: { x: 0.9, y: -0.2, width: 0.6, height: 0.5 } } })));
    await page.reload();
    await openWindow(page, '/missions/1');
    const header = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lssr-header')));
    await expect.poll(async () => {
        const box = await boxOf(page);
        return [Math.round(box.x + box.width), box.y >= header, box.width];
    }).toEqual([1280, true, 768]);
});

test('every edge and corner resizes the window, the opposite side stays put', async ({ page }) => {
    await openWindow(page, '/missions/1');
    const before = await boxOf(page);
    const edge = async (name: string) => centreOf((await page.locator(`#lightbox_box > [data-edge="${name}"]`).boundingBox())!);
    // Left edge: the right side stays.
    const left = await edge('w');
    await drag(page, left, { x: left.x + 200, y: left.y });
    await expect.poll(async () => { const box = await boxOf(page); return [box.x, box.x + box.width, box.y]; })
        .toEqual([before.x + 200, before.x + before.width, before.y]);
    // Top edge: the bottom stays.
    const top = await edge('n');
    await drag(page, top, { x: top.x, y: top.y + 150 });
    await expect.poll(async () => { const box = await boxOf(page); return [box.y, box.y + box.height]; })
        .toEqual([before.y + 150, before.y + before.height]);
    // Top left corner, as far as the minimum allows.
    const corner = await edge('nw');
    await drag(page, corner, { x: 1270, y: 790 });
    await expect.poll(async () => { const box = await boxOf(page); return [box.width, box.height, box.x + box.width]; })
        .toEqual([560, 360, before.x + before.width]);
});

test('the grip at the start of the title bar moves the window, also with the arrow keys', async ({ page }) => {
    await openWindow(page, '/missions/1');
    // Smaller first, so it has room to move.
    const corner = centreOf((await page.locator('#lightbox_box > [data-edge="se"]').boundingBox())!);
    await drag(page, corner, { x: corner.x - 500, y: corner.y - 300 });
    const before = await boxOf(page);
    const frame = page.frameLocator('#lightbox_box iframe');
    const grip = frame.getByRole('button', { name: 'Move window' });
    // Before the title in the bar.
    const [gripBox, title] = [await grip.boundingBox(), await frame.locator('.lssr-bar-title').boundingBox()];
    expect(gripBox!.x + gripBox!.width).toBeLessThanOrEqual(title!.x);
    const from = centreOf(gripBox!);
    await drag(page, from, { x: from.x + 120, y: from.y + 60 });
    await expect.poll(async () => { const box = await boxOf(page); return [box.x - before.x, box.y - before.y]; }).toEqual([120, 60]);
    await grip.focus();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Shift+ArrowDown');
    await expect.poll(async () => { const box = await boxOf(page); return [box.x - before.x, box.y - before.y]; }).toEqual([110, 110]);
    const results = await new AxeBuilder({ page }).include(['#lightbox_box iframe', '.lssr-window-grip']).analyze();
    expect(results.violations).toEqual([]);
});

const centreOf = (box: { x: number; y: number; width: number; height: number }) => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 });

test('every game window has the same title bar: grip, the page title and a close button', async ({ page }) => {
    for (const path of ['/missions/1', '/vehicles/1']) {
        await openWindow(page, path);
        const frame = page.frameLocator('#lightbox_box iframe');
        const bar = frame.locator('.lssr-frame-bar');
        const [barBox, frameBox] = [await bar.boundingBox(), await page.locator('#lightbox_box iframe').boundingBox()];
        expect([Math.round(barBox!.y - frameBox!.y), Math.round(barBox!.height)]).toEqual([0, 39]);
        const grip = frame.getByRole('button', { name: 'Move window' });
        expect((await grip.boundingBox())!.x - frameBox!.x).toBeLessThanOrEqual(6);
        // The bar shows the page's title once; the game's heading stays for assistive technology.
        const heading = path.startsWith('/missions') ? frame.locator('#missionH1') : frame.locator('h1').first();
        const text = (await heading.textContent())!.replace(/\s+/gu, ' ').trim();
        await expect(bar.locator('.lssr-bar-title')).toHaveText(text);
        await expect(frame.getByRole('heading', { name: text })).toBeAttached();
        // Its close is the window's only visible one, at the right end.
        const close = frame.getByRole('button', { name: 'Close window' });
        const closeBox = (await close.boundingBox())!;
        expect(frameBox!.x + frameBox!.width - (closeBox.x + closeBox.width)).toBeLessThanOrEqual(8);
        await expect(page.locator('#lightbox_close')).toBeHidden();
        // The title shows once: the breadcrumb, which repeats the title and links the page has anyway, is gone.
        // (The game's heading is still there for assistive technology, at 1px.)
        expect(await frame.locator('body').evaluate((body, title) => [...body.querySelectorAll('*')].filter(node => {
            const own = [...node.childNodes].filter(child => child.nodeType === 3).map(child => child.textContent).join(' ');
            const box = node.getBoundingClientRect();
            return own.replace(/\s+/gu, ' ').trim() === title && box.width > 1 && box.height > 1 && node.checkVisibility();
        }).length, text)).toBe(1);
    }
    await expect(page.frameLocator('#lightbox_box iframe').locator('.breadcrumb')).toBeHidden();
    const before = await boxOf(page);
    await page.frameLocator('#lightbox_box iframe').getByRole('button', { name: 'Move window' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect.poll(async () => (await boxOf(page)).x - before.x).toBe(10);
});

test('a game window draws the game\'s controls as the shared blocks, in the skin\'s colours', async ({ page }) => {
    await openWindow(page, '/vehicles/1');
    const frame = page.frameLocator('#lightbox_box iframe');
    // SimModus, the default: 2px corners, Noto Sans, 30px and 24px buttons.
    const stats = frame.locator('a[href="#stats"]');
    await expect(stats).toHaveCSS('height', '30px');
    await expect(frame.locator('#change_fms')).toHaveCSS('height', '24px');
    await expect(frame.locator('a[href="#move"]')).toHaveCSS('border-top-left-radius', '2px');
    await expect(frame.locator('a[href="#delete"]')).toHaveCSS('background-color', 'rgb(188, 0, 28)');
    expect(await frame.locator('body').evaluate(body => getComputedStyle(body).fontFamily)).toContain('Noto Sans');
    // Pills are an underlined tab row.
    const active = frame.locator('.nav-pills > li.active > a');
    await expect(active).toHaveCSS('border-bottom-color', 'rgb(28, 93, 197)');
    await expect(active).toHaveCSS('border-top-left-radius', '0px');
    // The skin's colours keep their contrast (the synthetic page's own structure is not under test here).
    const results = await new AxeBuilder({ page }).include(['#lightbox_box iframe']).withRules(['color-contrast']).analyze();
    expect(results.violations).toEqual([]);
    // An inline colour the game or the player set still wins, with the game's own text colour.
    const move = frame.locator('a[href="#move"]');
    const gameText = await move.evaluate(node => {
        node.style.backgroundColor = 'rgb(167, 12, 0)';
        return getComputedStyle(node).color;
    });
    await expect(move).toHaveCSS('background-color', 'rgb(167, 12, 0)');
    expect(gameText).not.toBe('rgb(23, 34, 52)');
    // Outside the panels and windows, the game keeps its look: the overview's own buttons are not restyled.
    const outside = await page.evaluate(() => {
        const button = Object.assign(document.createElement('a'), { className: 'btn btn-default', textContent: 'Header' });
        document.body.append(button);
        return getComputedStyle(button).fontFamily;
    });
    expect(outside).not.toContain('Noto Sans');
});

test('the mission window\'s head takes the skin\'s surface, its progress keeps its meaning', async ({ page }) => {
    await openWindow(page, '/missions/1');
    const frame = page.frameLocator('#lightbox_box iframe');
    // SimModus light: surface-2 behind the head, the error colour for the game's danger bar.
    await expect(frame.locator('.mission_header_info')).toHaveCSS('background-color', 'rgb(227, 232, 241)');
    await expect(frame.locator('#mission_bar_1')).toHaveCSS('background-color', 'rgb(188, 0, 28)');
});

test('a game window stands out from the desktop with a shadow and a stronger edge', async ({ page }) => {
    await openWindow(page, '/vehicles/1');
    const box = page.locator('#lightbox_box');
    expect(await box.evaluate(node => getComputedStyle(node).boxShadow)).toContain('40px');
    // Still a 1px edge, so the frame keeps its size inside the box.
    await expect(box).toHaveCSS('border-top-width', '1px');
    expect(await box.evaluate(node => getComputedStyle(node).borderTopColor)).not.toBe('rgb(66, 66, 66)');
});

test('an alliance page is named "Alliance" in the bar, and its navigation marks the current page', async ({ context, page }) => {
    await context.route('https://game.test/verband/kasse', route => route.fulfill({ contentType: 'text/html', body: `<!doctype html>
<html lang="en"><head><link rel="stylesheet" href="/fixture/native.css"></head><body>
<div id="iframe-inside-container" class="container-fluid">
    <nav class="navbar navbar-default"><a class="navbar-brand" href="/alliances/1">Training alliance</a>
        <ul class="nav navbar-nav"><li><a href="/alliances/1">Start</a></li><li><a href="/verband/news/1">News</a></li>
        <li><a href="/verband/kasse">Funds</a></li></ul></nav>
    <h1>Alliance funds</h1>
</div></body></html>` }));
    await openWindow(page, '/verband/kasse');
    const frame = page.frameLocator('#lightbox_box iframe');
    await expect(frame.locator('.lssr-bar-title')).toHaveText('Alliance');
    await expect(frame.locator('a[href="/verband/kasse"]')).toHaveAttribute('aria-current', 'page');
    await expect(frame.locator('a[href="/verband/news/1"]')).not.toHaveAttribute('aria-current', 'page');
    // The page's own heading stays visible: the bar names only the section.
    await expect(frame.getByRole('heading', { name: 'Alliance funds' })).toBeVisible();
});

test('the alliance start page marks its /alliances link as current', async ({ context, page }) => {
    await context.route('https://game.test/verband', route => route.fulfill({ contentType: 'text/html', body: `<!doctype html>
<html lang="en"><head><link rel="stylesheet" href="/fixture/native.css"></head><body>
<div id="iframe-inside-container" class="container-fluid">
    <nav class="navbar navbar-default"><a class="navbar-brand" href="/alliances/1">Training alliance</a>
        <ul class="nav navbar-nav"><li><a href="/alliances/1">Start</a></li><li><a href="/verband/news/1">News</a></li></ul></nav>
    <h1>Training alliance</h1>
</div></body></html>` }));
    await openWindow(page, '/verband');
    const frame = page.frameLocator('#lightbox_box iframe');
    await expect(frame.locator('.lssr-bar-title')).toHaveText('Alliance');
    await expect(frame.locator('.navbar-nav a[href="/alliances/1"]')).toHaveAttribute('aria-current', 'page');
    await expect(frame.locator('a[href="/verband/news/1"]')).not.toHaveAttribute('aria-current', 'page');
});

for (const [path, heading, title] of [['/daily_bonuses', 'h2', 'Daily login'], ['/profile', 'h1', 'Profile']]) {
    test(`${title} follows the game window even on an unlisted route`, async ({ context, page }) => {
        const icon = path === '/profile'
            ? '<style>.profile-icon { display: inline-block; }</style><div class="profile-icon"></div>' : '';
        await context.route(`https://game.test${path}`, route => route.fulfill({ contentType: 'text/html', body: `<!doctype html>
<html lang="en"><head><link rel="stylesheet" href="/fixture/native.css"></head><body style="padding:0">
<div id="iframe-inside-container" class="container-fluid" style="overflow:auto">
    <${heading}>${icon}${title}</${heading}>
    <button>Details</button>
</div></body></html>` }));
        await openWindow(page, path);
        const frame = page.frameLocator('#lightbox_box iframe');
        await expect(frame.locator('.lssr-bar-title')).toHaveText(title);
        const content = frame.locator('#iframe-inside-container');
        for (const width of [1280, 900]) {
            await page.setViewportSize({ width, height: 800 });
            await expect.poll(() => content.evaluate(node =>
                node.clientWidth === innerWidth && node.clientHeight === innerHeight - 32 - 39)).toBe(true);
            await expect(frame.getByRole('button', { name: 'Details' })).toBeInViewport();
        }
    });
}

test('settings remain clickable above a game window', async ({ page }) => {
    await openWindow(page, '/missions/1');
    await page.getByRole('button', { name: 'LSSR' }).click();
    const backup = page.getByRole('dialog', { name: 'LSS-Redesign' }).getByRole('tab', { name: 'Backup' });
    await backup.click({ timeout: 3000 });
    await expect(backup).toHaveAttribute('aria-selected', 'true');
});

test('closing a frame mid-move cannot strand the next window at the native placeholder size', async ({ page }) => {
    await openWindow(page, '/missions/1');
    const box = page.locator('#lightbox_box');
    const title = (await page.frameLocator('#lightbox_box iframe').locator('.lssr-bar-title').boundingBox())!;
    await page.mouse.move(title.x + 30, title.y + title.height / 2);
    await page.mouse.down();
    await page.mouse.move(title.x + 60, title.y + 24, { steps: 4 });
    await expect(box.locator('iframe')).toHaveAttribute('data-lssr-move', /^(start|move) /u);
    await box.evaluate(node => { (node as HTMLElement).style.display = 'none'; });
    await page.mouse.up();
    await openWindow(page, '/vehicles/1');
    await expect.poll(async () => (await boxOf(page)).width).toBe(1210);
});

test('a recreated game window gets one set of resize edges and a fitted frame', async ({ page }) => {
    await openWindow(page, '/missions/1');
    await page.locator('#lightbox_box').evaluate(node => node.remove());
    await openWindow(page, '/vehicles/1');
    await expect(page.locator('#lightbox_box > .lssr-window-edge')).toHaveCount(8);
    await expect.poll(async () => (await boxOf(page)).frameWidth).toBe(1208);
});

test('a window smaller than its preferred minimum stays inside the visible area when resized', async ({ page }) => {
    await page.setViewportSize({ width: 620, height: 420 });
    await openWindow(page, '/missions/1');
    const edge = (await page.locator('#lightbox_box > [data-edge="s"]').boundingBox())!;
    const from = { x: edge.x + edge.width / 2, y: edge.y + edge.height / 2 };
    await drag(page, from, { x: from.x, y: from.y - 40 });
    const box = await boxOf(page);
    expect(box.y + box.height).toBeLessThanOrEqual(420);
});

test('a detached game window is tracked again when the same element returns', async ({ page }) => {
    await openWindow(page, '/missions/1');
    await page.locator('#lightbox_box').evaluate(async node => {
        node.remove();
        await new Promise(resolve => requestAnimationFrame(resolve));
        document.body.append(node);
        await new Promise(resolve => requestAnimationFrame(resolve));
        (node as HTMLElement).style.width = '100px';
    });
    await expect.poll(async () => (await boxOf(page)).width, { timeout: 2000 }).toBe(1210);
    await expect(page.locator('#lightbox_box > .lssr-window-edge')).toHaveCount(8);
});

test('the game can replace or resize just the frame while the box keeps its place', async ({ page }) => {
    await openWindow(page, '/missions/1');
    const before = await boxOf(page);
    const frame = page.locator('#lightbox_box > iframe');
    await frame.evaluate(node => { Object.assign(node.style, { width: '98px', height: '68px' }); });
    await expect.poll(() => boxOf(page), { timeout: 1500 }).toEqual(before);
    await frame.evaluate(node => {
        const replacement = node.cloneNode(false) as HTMLIFrameElement;
        Object.assign(replacement.style, { width: '98px', height: '68px' });
        node.replaceWith(replacement);
    });
    await expect(frame).toHaveAttribute('data-lssr-bar', '');
    await expect.poll(() => boxOf(page), { timeout: 1500 }).toEqual(before);
});

test('removing a window during a resize releases pointer input for later frames', async ({ page }) => {
    await openWindow(page, '/missions/1');
    const edge = (await page.locator('#lightbox_box > [data-edge="e"]').boundingBox())!;
    await page.mouse.move(edge.x + edge.width / 2, edge.y + edge.height / 2);
    await page.mouse.down();
    await page.mouse.move(edge.x - 50, edge.y + edge.height / 2, { steps: 4 });
    await page.locator('#lightbox_box').evaluate(node => node.remove());
    await page.mouse.up();
    await openWindow(page, '/vehicles/1');
    await expect(page.locator('#lightbox_box iframe')).toHaveCSS('pointer-events', 'auto', { timeout: 1500 });
});

test('losing pointer capture while moving a frame releases the title bar', async ({ page }) => {
    await openWindow(page, '/missions/1');
    const frame = page.frameLocator('#lightbox_box iframe');
    const bar = frame.locator('.lssr-frame-bar');
    const title = (await frame.locator('.lssr-bar-title').boundingBox())!;
    await bar.evaluate(node => node.addEventListener('gotpointercapture', event => {
        node.setAttribute('data-test-captured', '');
        node.releasePointerCapture((event as PointerEvent).pointerId);
    }, { once: true }));
    await page.mouse.move(title.x + 30, title.y + title.height / 2);
    await page.mouse.down();
    await page.mouse.move(title.x + 60, title.y + 24, { steps: 6 });
    await expect(bar).toHaveAttribute('data-test-captured', '');
    await expect(frame.locator('html')).not.toHaveAttribute('data-lssr-moving', '', { timeout: 1000 });
    await page.mouse.move(1, 1);
    await page.mouse.up();
    await expect(frame.locator('html')).not.toHaveAttribute('data-lssr-moving', '', { timeout: 1500 });
    await page.setViewportSize({ width: 900, height: 600 });
    await expect.poll(async () => (await boxOf(page)).width).toBeLessThanOrEqual(900);
});

test('alliance forum replies fill the available space after the game sizes the editor too early', async ({ context, page }) => {
    await context.route('https://game.test/alliance_threads/1', route => route.fulfill({ contentType: 'text/html', body: `<!doctype html>
<html lang="de"><head><link rel="stylesheet" href="/fixture/native.css"><style>
    #iframe-inside-container { overflow: auto; }
    .input-group { display: table; width: 100%; }
    .input-group-addon { display: table-cell; width: 1%; vertical-align: middle; }
    .sceditor-container { display: flex; flex-direction: column; border: 1px solid #d9d9d9; background: white; color: #333; }
    .sceditor-toolbar { flex: none; line-height: 32px; }
    .sceditor-container iframe { flex: 1 1 0%; min-height: 1px; }
</style></head><body><div id="iframe-inside-container"><h1>Forum</h1>
    <div style="height: 900px"></div>
    <form><div class="input-group alliance_post_content"><label class="input-group-addon">Antwort</label>
        <div class="sceditor-container wysiwygMode" style="width: 39px; height: 194px">
            <div class="sceditor-toolbar">Fett Kursiv Liste Link Bild Zitat Code</div>
            <iframe title="Antwort" srcdoc="<body contenteditable></body>"></iframe>
            <textarea hidden></textarea>
        </div><textarea hidden name="reply"></textarea>
    </div></form>
</div></body></html>` }));
    await openWindow(page, '/alliance_threads/1');
    const frame = page.frameLocator('#lightbox_box > iframe');
    const editor = frame.locator('.sceditor-container');
    for (const width of [1280, 800]) {
        await page.setViewportSize({ width, height: 800 });
        await frame.locator('body').evaluate((body, dark) => body.classList.toggle('dark', dark), width === 800);
        await editor.scrollIntoViewIfNeeded();
        const field = editor.locator('iframe');
        expect(await field.evaluate(node => node.clientHeight)).toBeGreaterThan(100);
        expect(await editor.evaluate(node => node.clientWidth / node.parentElement!.clientWidth)).toBeGreaterThan(0.8);
        const reply = field.contentFrame().locator('body');
        await reply.click();
        await page.keyboard.type('Test');
        await expect(reply).toHaveText(width === 1280 ? 'Test' : 'TestTest');
    }
});

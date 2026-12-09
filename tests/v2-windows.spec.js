import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mjs';

// Free, resizable game windows (#170) on the synthetic overview. The game's window box is imitated with the inline
// styles it sets on every open; the frames load the synthetic mission and vehicle pages.
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
let script;

test.beforeAll(async () => {
    script = await buildV2();
});

test.beforeEach(async ({ context, page }) => {
    await context.route('https://game.test/**', route => {
        const { pathname } = new URL(route.request().url());
        const files = { '/': ['tests/fixtures/overview.html', 'text/html'], '/missions/1': ['tests/fixtures/mission.html', 'text/html'],
            '/vehicles/1': ['tests/fixtures/vehicle.html', 'text/html'],
            '/fixture/native.js': ['tests/fixtures/native.js', 'application/javascript'],
            '/fixture/native.css': ['tests/fixtures/native.css', 'text/css'] };
        const file = files[pathname];
        return file ? route.fulfill({ body: read(file[0]), contentType: file[1] }) : route.fulfill({ status: 404 });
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
async function openWindow(page, src) {
    await page.evaluate(address => {
        const make = (id, tag = 'div') => document.getElementById(id)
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
    await expect(page.frameLocator('#lightbox_box iframe').locator('h1').first()).toBeAttached();
    // Once the page has loaded, the game sizes its container to the box it set, less the footer.
    await page.evaluate(() => {
        const box = document.getElementById('lightbox_box');
        box.style.width = '100px';
        box.style.height = '70px';
        const frame = box.querySelector('iframe');
        frame.style.width = '98px';
        frame.style.height = '68px';
        Object.assign(frame.contentDocument.getElementById('iframe-inside-container').style, { width: '98px', height: '36px' });
    });
}

const boxOf = page => page.locator('#lightbox_box').evaluate(box => {
    const { left, top, width, height } = box.getBoundingClientRect();
    const frame = box.querySelector('iframe').getBoundingClientRect();
    return { x: left, y: top, width, height, frameWidth: frame.width, frameHeight: frame.height };
});

async function drag(page, from, to) {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 8, from.y + 2, { steps: 2 });
    await page.mouse.move(to.x, to.y, { steps: 8 });
    await page.mouse.up();
}

test('a game window has no backdrop and moves by its own header', async ({ page }) => {
    await openWindow(page, '/missions/1');
    // No backdrop: the map and panels beside the window take the pointer.
    await expect(page.locator('#lightbox_background')).toBeHidden();
    expect(await page.evaluate(() => document.elementFromPoint(10, 400)?.closest('#lssr-desktop') !== null)).toBe(true);

    // Before the player moves it, a window opens where the game opens it on a normal page: 35px from the sides,
    // right below the header, 50px above the bottom.
    const header = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--lssr-header')));
    await expect.poll(() => boxOf(page)).toEqual({ x: 35, y: header, width: 1210, height: 800 - header - 50,
        frameWidth: 1208, frameHeight: 800 - header - 52 });
    // The page inside follows, with the game's own room for its footer.
    const inner = page.frameLocator('#lightbox_box iframe').locator('#iframe-inside-container');
    expect(await inner.evaluate(node => node.getBoundingClientRect().width)).toBeGreaterThan(1100);
    await expect(inner).toHaveCSS('height', `${800 - header - 52 - 32}px`);

    // Smaller first, so it can move down.
    const corner = await page.locator('#lightbox_box > .lssr-window-resize').boundingBox();
    await drag(page, { x: corner.x + 9, y: corner.y + 9 }, { x: corner.x - 400, y: corner.y - 200 });
    const title = await page.frameLocator('#lightbox_box iframe').locator('#missionH1').boundingBox();
    const from = { x: title.x + 40, y: title.y + title.height / 2 };
    await drag(page, from, { x: from.x + 100, y: from.y + 50 });
    await expect.poll(async () => { const box = await boxOf(page); return [box.x, box.y]; }).toEqual([135, header + 50]);
    const moved = await boxOf(page);

    // The game rewrites the box on the next open; the window comes back where the player left it.
    await openWindow(page, '/missions/1');
    await expect.poll(async () => { const box = await boxOf(page); return [box.x, box.y, box.width, box.height]; })
        .toEqual([135, header + 50, moved.width, moved.height]);
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('lssr2:game.test:windows.places')));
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
    const link = await frame.locator('#fixture-link').boundingBox();
    await drag(page, { x: link.x + 10, y: link.y + 10 }, { x: link.x + 200, y: link.y + 100 });
    expect(await boxOf(page)).toEqual(before);
});

test('the corner grip resizes the window within its minimum, and the frame follows', async ({ page }) => {
    await openWindow(page, '/missions/1');
    const grip = page.locator('#lightbox_box > .lssr-window-resize');
    const before = await boxOf(page);
    const corner = await grip.boundingBox();
    const from = { x: corner.x + corner.width / 2, y: corner.y + corner.height / 2 };
    await drag(page, from, { x: from.x - 200, y: from.y - 100 });
    await expect.poll(() => boxOf(page)).toEqual({ x: before.x, y: before.y, width: before.width - 200,
        height: before.height - 100, frameWidth: before.width - 202, frameHeight: before.height - 102 });

    // Never smaller than the mission window's minimum, never past the browser window.
    const smaller = await grip.boundingBox();
    await drag(page, { x: smaller.x + 9, y: smaller.y + 9 }, { x: 10, y: 10 });
    await expect.poll(async () => { const box = await boxOf(page); return [box.width, box.height]; }).toEqual([560, 360]);
    const larger = await grip.boundingBox();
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

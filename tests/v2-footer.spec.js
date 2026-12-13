import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mjs';

// The site footer's links in the header's help menu (#159), on the synthetic overview with a synthetic help menu and
// footer in the game's shape. No game service is contacted.
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
let script;

test.beforeAll(async () => {
    script = await buildV2();
});

// As in the game: the menu bar is a positioned layer (z-index 1000) and the open menu hangs below it.
const header = `<style>
    #help_menu .dropdown-menu { padding: 6px 12px; list-style: none; background: white; }
    body.dark #help_menu .dropdown-menu { background: #18202b; }
    #help_menu .dropdown-menu a { color: inherit; }
    #help_menu .divider { border-top: 1px solid currentColor; margin: 4px 0; }
</style><div id="col_navbar_holder"><nav id="main_navbar" class="navbar" style="position: relative; z-index: 1000">
    <div id="navbar-main-collapse"><ul class="nav navbar-nav navbar-right" style="display: flex; justify-content: flex-end">
    <li class="dropdown" id="help_menu" style="position: relative"><a href="" role="button" class="dropdown-toggle" data-toggle="dropdown">Help</a>
        <ul class="dropdown-menu" role="menu" style="position: absolute; top: 100%; right: 0; display: none; min-width: 160px">
            <li><a target="_blank" href="https://board.example.test">Forum</a></li>
            <li role="separator" class="divider"></li>
            <li><a href="/impressum">Imprint</a></li>
        </ul></li></ul></div></nav></div>`;
const icon = color => `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='14'%3E%3Crect width='20' height='14' fill='%23${color}'/%3E%3C/svg%3E`;
const footer = `<hr id="footer_hr"><footer class="footer">
    <div class="social-media-links">
        <a target="_blank" title="Forum" href="https://board.example.test"><img src="${icon('626b8a')}" alt="Forum"></a>
        <a target="_blank" title="Blog (News)" href="https://blog.example.test"><img src="${icon('4181b5')}" alt="Blog"></a>
    </div>
    <p><a href="/impressum">Imprint</a> · <a href="/partner">Partners</a></p>
    <span><a href="https://www.other-edition.test" onclick="return switchWorld(this.href);"><img src="${icon('b95332')}" alt="Other edition"></a>
        <a href="https://www.third-edition.test" onclick="return switchWorld(this.href);"><img src="${icon('008877')}" alt="Third edition"></a></span>
</footer>`;

test.beforeEach(async ({ context }) => {
    await context.route('https://game.test/**', route => {
        const { pathname } = new URL(route.request().url());
        if (pathname === '/') {
            const page = read('tests/fixtures/overview.html')
                .replace(/<nav id="col_navbar_holder">[^<]*<\/nav>/u, header)
                .replace(/<hr id="footer_hr">[\s\S]*?<\/footer>/u, footer);
            return route.fulfill({ body: page, contentType: 'text/html' });
        }
        const files = { '/fixture/native.js': ['tests/fixtures/native.js', 'application/javascript'],
            '/fixture/native.css': ['tests/fixtures/native.css', 'text/css'] };
        const file = files[pathname];
        return file ? route.fulfill({ body: read(file[0]), contentType: file[1] }) : route.fulfill({ status: 404 });
    });
    await context.addInitScript(source => {
        window.unsafeWindow = window;
        window.switchWorld = href => {
            window.__switchedTo = href;
            return false;
        };
        // The footer's links as the parser inserts them, so the test can tell the game's own nodes from copies.
        window.__footerLinks = [];
        new MutationObserver(records => {
            for (const node of records.flatMap(record => [...record.addedNodes])) {
                if (node instanceof Element) window.__footerLinks.push(...node.matches('footer a') ? [node] : node.querySelectorAll('footer a'));
            }
        }).observe(document, { childList: true, subtree: true });
        new Function(source)();
    }, script);
});

test('the footer links the help menu lacks move into it, and the covered footer is hidden', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    await expect(page.locator('html')).toHaveAttribute('data-lssr-desktop', 'tiled');
    const menu = page.locator('#help_menu > .dropdown-menu');
    // The blog moves; the forum and the imprint are in the menu already and are not repeated.
    await expect(menu.locator('a[href="https://blog.example.test"]')).toHaveCount(1);
    await expect(menu.locator('a[href="https://board.example.test"]')).toHaveCount(1);
    await expect(menu.locator('a[href="/impressum"]')).toHaveCount(1);
    await expect(menu.locator('a[href="/partner"]')).toHaveCount(1);
    // The social link shows its own title; the edition its flag, named by its alternative text.
    const blog = menu.locator('a[href="https://blog.example.test"]');
    expect(await blog.evaluate(node => getComputedStyle(node, '::after').content)).toBe('"Blog (News)"');
    // Opened as the game's dropdown script does.
    await menu.evaluate(node => { node.style.display = 'block'; });
    const edition = menu.getByRole('link', { name: 'Other edition' });
    await expect(edition).toHaveCount(1);
    await expect.poll(() => menu.locator('img').evaluateAll(images => images.map(image => image.naturalWidth))).toEqual([20, 20, 20]);
    // The game's own links, moved with their handlers: the same nodes, not copies, and the edition link still calls
    // the game's edition switch.
    expect(await menu.evaluate(node => [...node.querySelectorAll('.lssr-help-social a, .lssr-help-editions a, a[href="/partner"]')]
        .map(link => window.__footerLinks.includes(link)))).toEqual([true, true, true, true]);
    // The flags in one row are reached one after the other with the keyboard.
    await edition.focus();
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.getAttribute('href'))).toBe('https://www.third-edition.test');
    await edition.click();
    expect(await page.evaluate(() => window.__switchedTo)).toBe('https://www.other-edition.test/');
    await expect(page.locator('footer.footer')).toBeHidden();
    // An open header menu reaches below the header, over the desktop: nothing clips it to the header's height.
    const bottom = await menu.evaluate(node => node.getBoundingClientRect().bottom);
    const header = await page.locator('#col_navbar_holder').evaluate(node => node.getBoundingClientRect().bottom);
    expect(bottom).toBeGreaterThan(header + 40);
    const last = await menu.locator('li > a').last().boundingBox();
    expect(await page.evaluate(({ x, y }) => Boolean(document.elementFromPoint(x, y)?.closest('#help_menu')),
        { x: last.x + 5, y: last.y + last.height / 2 })).toBe(true);
    await expect(page.locator('#footer_hr')).toBeHidden();
});

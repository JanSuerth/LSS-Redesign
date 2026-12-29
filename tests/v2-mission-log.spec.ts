import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

const origin = 'https://game.test';
let script: string;
test.beforeAll(async () => { script = await buildV2(); });
test.beforeEach(async ({ context }) => {
    await context.route('**/*', route => {
        const { pathname } = new URL(route.request().url());
        if (pathname === '/host') return route.fulfill({
            contentType: 'text/html',
            body: '<iframe width="440" height="800" title="Mission" src="/missions/1?kind=alliance&lang=de&theme=dark"></iframe>',
        });
        return fulfillFixture(route, pathname, { '/missions/1': 'mission.html' });
    });
    await context.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, script);
});

for (const framed of [false, true]) {
    test(`SimModus keeps the native log, chat choice and reply in a ${framed ? 'narrow frame' : 'standalone mission'}`, async ({ page }) => {
        await page.goto(origin + (framed ? '/host' : '/missions/1?kind=alliance&lang=de'));
        const mission = framed ? page.frameLocator('iframe') : page;
        const form = mission.locator('#new_mission_reply');
        const field = form.getByRole('textbox', { name: 'Antwort schreiben' });
        const chat = form.getByRole('checkbox', { name: 'Im Verbandschat posten' });
        const send = form.getByRole('button', { name: 'Senden' });
        await expect(form).toHaveCSS('display', 'flex');
        await chat.uncheck();
        await chat.press('Tab');
        await expect(field).toBeFocused();
        await field.fill('Test');
        const original = await field.elementHandle();
        const log = mission.locator('#mission_replies');
        await log.evaluate(list => {
            const item = document.createElement('li');
            item.textContent = 'Test'.repeat(100);
            list.append(item);
        });
        for (const element of [form, log]) {
            expect(await element.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);
        }
        await field.press('Tab');
        await expect(send).toBeFocused();
        await send.press('Enter');
        expect(await form.evaluate(() => window.__nativeActions)).toBe(1);
        await mission.locator('body').evaluate(body => { body.dataset.lssrSkin = 'game'; });
        await expect(form).not.toHaveCSS('display', 'flex');
        expect(await original.evaluate(node => node === document.getElementById('mission_reply_content'))).toBe(true);
        await expect(field).toHaveValue('Test');
        await expect(chat).not.toBeChecked();
    });
}

test('the reply field follows replacement forms and respects the game’s own name', async ({ page }) => {
    await page.goto(origin + '/missions/1?kind=alliance&lang=en');
    const form = page.locator('#new_mission_reply');
    const field = form.locator('#mission_reply_content');
    await expect(field).toHaveAccessibleName('Write a reply');
    const scan = await new AxeBuilder({ page }).include('#new_mission_reply').include('#mission_replies')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(scan.violations).toEqual([]);
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(form.locator('.input-group-addon > .btn')).toHaveCSS('outline-style', 'solid');
    await form.evaluate(node => {
        const copy = node.cloneNode(true) as HTMLElement;
        copy.querySelector('#mission_reply_content')!.removeAttribute('aria-labelledby');
        node.replaceWith(copy);
    });
    await expect(field).toHaveAccessibleName('Write a reply');
    await field.evaluate(node => node.setAttribute('aria-label', 'Native label'));
    await expect(field).toHaveAccessibleName('Native label');
});

test('SimModus shows a quiet empty log line until the first native reply', async ({ page }) => {
    await page.goto(origin + '/missions/1?kind=alliance&lang=de');
    const log = page.locator('#mission_replies');
    await expect(log).toBeAttached();
    const none = page.locator('.mw-log-empty');
    await expect(none).toBeHidden();
    await log.evaluate(list => list.replaceChildren());
    await expect(none).toBeVisible();
    await expect(none).toHaveText('Noch keine Rückmeldungen.');
    await log.evaluate(list => list.append(Object.assign(document.createElement('li'), { textContent: 'Test' })));
    await expect(none).toBeHidden();
});

test('SimModus marks own replies and inserts a mention without losing a draft or sending', async ({ page }) => {
    await page.goto(origin + '/missions/1?kind=alliance&lang=de&shared&vehicleTable');
    await page.evaluate(() => {
        document.body.append(Object.assign(document.createElement('a'), { id: 'navbar_profile_link', href: '/profile/2' }));
    });
    const field = page.locator('#mission_reply_content');
    const original = await field.elementHandle();
    await page.selectOption('#mw-layout', 'sim');
    await page.locator('.mw-sim-frame > .mw-tabs > .mw-tabbar button').nth(4).click();
    const log = page.locator('#mission_replies');
    await field.fill('Test 123');
    const reply = log.getByRole('button', { name: 'Coordinator antworten' });
    await reply.click();
    await expect(field).toBeFocused();
    await expect(field).toHaveValue('@Coordinator Test 123');
    await reply.press('Enter');
    await expect(field).toHaveValue('@Coordinator Test 123');
    await log.evaluate(list => {
        const row = document.createElement('li');
        row.innerHTML = '<a href="/profile/2">Team:</a> Message';
        list.append(row);
    });
    await expect(log.locator('[data-mw-own]')).toHaveCount(1);
    await expect(log.getByRole('button', { name: 'Team antworten' })).toBeVisible();
    await log.locator('a').last().evaluate(el => el.setAttribute('href', '/profile/3'));
    await expect(log.locator('[data-mw-own]')).toHaveCount(0);
    await page.selectOption('#mw-layout', 'native');
    await expect(log.locator('.mw-mention')).toHaveCount(0);
    await expect(field).toHaveValue('@Coordinator Test 123');
    expect(await field.evaluate((el, node) => el === node, original)).toBe(true);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

for (const [width, theme] of [[1280, 'light'], [760, 'dark']] as const) {
    test(`SimModus aligns live reply headers and reflects the native chat choice at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 720 });
        await page.goto(origin + '/missions/1?kind=alliance&lang=de&shared&vehicleTable&theme=' + theme);
        const log = page.locator('#mission_replies');
        const nodes = await log.evaluateHandle(list => {
            const row = document.createElement('li');
            row.innerHTML = '[20:33] <a href="/profile/2">Team</a>: Unterstützung ist unterwegs.';
            list.append(row);
            return { row, nodes: [...row.childNodes], html: row.innerHTML };
        });
        await page.selectOption('#mw-layout', 'sim');
        await page.locator('.mw-sim-frame > .mw-tabs > .mw-tabbar button').nth(4).click();
        await expect(log.locator('.mw-log-time')).toHaveCount(2);
        await expect(log.locator('.mw-log-break')).toHaveCount(2);
        expect(await log.evaluate(el => [...el.children].every(row => {
            const author = row.querySelector('a')!.getBoundingClientRect();
            const stamp = row.querySelector('.mw-log-time')!.getBoundingClientRect();
            return Math.abs(author.y + author.height / 2 - stamp.y - stamp.height / 2) < 3 && author.right < stamp.left;
        }))).toBe(true);
        const chat = page.locator('#mission_reply_alliance_chat');
        const send = page.locator('#new_mission_reply .input-group-addon');
        const color = () => send.evaluate(el => getComputedStyle(el).backgroundColor);
        const sharedColor = await color();
        await chat.uncheck();
        expect(await color()).not.toBe(sharedColor);
        await expect(send.getByRole('button')).toHaveText('Senden');
        await chat.check();
        expect(await color()).toBe(sharedColor);
        const scan = await new AxeBuilder({ page }).include('#new_mission_reply').include('#mission_replies')
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
        expect(scan.violations).toEqual([]);
        await page.selectOption('#mw-layout', 'native');
        expect(await nodes.evaluate(({ row, nodes, html }) =>
            row.isConnected && row.innerHTML === html && nodes.every((node, i) => row.childNodes[i] === node))).toBe(true);
        await expect(log.locator('.mw-log-time,.mw-log-break')).toHaveCount(0);
        expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    });
}

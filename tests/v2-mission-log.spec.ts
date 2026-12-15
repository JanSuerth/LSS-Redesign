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

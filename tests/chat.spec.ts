import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { prepare } from './harness.ts';

const openChat = async (page: Page, query = 'lang=en&theme=light') => {
    await page.goto(`https://game.test/?${query}&chat`);
    await expect(page.locator('.lssw-workspace')).toBeVisible();
    await page.getByRole('tab', { name: 'Chat', exact: true }).click();
    await expect(page.locator('#mission_chat_messages')).toBeVisible();
};

test('chat: mention and whisper icons are named buttons that answer the keyboard', async ({ context, page }) => {
    const harness = await prepare(context);
    await openChat(page);
    const field = page.locator('#alliance_chat_message');
    const mention = page.getByRole('button', { name: 'Mention Dispatcher One' });
    const whisper = page.getByRole('button', { name: 'Whisper to Dispatcher Two' });
    await expect(mention).toHaveAttribute('tabindex', '0');
    await expect(whisper).toHaveAttribute('tabindex', '0');
    // Enter and Space run the game's own click: the name lands in the field, which takes focus.
    await mention.focus();
    await page.keyboard.press('Enter');
    await expect(field).toHaveValue('@Dispatcher One ');
    await expect(field).toBeFocused();
    await whisper.focus();
    await page.keyboard.press('Space');
    await expect(field).toHaveValue('/w Dispatcher Two ');
    await expect(field).toBeFocused();
    // The whisper button's picture adds nothing to its name, and the sound menu is named by its picture.
    await expect(page.locator('a.alliance_chat_private_username > img').first()).toHaveAttribute('alt', '');
    await expect(page.getByRole('button', { name: 'Chat sounds' })).toBeVisible();
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    expect(harness.errors).toEqual([]);
});

test('chat: a held Enter adds the name once and never sends the draft', async ({ context, page }) => {
    const harness = await prepare(context);
    await openChat(page);
    await page.evaluate(() => {
        window.__chatSubmits = 0;
        document.getElementById('new_alliance_chat')!.addEventListener('submit', event => {
            event.preventDefault();
            window.__chatSubmits++;
        });
    });
    const field = page.locator('#alliance_chat_message');
    await page.getByRole('button', { name: 'Mention Dispatcher One' }).focus();
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    await expect(field).toHaveValue('@Dispatcher One ');
    await expect(field).toBeFocused();
    expect(await page.evaluate(() => window.__chatSubmits)).toBe(0);
    // A key pressed elsewhere and released on a chat button does nothing.
    await page.getByRole('button', { name: 'Whisper to Dispatcher One' }).focus();
    await page.keyboard.up('Enter');
    await expect(field).toHaveValue('@Dispatcher One ');
    expect(harness.errors).toEqual([]);
});

test('chat: names are taken literally and follow the game\'s markup', async ({ context, page }) => {
    const harness = await prepare(context);
    await openChat(page);
    const row = page.locator('#chat_message_1');
    await row.locator('[username]').evaluateAll(nodes => nodes.forEach(node => node.setAttribute('username', 'Dispatch$&')));
    await expect(row.locator('img.alliance_chat_copy_username')).toHaveAttribute('aria-label', 'Mention Dispatch$&');
    // The game turns the whisper icon into a link: its picture is no longer hidden, and the button names go.
    const whisper = row.locator('a.alliance_chat_private_username');
    await whisper.evaluate(node => node.setAttribute('href', '#whisper'));
    await expect(whisper).not.toHaveAttribute('aria-label');
    await expect(whisper).not.toHaveAttribute('role');
    await expect(whisper.locator('img')).not.toHaveAttribute('alt');
    // An icon that loses the game's class is no longer a button.
    const mention = row.locator('img[username]');
    await mention.evaluate(node => node.classList.remove('alliance_chat_copy_username'));
    await expect(mention).not.toHaveAttribute('role');
    await expect(mention).not.toHaveAttribute('tabindex');
    expect(harness.errors).toEqual([]);
});

test('chat: icons reach 24px with the shared focus ring, and the heading buttons too', async ({ context, page }) => {
    const harness = await prepare(context);
    await openChat(page);
    const sizes = await page.locator('#mission_chat_messages [role="button"]').evaluateAll(nodes => nodes.map(node => {
        const { width, height } = node.getBoundingClientRect();
        return [Math.round(width), Math.round(height)];
    }));
    expect(sizes).toEqual([[24, 24], [24, 24], [24, 24], [24, 24]]);
    // Side by side, the two buttons of a name do not overlap, nor do those of neighbouring messages.
    const [first, second] = await page.locator('#chat_message_1 [role="button"]').evaluateAll(nodes =>
        nodes.map(node => node.getBoundingClientRect().toJSON()));
    expect(second.left).toBeGreaterThanOrEqual(first.right);
    const [upper] = await page.locator('#chat_message_2 [role="button"]').evaluateAll(nodes =>
        nodes.map(node => node.getBoundingClientRect().toJSON()));
    expect(first.top).toBeGreaterThanOrEqual(upper.bottom);
    // Lines keep the game's 20 px rhythm; a wrapped message does not grow its first line.
    await page.locator('#chat_outer').evaluate(node => { node.style.width = '320px'; });
    const lines = await page.locator('#chat_message_1').evaluate(row => {
        const range = document.createRange();
        range.selectNodeContents(row.querySelector('.chat-message-text')!);
        const tops = [...new Set([...range.getClientRects()].map(rect => Math.round(rect.top)))];
        return { height: row.getBoundingClientRect().height, count: tops.length };
    });
    expect(lines.count).toBeGreaterThan(1);
    expect(lines.height).toBe(20 * lines.count);
    await page.locator('#chat_outer').evaluate(node => { node.style.width = ''; });
    await page.locator('#chat_message_1 img[role="button"]').focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(page.locator('#chat_message_1 img[role="button"]')).toHaveCSS('outline-style', 'solid');
    const heights = await page.locator('#chat_panel_heading .btn-xs').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().height));
    for (const height of heights) expect(height).toBeGreaterThanOrEqual(24);
    expect(harness.errors).toEqual([]);
});

test('chat: new messages are named, game labels win and the original view removes everything', async ({ context, page }) => {
    const harness = await prepare(context);
    await openChat(page);
    await page.locator('#mission_chat_messages').evaluate(list => {
        const row = list.firstElementChild!.cloneNode(true) as HTMLElement;
        row.id = 'chat_message_3';
        for (const node of row.querySelectorAll('[username]')) node.setAttribute('username', 'Dispatcher Three');
        for (const node of row.querySelectorAll('[role], [tabindex], [aria-label], [alt]')) {
            for (const name of ['role', 'tabindex', 'aria-label', 'alt']) node.removeAttribute(name);
        }
        list.prepend(row);
    });
    await expect(page.getByRole('button', { name: 'Mention Dispatcher Three' })).toHaveCount(1);
    // A label the game (or another script) writes itself is kept.
    const mention = page.locator('#chat_message_2 img.alliance_chat_copy_username');
    await mention.evaluate(node => node.setAttribute('aria-label', 'Reply'));
    await page.locator('#mission_chat_messages').evaluate(list => list.append(document.createElement('li')));
    await expect(mention).toHaveAttribute('aria-label', 'Reply');
    await page.evaluate(() => window.GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
    await expect(page.locator('body')).not.toHaveClass(/lssw-tone/);
    await expect(page.locator('#mission_chat_messages [role="button"]')).toHaveCount(0);
    await expect(page.locator('#mission_chat_messages [tabindex]')).toHaveCount(0);
    await expect(mention).toHaveAttribute('aria-label', 'Reply');
    await expect(page.locator('#chat_panel_heading img')).not.toHaveAttribute('alt');
    expect(harness.errors).toEqual([]);
});

test('chat: names follow the game language', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.goto('https://game.test/?lang=nl&theme=light&chat');
    await expect(page.locator('.lssw-workspace')).toBeVisible();
    await expect(page.locator('#chat_message_1 img.alliance_chat_copy_username')).toHaveAttribute('aria-label', 'Dispatcher One vermelden');
    await expect(page.locator('#chat_message_1 a.alliance_chat_private_username')).toHaveAttribute('aria-label', 'Privébericht aan Dispatcher One');
    await expect(page.locator('#chat_panel_heading img')).toHaveAttribute('alt', 'Chatgeluiden');
    expect(harness.errors).toEqual([]);
});

for (const theme of ['light', 'dark']) {
    test(`axe: chat, ${theme}`, async ({ context, page }) => {
        const harness = await prepare(context);
        await page.setViewportSize({ width: 1280, height: 900 });
        await openChat(page, `lang=en&theme=${theme}`);
        await expect(page.getByRole('button', { name: 'Mention Dispatcher One' })).toBeVisible();
        const results = await new AxeBuilder({ page }).include('#chat_outer')
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        expect(results.violations.flatMap(violation => violation.nodes.map(node => `${violation.id}: ${node.target.join(' ')}`))).toEqual([]);
        expect(harness.errors).toEqual([]);
    });
}

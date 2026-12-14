import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { prepare } from './harness.ts';

// Issue #26: names and mission links in the chat and in mission replies keep their contrast. Markup follows the
// live game (December 2026): a message that mentions the player is `li.chatToSelf` on the game's red.
const contrast = async (page: Page, scope: string) => {
    const results = await new AxeBuilder({ page }).include(scope).withRules(['color-contrast']).analyze();
    return results.violations.flatMap(violation => violation.nodes.map(node => node.target.join(' ')));
};

for (const theme of ['light', 'dark']) {
    test(`chat names and mission links are readable, also in a mention (${theme})`, async ({ context, page }) => {
        const harness = await prepare(context);
        await page.goto(`https://game.test/?lang=en&theme=${theme}&chat`);
        await expect(page.locator('.lssw-workspace')).toBeVisible();
        await page.getByRole('tab', { name: 'Chat', exact: true }).click();
        await page.locator('#mission_chat_messages').evaluate(list => {
            const [first, second] = list.children;
            first.classList.add('chatToSelf');
            for (const item of [first, second]) {
                const link = document.createElement('a');
                link.href = '/missions/1';
                link.className = 'lightbox-open';
                link.textContent = 'Fire in a warehouse';
                item.querySelector('.chat-message-text')!.append(' ', link);
            }
        });
        const mention = page.locator('#mission_chat_messages > li.chatToSelf');
        await expect(mention).toHaveCSS('background-color', 'rgb(201, 48, 44)');
        await expect(mention.locator('.chat-message-text a')).toHaveCSS('color', 'rgb(255, 255, 255)');
        await expect(mention.locator('.chat-message-text a')).toHaveCSS('text-decoration-line', 'underline');
        expect(await contrast(page, '#mission_chat_messages')).toEqual([]);
        expect(harness.errors).toEqual([]);
    });

    test(`mission reply names and links are readable (${theme})`, async ({ context, page }) => {
        const harness = await prepare(context);
        await page.goto(`https://game.test/missions/1?kind=alliance&lang=en&theme=${theme}`);
        await expect(page.locator('#new_mission_reply')).toBeVisible();
        await page.locator('#mission_replies > li').evaluate(item => {
            const link = document.createElement('a');
            link.href = '/missions/2';
            link.textContent = 'Second mission';
            item.append(' ', link);
        });
        expect(await contrast(page, '#mission_replies')).toEqual([]);
        expect(harness.errors).toEqual([]);
    });
}

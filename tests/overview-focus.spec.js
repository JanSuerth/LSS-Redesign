import { expect, test } from '@playwright/test';
import { prepare } from './harness.js';

for (const theme of ['light', 'dark']) {
    test(`overview keeps native control focus when its sidebar changes at narrow widths (${theme})`, async ({ context, page }) => {
        const harness = await prepare(context, { gameOrigin: 'https://www.leitstellenspiel.de' });
        await page.goto(`https://www.leitstellenspiel.de/?theme=${theme}`);
        const chat = page.getByRole('tab', { name: 'Chat', exact: true });
        await chat.click();
        const draft = page.getByRole('textbox', { name: 'Message' });
        await draft.fill('Synthetic draft');

        await page.setViewportSize({ width: 800, height: 900 });
        await expect(chat).toHaveCount(0);
        await expect(draft).toBeFocused();
        await expect(draft).toHaveValue('Synthetic draft');
        await page.setViewportSize({ width: 1280, height: 900 });
        await expect(chat).toHaveAttribute('aria-selected', 'true');
        await expect(draft).toBeFocused();

        await page.setViewportSize({ width: 800, height: 900 });
        await expect(chat).toHaveCount(0);
        const buildingControl = page.getByRole('button', { name: 'Native building control', exact: true });
        await buildingControl.focus();
        await page.setViewportSize({ width: 1280, height: 900 });
        await expect(page.getByRole('tab', { name: 'Buildings' })).toHaveAttribute('aria-selected', 'true');
        await expect(buildingControl).toBeFocused();
        await buildingControl.press('Enter');
        expect(await page.evaluate(() => window.__nativeActions)).toBe(1);
        expect(harness.errors).toEqual([]);
        expect(harness.unexpected).toEqual([]);
    });
}

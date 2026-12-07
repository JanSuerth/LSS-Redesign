import { expect, test } from '@playwright/test';
import { prepare, version } from './harness.js';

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

test('View shares sidebar keyboard navigation, opens notes inline and returns focus on resize', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved['https://game.test:changelogVersion'] = version;
    await page.goto('https://game.test/?theme=auto');
    const missions = page.getByRole('tab', { name: 'Missions' });
    const view = page.getByRole('tab', { name: 'View', exact: true });
    const pane = page.getByRole('tabpanel', { name: 'View', exact: true });
    const fallback = page.locator('.lssw-settings-dock > .lssw-view > summary');

    await missions.focus();
    await page.keyboard.press('End');
    await expect(view).toBeFocused();
    await expect(view).toHaveAttribute('aria-selected', 'true');
    await expect(missions).toHaveAttribute('aria-selected', 'false');
    await page.keyboard.press('Tab');
    await expect(pane).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(view).toBeFocused();

    await expect(pane.getByRole('button', { name: 'Map layout' })).toHaveAttribute('aria-pressed', 'true');
    const changelog = pane.getByRole('button', { name: 'Changelog', exact: true });
    await changelog.focus();
    await page.keyboard.press('Enter');
    await expect(changelog).toHaveAttribute('aria-expanded', 'true');
    await expect(pane.getByRole('heading', { name: version, exact: true })).toBeInViewport();
    await expect(pane.getByRole('button', { name: 'Close', exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(changelog).toBeFocused();

    await page.emulateMedia({ colorScheme: 'dark' });
    await page.setViewportSize({ width: 992, height: 900 });
    await expect(changelog).toBeFocused();
    await page.setViewportSize({ width: 991, height: 900 });
    await expect(view).toHaveCount(0);
    await expect(fallback).toBeFocused();
    await page.setViewportSize({ width: 992, height: 900 });
    await expect(view).toBeFocused();
    await expect(pane).toBeVisible();

    await pane.getByRole('button', { name: 'Original view', exact: true }).click();
    await expect(fallback).toBeFocused();
    await fallback.press('Enter');
    await page.getByRole('button', { name: 'Map layout', exact: true }).click();
    await expect(view).toBeFocused();
    await page.keyboard.press('Home');
    await expect(missions).toBeFocused();
    await expect(pane).toBeHidden();
    expect(harness.errors).toEqual([]);
});

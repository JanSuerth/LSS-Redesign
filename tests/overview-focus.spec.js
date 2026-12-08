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
    const view = page.getByRole('tab', { name: 'LSSR', exact: true });
    const pane = page.getByRole('tabpanel', { name: 'LSSR', exact: true });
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

    await expect(pane.getByRole('checkbox', { name: 'Map layout with sidebar' })).toBeChecked();
    const news = pane.getByRole('tab', { name: "What's new", exact: true });
    await pane.getByRole('tab', { name: 'Settings', exact: true }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(news).toBeFocused();
    await expect(news).toHaveAttribute('aria-selected', 'true');
    await expect(pane.getByRole('checkbox', { name: 'Map layout with sidebar' })).toBeHidden();
    await expect(pane.getByRole('heading', { name: version, exact: true })).toBeInViewport();
    await expect(pane.getByRole('button', { name: 'Close', exact: true })).toBeHidden();
    await page.keyboard.press('End');
    await expect(pane.getByRole('tab', { name: 'About', exact: true })).toBeFocused();
    await expect(pane.locator('.lssw-versions')).toBeVisible();
    await page.keyboard.press('ArrowLeft');

    await page.emulateMedia({ colorScheme: 'dark' });
    await page.setViewportSize({ width: 992, height: 900 });
    await expect(news).toBeFocused();
    await page.setViewportSize({ width: 991, height: 900 });
    await expect(view).toHaveCount(0);
    await expect(fallback).toBeFocused();
    await page.setViewportSize({ width: 992, height: 900 });
    await expect(view).toBeFocused();
    await expect(pane).toBeVisible();

    // Switching the layout off in the sidebar keeps the switch focused in the dock, and back on in the sidebar.
    const layoutSwitch = page.getByRole('checkbox', { name: 'Use the layout', exact: true });
    await layoutSwitch.focus();
    await page.keyboard.press('Space');
    await expect(view).toHaveCount(0);
    await expect(layoutSwitch).toBeFocused();
    await expect(page.locator('.lssw-settings-dock .lssw-view')).toHaveAttribute('open', '');
    await page.keyboard.press('Space');
    await expect(pane).toBeVisible();
    await expect(layoutSwitch).toBeFocused();
    await view.focus();
    await page.keyboard.press('Home');
    await expect(missions).toBeFocused();
    await expect(pane).toBeHidden();
    expect(harness.errors).toEqual([]);
});

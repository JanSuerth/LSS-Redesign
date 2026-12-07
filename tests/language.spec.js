import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { prepare } from './harness.js';

const languageKey = 'https://game.test:oberflaechenSprache';

const openView = async page => {
    const close = page.locator('.lssw-changelog-header button');
    if (await close.isVisible()) await close.click();
    await page.locator('.lssw-view > summary').click();
};

test.describe('English browser', () => {
    test.use({ locale: 'en-US' });

    test('our interface follows the game language by default', async ({ context, page }) => {
        const harness = await prepare(context);
        await page.goto('https://game.test/?lang=nl_NL');
        await expect(page.locator('#lssw-tab-missions')).toHaveText('Inzetten');
        await expect(page.locator('.lssw-view > summary')).toHaveText('Weergave');
        await expect(page.locator('.lssw-tabs')).toHaveAttribute('lang', 'nl');
        await expect(page.locator('.lssw-settings-dock')).toHaveAttribute('lang', 'nl');
        expect(harness.errors).toEqual([]);
    });

    test('an edition without a translation falls back to the browser language', async ({ context, page }) => {
        const harness = await prepare(context);
        await page.goto('https://game.test/?lang=pl_PL');
        await expect(page.locator('#lssw-tab-missions')).toHaveText('Missions');
        expect(harness.errors).toEqual([]);
    });

    test('choosing a language switches our interface at once, keeps game texts and is saved per game address', async ({ context, page }) => {
        const harness = await prepare(context);
        await page.goto('https://game.test/?lang=nl_NL');
        await openView(page);
        const group = page.locator('.lssw-setting-group:has(.lssw-language-options)');
        await expect(group.locator('legend')).toHaveText('Taal');
        const choices = group.locator('button');
        await expect(choices).toHaveText(['Automatisch', 'Deutsch', 'English', 'Nederlands']);
        await expect(choices.nth(0)).toHaveAttribute('aria-pressed', 'true');
        await expect(choices.nth(2)).toHaveAttribute('lang', 'en');

        const english = choices.nth(2);
        await english.click();
        expect(harness.saved[languageKey]).toBe('en');
        await expect(english).toHaveAttribute('aria-pressed', 'true');
        await expect(choices.nth(0)).toHaveAttribute('aria-pressed', 'false');
        // The menu stays open with focus on the choice, now labelled in English.
        await expect(english).toBeFocused();
        await expect(page.locator('.lssw-view')).toHaveAttribute('open', '');
        await expect(group.locator('legend')).toHaveText('Language');
        await expect(choices.nth(0)).toHaveText('Automatic');
        await expect(page.locator('.lssw-view > summary')).toHaveText('View');
        await expect(page.locator('#lssw-tab-missions')).toHaveText('Missions');
        await expect(page.locator('.lssw-tabs')).toHaveAttribute('aria-label', 'Sidebar');
        await expect(page.locator('.lssw-tabs')).toHaveAttribute('lang', 'en');
        await expect(page.locator('#lssw-changelog-title')).toHaveText('LSS-Redesign · Changelog');
        await expect(page.locator('#lssw-changelog')).toHaveAttribute('lang', 'en');
        // In the map layout the menu sits outside the dock, so it carries the language itself.
        await expect(page.locator('.lssw-view')).toHaveAttribute('lang', 'en');
        await expect(page.locator('.lssw-view')).toBeVisible();
        // The Tampermonkey commands are renamed in place.
        expect(await page.evaluate(() => [...window.__menuCommands.keys()].sort())).toEqual([
            'View · Map layout', 'View · Original view', 'View · Restyle only',
        ]);
        // Names that belong to the game's own controls stay in the game's language.
        await expect(page.locator('#missions-sortable-select')).toHaveAccessibleName('Inzetten sorteren');

        // Automatic returns to the game language.
        await choices.nth(0).click();
        expect(harness.saved[languageKey]).toBe('auto');
        await expect(page.locator('#lssw-tab-missions')).toHaveText('Inzetten');
        expect(harness.errors).toEqual([]);
    });

    test('a saved choice applies on load and another tab follows a change', async ({ context, page }) => {
        const harness = await prepare(context);
        harness.saved[languageKey] = 'de';
        await page.goto('https://game.test/?lang=en_US');
        await expect(page.locator('#lssw-tab-missions')).toHaveText('Einsätze');

        const other = await context.newPage();
        await other.goto('https://game.test/?lang=en_US');
        await expect(other.locator('#lssw-tab-missions')).toHaveText('Einsätze');
        await openView(page);
        await page.locator('.lssw-language-options button', { hasText: 'Nederlands' }).click();
        await expect(other.locator('#lssw-tab-missions')).toHaveText('Inzetten');
        expect(harness.errors).toEqual([]);
    });

    test('an invalid saved value counts as automatic', async ({ context, page }) => {
        const harness = await prepare(context);
        harness.saved[languageKey] = 'fr';
        await page.goto('https://game.test/?lang=de_DE');
        await expect(page.locator('#lssw-tab-missions')).toHaveText('Einsätze');
        await openView(page);
        await expect(page.locator('.lssw-language-options button').first()).toHaveAttribute('aria-pressed', 'true');
        expect(harness.errors).toEqual([]);
    });

    test('mission window additions follow the game, not the interface choice', async ({ context, page }) => {
        const harness = await prepare(context);
        harness.saved[languageKey] = 'de';
        await page.goto('https://game.test/missions/1?kind=own&lang=nl&theme=light&vehicleTable');
        await page.locator('#vehicle_checkbox_1').check();
        await expect(page.locator('.lssw-picked')).toHaveAttribute('aria-label', 'Geselecteerde voertuigen');
        expect(harness.errors).toEqual([]);
    });

    for (const theme of ['light', 'dark']) {
        test(`axe: view menu with the language choice, ${theme}`, async ({ context, page }) => {
            const harness = await prepare(context);
            await page.setViewportSize({ width: 1280, height: 900 });
            await page.goto(`https://game.test/?lang=nl_NL&theme=${theme}`);
            await openView(page);
            const results = await new AxeBuilder({ page }).include('.lssw-view')
                .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
            expect(results.violations.flatMap(violation => violation.nodes.map(node => `${violation.id}: ${node.target.join(' ')}`))).toEqual([]);
            expect(harness.errors).toEqual([]);
        });
    }
});

import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { openView, prepare } from './harness.ts';

const origin = 'https://game.test';
// A schema 1 file as layout 1.9.1 wrote it. Keep it unchanged: every later release must still import it.
const schemaOne = readFileSync(new URL('./fixtures/settings-v1.json', import.meta.url));

async function importFile(page: Page, content: unknown) {
    const buffer = Buffer.isBuffer(content) ? content : Buffer.from(typeof content === 'string' ? content : JSON.stringify(content));
    await page.locator('.lssw-settings-transfer input[type="file"]').setInputFiles({
        name: 'settings.json', mimeType: 'application/json', buffer,
    });
}

test.describe('settings files', () => {
    test.use({ locale: 'en-US' });

    test('export saves the settings of this edition with defaults for untouched ones', async ({ context, page }) => {
        const harness = await prepare(context, { bridge: true });
        harness.saved[`${origin}:seitenleistenbreite`] = 'narrow';
        harness.saved[`${origin}:firstResponderVehicleTypes`] = [3, 1];
        await page.goto(`${origin}/`);
        await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
        await openView(page, 'settings');
        const group = page.getByRole('group', { name: 'Back up settings' });
        await expect(group).toContainText('The file applies to game.test only.');
        const [download] = await Promise.all([
            page.waitForEvent('download'),
            group.getByRole('button', { name: 'Export' }).click(),
        ]);
        expect(download.suggestedFilename()).toMatch(/^lss-redesign-game\.test-\d{4}-\d{2}-\d{2}\.json$/u);
        const file = JSON.parse(readFileSync(await download.path(), 'utf8'));
        expect(file).toMatchObject({ format: 'lss-redesign-settings', schema: 2, edition: 'game.test' });
        expect(file.settings).toEqual({
            ansichtsmodus: 'layout', 'area.redesign': true, 'area.layout': true, 'area.features': true,
            'option.mapLayout': true, 'option.missionCardSections': true, 'option.missionDesign': 'custom', 'option.missionList': 'custom', 'option.missionListDensity': 'comfortable', 'option.missionListDesign': 'custom', 'option.missionListGroups': true, 'option.missionWindow': 'custom',
            'option.firstResponder': true, 'option.vehicleSuggestion': true, 'option.replyTemplates': true,
            seitenleistenbreite: 'narrow', einsatzfensterOptik: true, einsatzfensterModus: 'standard', einsatzVorlagen: [],
            einsatzkartenOptik: true, spielbuttonsOptik: true, einsatzEckdaten: true, einsatzFahrzeugbedarf: true,
            oberflaechenSprache: 'auto', firstResponderVehicleTypes: [3, 1], firstResponderMode: 'alarmNext',
            firstResponderHotkey: '',
        });
        await expect(group.getByRole('status')).toHaveText('The settings for game.test were saved as a file.');
        expect(harness.errors).toEqual([]);
        expect(harness.unexpected).toEqual([]);
    });

    test('a schema 1 file restores every setting through the installer bridge', async ({ context, page }) => {
        const harness = await prepare(context, { bridge: true });
        await page.goto(`${origin}/`);
        await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
        await openView(page, 'settings');
        const before = { ...harness.saved };
        await importFile(page, schemaOne);
        const group = page.locator('.lssw-settings-transfer');
        await expect(group.getByRole('status')).toHaveText('Settings in the file for game.test: 15. Apply replaces your current values.');
        // Nothing changes before the player confirms.
        expect(harness.saved).toEqual(before);
        const apply = group.getByRole('button', { name: 'Apply' });
        await apply.click();
        for (const [key, value] of Object.entries(JSON.parse(String(schemaOne)).settings)) {
            expect(harness.saved[`${origin}:${key}`], key).toEqual(value);
        }
        // Schema 2 turns the view mode into areas: Restyle only keeps every area and drops the map layout.
        for (const area of ['redesign', 'layout', 'features']) expect(harness.saved[`${origin}:area.${area}`], area).toBe(true);
        expect(harness.saved[`${origin}:option.mapLayout`]).toBe(false);
        // The file switches to Restyle only and Dutch: the sidebar closes, the view stays open in the dock
        // and focus stays on the follow-up button, so the result remains readable.
        await expect(page.locator('.lssw-workspace')).toHaveCount(0);
        await expect(page.locator('.lssw-settings-dock .lssw-view')).toHaveAttribute('open', '');
        await expect(page.locator('.lssw-settings-dock .lssw-view > summary')).toHaveText('Weergave');
        await expect(group.getByRole('status')).toHaveText(
            'Overgenomen instellingen: 15. Laad de spelpagina opnieuw zodat alle vensters ze gebruiken.');
        await expect(group.locator('.lssw-transfer-next')).toHaveText('Spelpagina opnieuw laden');
        await expect(group.locator('.lssw-transfer-next')).toBeFocused();
        expect(harness.errors).toEqual([]);
        expect(harness.unexpected).toEqual([]);
    });

    test('unknown and invalid entries are skipped and keep the current value', async ({ context, page }) => {
        const harness = await prepare(context);
        harness.saved[`${origin}:seitenleistenbreite`] = 'narrow';
        await page.goto(`${origin}/`);
        await openView(page, 'settings');
        await importFile(page, {
            format: 'lss-redesign-settings', schema: 1, edition: 'game.test',
            settings: { seitenleistenbreite: 'huge', einsatzkartenOptik: false, retiredSetting: true, firstResponderHotkey: 'F1' },
        });
        const status = page.locator('.lssw-settings-transfer [role="status"]');
        await expect(status).toHaveText(
            'Settings in the file for game.test: 1. Apply replaces your current values. Skipped because this version does not recognize them: 3.');
        const apply = page.locator('.lssw-transfer-next');
        await expect(apply).toHaveText('Apply');
        await apply.click();
        await expect(status).toHaveText('Settings restored: 1. Reload the game page so every window uses them.');
        // The same button now reloads, and keeps focus. A quick second click does not reload yet.
        await expect(apply).toBeFocused();
        await expect(apply).toHaveText('Reload the game page');
        await page.evaluate(() => { window.__notReloaded = true; });
        await apply.click();
        expect(await page.evaluate(() => window.__notReloaded)).toBe(true);
        // Exporting afterwards keeps the reload offer.
        await page.getByRole('button', { name: 'Export' }).click();
        await expect(apply).toBeVisible();
        expect(harness.saved[`${origin}:seitenleistenbreite`]).toBe('narrow');
        expect(harness.saved[`${origin}:einsatzkartenOptik`]).toBe(false);
        expect(harness.saved).not.toHaveProperty(`${origin}:retiredSetting`);
        expect(harness.saved).not.toHaveProperty(`${origin}:firstResponderHotkey`);
        expect(harness.errors).toEqual([]);
    });

    test('files of another edition, a newer release or another format change nothing', async ({ context, page }) => {
        const harness = await prepare(context);
        await page.goto(`${origin}/`);
        await openView(page, 'settings');
        const status = page.locator('.lssw-settings-transfer [role="status"]');
        const settings = { seitenleistenbreite: 'wide' };
        const before = { ...harness.saved };
        for (const [content, message] of [
            [{ format: 'lss-redesign-settings', schema: 1, edition: 'www.meldkamerspel.com', settings },
                'This file belongs to meldkamerspel.com. Import it there.'],
            [{ format: 'lss-redesign-settings', schema: 3, edition: 'game.test', settings },
                'This file comes from a newer version of LSS-Redesign. Update LSS-Redesign, then import it again.'],
            [{ format: 'lss-redesign-settings', schema: 1, edition: 'game.test', settings: { retiredSetting: 1 } },
                'The file contains no settings this version can use.'],
            [{ schema: 1, edition: 'game.test', settings }, 'This is not an LSS-Redesign settings file.'],
            [{ format: 'lss-redesign-settings', schema: 1, edition: 'game.test', settings: [settings] },
                'This is not an LSS-Redesign settings file.'],
            [{ format: 'lss-redesign-settings', schema: 1, edition: 'game.test', settings, padding: 'x'.repeat(300 * 1024) },
                'This is not an LSS-Redesign settings file.'],
            ['{"format":"lss-redesign-settings","schema":1,"edition":"game.test","settings":{"__proto__":{"seitenleistenbreite":"wide"}}}',
                'The file contains no settings this version can use.'],
            ['{"format":', 'This is not an LSS-Redesign settings file.'],
        ] as const) {
            await importFile(page, content);
            await expect(status).toHaveText(message);
            await expect(page.locator('.lssw-transfer-next')).toBeHidden();
        }
        expect(harness.saved).toEqual(before);
        expect(harness.errors).toEqual([]);
    });

    test('an installer without First Responder settings reports the values it cannot store', async ({ context, page }) => {
        const harness = await prepare(context, { bridge: true, beforeFirstResponder: true });
        await page.goto(`${origin}/`);
        await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
        await openView(page, 'settings');
        await importFile(page, schemaOne);
        await expect(page.locator('.lssw-settings-transfer [role="status"]')).toHaveText('Settings in the file for game.test: 8. Apply replaces your current values. '
            + 'Not saved because the installer is too old: 3. Update the installer, then import the file again.');
        await page.locator('.lssw-transfer-next').click();
        expect(harness.saved).not.toHaveProperty(`${origin}:firstResponderHotkey`);
        expect(harness.saved[`${origin}:seitenleistenbreite`]).toBe('wide');
        expect(harness.errors).toEqual([]);
    });

    test('a police address shares the files of its main edition', async ({ context, page }) => {
        const police = 'https://polizei.game.test';
        const harness = await prepare(context, { gameOrigin: police });
        await page.goto(`${police}/`);
        await openView(page, 'settings');
        await expect(page.locator('.lssw-settings-transfer')).toContainText('The file applies to game.test only.');
        await importFile(page, schemaOne);
        await page.getByRole('button', { name: 'Apply' }).click();
        await expect(page.locator('.lssw-workspace')).toHaveCount(0);
        expect(harness.saved[`${police}:seitenleistenbreite`]).toBe('wide');
        expect(harness.saved).not.toHaveProperty(`${origin}:seitenleistenbreite`);
        expect(harness.errors).toEqual([]);
    });

    for (const theme of ['light', 'dark']) {
        test(`axe: settings file awaiting confirmation, ${theme}`, async ({ context, page }) => {
            const harness = await prepare(context);
            await page.goto(`${origin}/?theme=${theme}`);
            await openView(page, 'settings');
            await importFile(page, schemaOne);
            await expect(page.locator('.lssw-transfer-next')).toBeVisible();
            await page.locator('.lssw-transfer-next').focus();
            const results = await new AxeBuilder({ page }).include('.lssw-settings-transfer')
                .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
            expect(results.violations.flatMap(violation => violation.nodes.map(node => `${violation.id}: ${node.target.join(' ')}`))).toEqual([]);
            expect(harness.errors).toEqual([]);
        });
    }
});

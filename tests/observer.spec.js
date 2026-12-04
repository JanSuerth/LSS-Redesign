import { test, expect } from '@playwright/test';
import { prepare } from './harness.js';
import { fileURLToPath } from 'node:url';

test('German observer explains a stopped countdown without acting or uploading', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'de-DE', viewport: { width: 390, height: 900 } });
    try {
        const harness = await prepare(context);
        const page = await context.newPage();
        await page.goto('https://game.test/missions/1?lang=de&theme=dark');
        await expect(page.locator('.lssw-scheduled-facts')).toBeVisible();
        await page.evaluate(() => clearInterval(window.__countdownTimer));
        await page.addScriptTag({ path: fileURLToPath(new URL('../src/behavior-probe.js', import.meta.url)) });
        await page.evaluate(() => window.__menuCommands.get('LSS-Redesign · Diese Ansicht prüfen')());
        const panel = page.getByRole('complementary', { name: 'LSS-Redesign Prüfbericht' });
        await expect(panel).toBeVisible();
        await expect(panel).toContainText('Countdown zählt weiter: Bitte selbst prüfen');
        await expect(panel).toContainText('Ein abgelaufener Countdown ist normal.');
        await expect(panel).toContainText('Countdown bleibt auf der Seite: In Ordnung');
        expect(await panel.evaluate(node => {
            const rect = node.getBoundingClientRect();
            return rect.left >= 0 && rect.right <= innerWidth && node.scrollWidth <= node.clientWidth;
        })).toBe(true);
        await panel.getByText('Bericht zum Weitergeben', { exact: true }).click();
        const output = panel.getByRole('textbox', { name: 'Prüfbericht zum Kopieren' });
        await expect(output).toBeVisible();
        await panel.getByRole('button', { name: 'Bericht zum Kopieren markieren' }).click();
        await expect(output).toBeFocused();
        const text = await output.inputValue();
        expect(await output.evaluate(node => node.selectionEnd - node.selectionStart)).toBe(text.length);
        expect(JSON.parse(text).checks).toContainEqual({ name: 'countdown-changing', status: 'review' });
        expect(text).not.toContain('Training exercise');
        expect(text).not.toContain('/missions/');
        expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
        expect(harness.requests).toEqual([]);
        expect(harness.unexpected).toEqual([]);
        expect(harness.errors).toEqual([]);
        await panel.getByRole('button', { name: 'Schließen', exact: true }).click();
        await expect(panel).toHaveCount(0);
        // A view without a countdown must not imply a failed countdown.
        await page.evaluate(() => window.__nativeCountdown.remove());
        await page.evaluate(() => window.__menuCommands.get('LSS-Redesign · Diese Ansicht prüfen')());
        await expect(panel).toContainText('Countdown zählt weiter: Hier nicht relevant');
    } finally {
        await context.close();
    }
});

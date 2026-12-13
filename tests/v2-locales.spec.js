import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mjs';
import { checkLocales } from '../scripts/check-locales.mjs';
import { panelsCss } from '../src/v2/modules/sim/panels.js';

// The v2 texts come from one file per language in locales/ (#161): the page language picks the file, and any other
// language gets English. The check reports a broken file with its line.
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
let script;

test.beforeAll(async () => {
    script = await buildV2();
});

test.beforeEach(async ({ context, page }) => {
    await context.route('https://game.test/**', route => {
        const { pathname } = new URL(route.request().url());
        const files = { '/': ['tests/fixtures/overview.html', 'text/html'],
            '/fixture/native.js': ['tests/fixtures/native.js', 'application/javascript'],
            '/fixture/native.css': ['tests/fixtures/native.css', 'text/css'] };
        const file = files[pathname];
        return file ? route.fulfill({ body: read(file[0]), contentType: file[1] }) : route.fulfill({ status: 404 });
    });
    await context.addInitScript(source => {
        window.unsafeWindow = window;
        new Function(source)();
    }, script);
    await page.setViewportSize({ width: 1440, height: 860 });
});

const expected = {
    nl: { grip: 'Kaart verplaatsen of menu openen', backup: 'Back-up', preset: 'Grote kaart + tabs' },
    de: { grip: 'Karte verschieben oder Menü öffnen', backup: 'Sichern', preset: 'Karte groß + Tabs' },
    en: { grip: 'Move Map or open its menu', backup: 'Backup', preset: 'Large map + tabs' },
    // A language without a file follows English.
    fr: { grip: 'Move Map or open its menu', backup: 'Backup', preset: 'Large map + tabs' },
};

for (const [language, words] of Object.entries(expected)) {
    test(`a page in "${language}" shows the texts of its locale file`, async ({ page }) => {
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto(`https://game.test/?lang=${language}`);
        await expect(page.getByRole('button', { name: words.grip })).toBeVisible();
        await page.getByRole('button', { name: 'LSSR' }).click();
        const window = page.getByRole('dialog', { name: 'LSS-Redesign' });
        await expect(window.getByRole('tab', { name: words.backup })).toBeVisible();
        await expect(window.getByText(words.preset, { exact: true })).toBeVisible();
        expect(errors).toEqual([]);
    });
}

test('the player picks the language for this edition; Automatic follows the game again', async ({ page }) => {
    await page.goto('https://game.test/?lang=en');
    await page.getByRole('button', { name: 'LSSR' }).click();
    let window = page.getByRole('dialog', { name: 'LSS-Redesign' });
    await window.getByRole('tab', { name: 'Redesign' }).click();
    const group = window.getByRole('group', { name: 'Language' });
    await expect(group.getByRole('radio', { name: 'Automatic (the game\'s language)' })).toBeChecked();
    await group.getByRole('radio', { name: 'Deutsch' }).check();
    await expect(window.getByRole('status').filter({ hasText: 'Deutsch' })).toHaveText('Language "Deutsch" chosen. Reload the game page to apply it.');
    // Until then, texts drawn later stay in the page's language too: no page in two languages.
    await window.getByRole('button', { name: 'Close' }).click();
    await page.getByRole('button', { name: 'Move Map or open its menu' }).click();
    await expect(page.getByRole('menuitem', { name: 'Remove Map' })).toBeVisible();
    await page.keyboard.press('Escape');
    // From the next load on, the texts are German although the game is English.
    await page.reload();
    await expect(page.getByRole('button', { name: 'Karte verschieben oder Menü öffnen' })).toBeVisible();
    await page.getByRole('button', { name: 'LSSR' }).click();
    window = page.getByRole('dialog', { name: 'LSS-Redesign' });
    await window.getByRole('tab', { name: 'Redesign' }).click();
    const sprache = window.getByRole('group', { name: 'Sprache' });
    await expect(sprache.getByRole('radio', { name: 'Deutsch' })).toBeChecked();
    await sprache.getByRole('radio', { name: 'Automatisch (Sprache des Spiels)' }).check();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Move Map or open its menu' })).toBeVisible();
});

test('the locale files in the repository pass the check', () => {
    expect(checkLocales().problems).toEqual([]);
});

test('the locale check reports YAML errors, missing and extra keys, lists and placeholders with their lines', () => {
    const folder = mkdtempSync(join(tmpdir(), 'lssr-locales-'));
    writeFileSync(join(folder, 'en.yml'), 'lssr:\n  close: Close\n  saved: "“{name}” saved."\nsim:\n  radio:\n    - Requests\n    - Messages\n');
    writeFileSync(join(folder, 'de.yml'), 'lssr:\n  saved: "„{titel}“ gespeichert."\n  extra: Mehr\n  constructor: X\nsim:\n  radio: Sprechwünsche\n');
    writeFileSync(join(folder, 'nl.yml'), 'lssr:\n  close: "Sluiten\n');
    writeFileSync(join(folder, 'fr.yml'), '# todo\n');
    writeFileSync(join(folder, 'it.yml'), 'lssr:\n  close: " "\n  saved: "“{name}” salvato."\nsim:\n  radio:\n    - Richieste\n    - Messaggi\n');
    const { problems } = checkLocales(folder);
    const name = file => join(folder, file);
    expect(problems).toEqual(expect.arrayContaining([
        expect.stringMatching(new RegExp(`^${name('nl.yml')}:\\d+: `)),
        `${name('de.yml')}:2: Missing key "lssr.close".`,
        `${name('de.yml')}:2: "lssr.saved" must use the placeholders {name} like en.yml, found {titel}.`,
        `${name('de.yml')}:3: Extra key "lssr.extra" is not in en.yml.`,
        `${name('de.yml')}:4: Extra key "lssr.constructor" is not in en.yml.`,
        `${name('de.yml')}:6: "sim.radio" must be a list, as in en.yml.`,
        `${name('fr.yml')}:1: The file must hold groups of keys like en.yml.`,
        `${name('it.yml')}:2: "lssr.close" must not be empty.`,
    ]));
    expect(problems).toHaveLength(8);
});

test('a translated section name with quotes or a backslash stays one CSS string', async ({ page }) => {
    const css = panelsCss({ radio: ['Spraak "open"', 'Back\\slash'] });
    const contents = await page.evaluate(text => {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(text);
        return [...sheet.cssRules].map(rule => rule.style?.content ?? '').filter(content => /Spraak|slash/u.test(content));
    }, css);
    expect(contents).toEqual(['"Spraak \\"open\\"" / ""', '"Back\\\\slash" / ""']);
});

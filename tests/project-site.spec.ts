import { expect, test } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

test('the published site links to the installer, setup and translated guides', async ({ page }) => {
    await page.route('**/*', route => route.abort());
    await page.setContent(readFileSync('docs/index.html', 'utf8'));
    const repository = 'JanSuerth/LSS-Redesign';
    const installer = 'leitstellenspiel-kartenlayout.user.js';
    await expect(page.locator(`a[href="https://raw.githubusercontent.com/${repository}/main/${installer}"]`)).toHaveCount(1);
    expect(existsSync(installer)).toBe(true);
    await expect(page.locator('#setup')).toHaveCount(1);
    for (const language of ['de', 'nl']) {
        const path = `docs/locales/${language}/README.md`;
        expect(existsSync(path)).toBe(true);
        await expect(page.locator(`a[hreflang="${language}"]`)).toHaveAttribute('href',
            `https://github.com/${repository}/blob/main/${path}`);
    }
});

test('local links in contributor and player guides resolve', () => {
    for (const file of ['README.md', 'CONTRIBUTING.md', 'docs/testing.md', 'docs/architecture.md',
        'docs/releasing.md', 'docs/RULES.md', 'docs/locales/de/README.md', 'docs/locales/nl/README.md']) {
        const markdown = readFileSync(file, 'utf8').replace(/```[^]*?```/gu, '');
        for (const [, path] of markdown.matchAll(/\]\(([^\s)#?]+)/gu)) {
            if (/^(?:[a-z]+:|\/\/)/iu.test(path)) continue;
            expect.soft(existsSync(resolve(dirname(file), decodeURIComponent(path))), `${file} links to ${path}`).toBe(true);
        }
    }
});

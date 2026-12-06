import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { prepare } from './harness.js';

const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
// Known findings with an open issue. Each entry names one rule on one target; remove it with the fix.
const known = [
    { view: 'overview', rule: 'label-content-name-mismatch', target: '.filters-display-control', issue: 13 },
    { view: 'buildings tab', rule: 'label-content-name-mismatch', target: '.filters-display-control', issue: 13 },
];

const views = [
    { name: 'overview', path: '/', ready: '.lssw-workspace' },
    { name: 'buildings tab', path: '/', ready: '.lssw-workspace', tab: '#lssw-tab-buildings' },
    { name: 'scheduled mission', path: '/missions/1', ready: '.lssw-scheduled-facts' },
];

for (const view of views) for (const theme of ['light', 'dark']) for (const width of [390, 1280]) {
    test(`axe: ${view.name}, ${theme}, ${width}px has no new WCAG A/AA violations`, async ({ context, page }) => {
        const harness = await prepare(context);
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`https://game.test${view.path}?lang=en&theme=${theme}`);
        await expect(page.locator('body')).toHaveClass(theme === 'dark' ? /\bdark\b/ : /\bbright\b/);
        if (width >= 992 || view.ready !== '.lssw-workspace') await expect(page.locator(view.ready)).toBeVisible();
        else await expect(page.locator('body')).toHaveClass(/lssw/);
        if (view.tab && await page.locator(view.tab).isVisible()) await page.locator(view.tab).click();
        // Fixture-only areas the layout does not style: #map holds a text placeholder where the game renders
        // third-party map tiles, and the native footer has no dark-mode link colors in the fixture CSS.
        const results = await new AxeBuilder({ page }).withTags(wcag).exclude('#map').exclude('footer.footer').analyze();
        const findings = results.violations.flatMap(violation => violation.nodes.map(node => ({
            rule: violation.id, impact: violation.impact, target: node.target.join(' '),
        }))).filter(finding => !known.some(entry => entry.view === view.name && entry.rule === finding.rule
            && finding.target === entry.target));
        expect(findings).toEqual([]);
        expect(harness.errors).toEqual([]);
    });
}

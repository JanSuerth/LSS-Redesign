import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { prepare } from './harness.js';

const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
// Known findings with an open issue. Each entry names one rule on one target; remove it with the fix.
const known = [
    { rule: 'label-content-name-mismatch', target: '.filters-display-control', issue: 13 },
];

const views = [
    { name: 'overview', path: '/?lang=en', ready: '.lssw-workspace' },
    { name: 'scheduled mission', path: '/missions/1?lang=en&theme=light', ready: '.lssw-scheduled-facts' },
    { name: 'scheduled mission, dark', path: '/missions/1?lang=de&theme=dark', ready: '.lssw-scheduled-facts' },
];

for (const view of views) {
    for (const width of [390, 1280]) {
        test(`axe: ${view.name}, ${width}px has no new WCAG A/AA violations`, async ({ context, page }) => {
            const harness = await prepare(context);
            await page.setViewportSize({ width, height: 900 });
            await page.goto(`https://game.test${view.path}`);
            if (width >= 992 || view.ready !== '.lssw-workspace') await expect(page.locator(view.ready)).toBeVisible();
            else await expect(page.locator('body')).toHaveClass(/lssw/);
            const results = await new AxeBuilder({ page }).withTags(wcag).analyze();
            const findings = results.violations.flatMap(violation => violation.nodes.map(node => ({
                rule: violation.id, impact: violation.impact, target: node.target.join(' '),
            }))).filter(finding => !known.some(entry => entry.rule === finding.rule && finding.target.includes(entry.target)));
            expect(findings).toEqual([]);
            expect(harness.errors).toEqual([]);
        });
    }
}

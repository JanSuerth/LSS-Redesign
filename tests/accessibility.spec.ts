import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { prepare } from './harness.ts';

const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
// Known findings with an open issue. Each entry names one rule on one target; remove it with the fix.
const known: { view: string; rule: string; target: string }[] = [];

const views = [
    { name: 'overview', path: '/', ready: '.lssw-workspace' },
    { name: 'scheduled mission', path: '/missions/1', ready: '.lssw-scheduled-facts' },
    { name: 'alliance mission with replies', path: '/missions/1?kind=alliance', ready: '#new_mission_reply' },
    // Populated states that only exist after interaction or with live data.
    { name: 'radio messages', path: '/?radioMessages', ready: '.lssw-workspace', open: '#lssw-tab-radio', shown: '#radio_messages li' },
    // The open popover lies over the search row below it, as any open menu does; the closed overview scan covers
    // that row, so this scan checks the menu itself.
    { name: 'alliance actions menu', path: '/?allianceActions', ready: '.lssw-workspace', open: '.lssw-mission-menu-toggle', shown: '#btn-alliance-new-mission', scope: '.lssw-mission-menu' },
];

for (const view of views) for (const theme of ['light', 'dark']) for (const width of [390, 1280]) {
    test(`axe: ${view.name}, ${theme}, ${width}px has no new WCAG A/AA violations`, async ({ context, page }) => {
        const harness = await prepare(context);
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`https://game.test${view.path}${view.path.includes('?') ? '&' : '?'}lang=en&theme=${theme}`);
        await expect(page.locator('body')).toHaveClass(theme === 'dark' ? /\bdark\b/ : /\bbright\b/);
        if (width >= 992 || view.ready !== '.lssw-workspace') await expect(page.locator(view.ready)).toBeVisible();
        else await expect(page.locator('body')).toHaveClass(/lssw/);
        if (view.open) {
            const changelogClose = page.locator('.lssw-changelog-header button');
            if (await changelogClose.isVisible()) await changelogClose.click();
            const opener = page.locator(view.open);
            if (await opener.isVisible()) await opener.click();
            await expect(page.locator(view.shown).first()).toBeVisible();
        }
        // Fixture-only areas the layout does not style: #map holds a text placeholder where the game renders
        // third-party map tiles, and the native footer has no dark-mode link colors in the fixture CSS.
        const builder = new AxeBuilder({ page }).withTags(wcag).exclude('#map').exclude('footer.footer');
        const results = await (view.scope ? builder.include(view.scope) : builder).analyze();
        const findings = results.violations.flatMap(violation => violation.nodes.map(node => ({
            rule: violation.id, impact: violation.impact, target: node.target.join(' '),
        }))).filter(finding => !known.some(entry => entry.view === view.name && entry.rule === finding.rule
            && finding.target === entry.target));
        expect(findings).toEqual([]);
        expect(harness.errors).toEqual([]);
    });
}


for (const theme of ['light', 'dark']) {
    test(`axe: First Responder dispatch states in a narrow mission frame, ${theme}`, async ({ context, page }) => {
        const harness = await prepare(context);
        await page.setViewportSize({ width: 390, height: 900 });
        for (const state of ['own', 'shared', 'unavailable']) {
            await page.goto(`https://game.test/frame?kind=own&vehicleTable&firstResponder=${state}&theme=${theme}`);
            await expect(page.frameLocator('iframe').locator('.lssw-first-responder')).toBeVisible();
            const results = await new AxeBuilder({ page }).withTags(wcag)
                .include(['iframe', '.lssw-first-responder']).analyze();
            expect(results.violations).toEqual([]);
            expect(results.passes.some(result => result.nodes.some(node =>
                node.target.some(target => target.includes('iframe'))))).toBe(true);
        }
        expect(harness.errors).toEqual([]);
    });

    test(`axe: First Responder settings with a long vehicle type, ${theme}`, async ({ context, page }) => {
        const harness = await prepare(context, { gameOrigin: 'https://www.leitstellenspiel.de' });
        await context.route('**/api/vehicles', route => route.fulfill({ json: [{ vehicle_type: 0, vehicle_type_caption: null }] }));
        await context.route('https://api.lss-manager.de/**', route => route.fulfill({
            json: { 0: { caption: 'Überörtliches Einsatzfahrzeug für technische Hilfeleistung' } },
            headers: { 'access-control-allow-origin': '*' },
        }));
        await page.setViewportSize({ width: 390, height: 900 });
        await page.goto(`https://www.leitstellenspiel.de/?lang=de&theme=${theme}`);
        const close = page.locator('.lssw-changelog-header button');
        if (await close.isVisible()) await close.click();
        await page.locator('.lssw-view > summary').click();
        const group = page.getByRole('group', { name: 'First Responder' });
        await group.locator('summary').click();
        await expect(group.getByRole('checkbox')).toBeVisible();
        const results = await new AxeBuilder({ page }).withTags(wcag).include('.lssw-view').analyze();
        expect(results.violations).toEqual([]);
        expect(harness.errors).toEqual([]);
    });
}

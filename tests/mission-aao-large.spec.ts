import { expect, test, type Locator } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

const rulesPerCategory = 120;
const uniqueRule = 'Unique mountain rescue';

async function expectHittable(control: Locator) {
    await expect.poll(() => control.evaluate(node => {
        const { left, top, width, height } = node.getBoundingClientRect();
        return width > 0 && height > 0 && node.contains(document.elementFromPoint(left + width / 2, top + height / 2));
    })).toBe(true);
}

for (const layout of ['native', 'compact', 'overview', 'sim'] as const) {
    test(`${layout} keeps AAO controls reachable in large categories`, async ({ page, context }) => {
        await context.route('https://game.test/**', route =>
            fulfillFixture(route, new URL(route.request().url()).pathname, { '/missions/1': 'mission.html' }));
        await context.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, await buildV2());
        await page.setViewportSize({ width: 1280, height: 720 });
        await page.goto('https://game.test/missions/1?kind=own&lang=en&aaoCategories&vehicleTable&gameFrame');

        const group = page.locator('#mission-aao-group');
        await group.locator('#aao-tabs.nav-tabs').evaluate((tabs, { rulesPerCategory, uniqueRule }) => {
            const links = [...tabs.querySelectorAll<HTMLAnchorElement>('li > a')];
            const panes = links.map(link => document.getElementById(link.hash.slice(1))!);
            const template = panes[0].querySelector('.aao_btn')!.cloneNode(true);
            panes.forEach((pane, category) => {
                const row = pane.querySelector('.row')!;
                row.replaceChildren();
                for (let column = 0; column < 6; column++) {
                    const container = document.createElement('div');
                    container.className = 'col-sm-2 col-xs-4';
                    for (let i = 0; i < rulesPerCategory / 6; i++) {
                        const index = column * (rulesPerCategory / 6) + i;
                        const rule = template.cloneNode(true);
                        rule.lastChild!.textContent = category === 0 && index === rulesPerCategory - 1
                            ? ' ' + uniqueRule : ` Category ${category + 1} rule ${index + 1}`;
                        rule.addEventListener('click', event => event.preventDefault());
                        container.append(rule, document.createElement('br'));
                    }
                    row.append(container);
                }
            });
            // Supply the Bootstrap tab behavior that the native fixture omits.
            links.forEach((link, selected) => link.addEventListener('click', event => {
                event.preventDefault();
                links.forEach((tab, index) => {
                    tab.parentElement!.classList.toggle('active', index === selected);
                    panes[index].classList.toggle('active', index === selected);
                    panes[index].classList.toggle('in', index === selected);
                });
            }));
        }, { rulesPerCategory, uniqueRule });

        const units = group.locator('#aao_category_1');
        const extra = group.locator('#aao_category_2');
        const target = units.locator('.aao_btn').filter({ hasText: uniqueRule });
        const original = await target.elementHandle();
        await page.selectOption('#mw-layout', layout);
        const panel = page.locator('.mw-panel[data-panel=aao]');
        if (layout === 'sim') {
            const more = panel.locator('button[aria-controls="mission-aao-group"]');
            await more.click();
            await expect(more).toHaveAttribute('aria-expanded', 'true');
        }

        const scroll = async () => {
            await panel.evaluate(node => { node.scrollTop = node.scrollHeight; });
            await expect.poll(() => panel.evaluate(node => node.scrollTop)).toBeGreaterThan(0);
        };
        const match = panel.locator('[data-filter=match]');
        const search = panel.locator('[data-filter=search]');
        const unitsTab = group.getByRole('link', { name: 'Units', exact: true });
        const extraTab = group.getByRole('link', { name: 'Extra', exact: true });
        await expect(units.locator('.aao_btn')).toHaveCount(rulesPerCategory);
        await expect(extra.locator('.aao_btn')).toHaveCount(rulesPerCategory);
        await expect(units).toHaveClass(/\bactive\b/);
        await expect(extra).toBeHidden();

        await scroll();
        await expectHittable(match);
        await expectHittable(search);
        await expectHittable(unitsTab);
        await expectHittable(extraTab);
        await extraTab.click();
        await expect(extra).toHaveClass(/\bactive\b/);
        await expect(target).toBeHidden();

        await scroll();
        await expectHittable(search);
        await search.click();
        await search.fill('Category');
        const matches = group.locator('.aao_btn:visible');
        await expect(matches).toHaveCount(2 * rulesPerCategory - 1);
        expect(await matches.evaluateAll(nodes => {
            const panel = nodes[0].closest('.mw-panel')!.getBoundingClientRect();
            return nodes.every(node => {
                const rect = node.getBoundingClientRect();
                return rect.left >= panel.left && rect.right <= panel.right;
            });
        })).toBe(true);
        await search.fill(uniqueRule);
        await expect(group.locator('.aao_btn:visible')).toHaveCount(1);
        await expectHittable(target);
        expect(await target.evaluate((node, native) => node === native, original)).toBe(true);
        expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
        await target.click();
        expect(await page.evaluate(() => window.__nativeActions)).toBe(1);

        await search.clear();
        await expect(extra).toHaveClass(/\bactive\b/);
        await expect(extra.locator('.aao_btn:visible')).toHaveCount(rulesPerCategory);
        await expect(units).toBeHidden();
        expect(await page.evaluate(() => window.__nativeActions)).toBe(1);
    });
}

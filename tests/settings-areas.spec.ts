import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { openView, prepare, version } from './harness.ts';

const origin = 'https://game.test';
const area = (name: string) => `${origin}:area.${name}`;
const areaSwitch = (page: Page, name: string) => page.getByRole('checkbox', { name: `Use the ${name}`, exact: true });

test.describe('settings areas', () => {
    test.use({ locale: 'en-US' });

    test('the view lists Redesign, Layout and Features with their options', async ({ context, page }) => {
        const harness = await prepare(context, { bridge: true });
        harness.saved[`${origin}:changelogVersion`] = version;
        await page.goto(`${origin}/`);
        await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
        await openView(page, 'settings');
        const groups = page.locator('#lssw-view-settings > .lssw-area');
        await expect(groups.locator('> legend')).toHaveText(['Redesign', 'Layout', 'Features']);
        for (const name of ['redesign', 'layout', 'features']) {
            await expect(areaSwitch(page, name)).toBeChecked();
            await expect(areaSwitch(page, name)).toHaveAccessibleDescription(/./u);
        }
        await expect(groups.nth(0).locator('.lssw-area-options > .lssw-feature-toggle'))
            .toHaveText(['Restyle mission cards', 'Restyle game buttons']);
        // The mission window design replaces the older restyle switch: the game's look, the layout's restyle or SimModus.
        const design = page.getByRole('combobox', { name: 'Mission window design' });
        await expect(design.locator('option')).toHaveText(['Standard', 'Custom', 'Sim mode']);
        await expect(design).toHaveValue('custom');
        await expect(groups.nth(1).locator('.lssw-area-options > .lssw-feature-toggle'))
            .toHaveText(['Map layout with sidebar', 'Collapsible needs and patients in the mission list', 'Group the mission list by state',
                'Show key details in the header', 'Collapsible vehicle requirements']);
        await expect(groups.nth(2).locator('.lssw-area-options > .lssw-feature-toggle')).toHaveText(['First Responder', 'Vehicle suggestion', 'Reply templates']);
        await expect(page.getByRole('group', { name: 'First Responder' })).toBeVisible();
        // The old view modes are presets in the Tampermonkey menu only.
        await expect(page.getByRole('button', { name: 'Original view', exact: true })).toHaveCount(0);
        expect(harness.errors).toEqual([]);
        expect(harness.unexpected).toEqual([]);
    });

    test('collapsible card sections belong to the layout, the card restyle to the redesign', async ({ context, page }) => {
        const harness = await prepare(context, { bridge: true });
        harness.saved[`${origin}:changelogVersion`] = version;
        await page.goto(`${origin}/`);
        const card = page.locator('.missionSideBarEntry').first();
        await card.locator('.panel-body').evaluate(body => body.insertAdjacentHTML('beforeend', `
            <div id="mission_missing_fixture" class="alert alert-danger">
                <div data-requirement-type="vehicles"><b>Missing vehicles:</b> 2 Firetrucks</div>
            </div>`));
        const body = page.locator('body');
        const sections = card.locator('.lssw-card-needs');
        await expect(sections).toBeVisible();
        await openView(page, 'settings');

        // Layout without redesign: the cards keep the game's look but group their needs.
        await areaSwitch(page, 'redesign').uncheck();
        await expect(body).not.toHaveClass(/lssw-mission-cards/u);
        await expect(body).toHaveClass(/lssw-card-sections/u);
        await page.getByRole('tab', { name: 'Missions' }).click();
        await expect(sections).toBeVisible();
        await expect(card.locator('[data-requirement-type="vehicles"]')).toBeHidden();
        await openView(page, 'settings');

        // Redesign without the card sections: restyled cards, native needs.
        await areaSwitch(page, 'redesign').check();
        await page.getByLabel('Collapsible needs and patients in the mission list', { exact: true }).uncheck();
        await expect(body).toHaveClass(/lssw-mission-cards/u);
        await expect(body).not.toHaveClass(/lssw-card-sections/u);
        await page.getByRole('tab', { name: 'Missions' }).click();
        await expect(sections).toHaveCount(0);
        await expect(card.locator('[data-requirement-type="vehicles"]')).toBeVisible();
        expect(harness.saved[`${origin}:option.missionCardSections`]).toBe(false);
        expect(harness.errors).toEqual([]);
        expect(harness.unexpected).toEqual([]);
    });

    test('the layout works without the redesign and the redesign without the layout', async ({ context, page }) => {
        const harness = await prepare(context, { bridge: true });
        const mission = await context.newPage();
        await Promise.all([page.goto(`${origin}/`), mission.goto(`${origin}/frame`)]);
        const frameBody = mission.frameLocator('iframe').locator('body');
        await expect(frameBody).toHaveClass(/lssw-mission/u);
        await openView(page, 'settings');

        await areaSwitch(page, 'redesign').uncheck();
        await expect(page.locator('.lssw-workspace')).toBeVisible();
        await expect(page.locator('body')).toHaveClass(/lssw-ui/u);
        await expect(page.locator('body')).not.toHaveClass(/lssw-tone|lssw-mission-cards|lssw-game-buttons/u);
        // The Custom layout stays, in the game's own colours.
        await expect(frameBody).toHaveClass(/(^|\s)lssw-mission(\s|$)/u);
        await expect(frameBody).toHaveAttribute('data-lssw-design', 'standard');
        // Options of an area that is off cannot be changed; an option building on one that is off says so.
        await expect(page.getByLabel('Restyle mission cards', { exact: true })).toBeDisabled();
        const facts = page.getByLabel('Show key details in the header', { exact: true });
        await expect(facts).toBeEnabled();
        await expect(facts).not.toHaveAttribute('aria-describedby');
        await expect(mission.frameLocator('iframe').locator('.lssw-scheduled-facts')).toBeVisible();
        expect(harness.saved[area('redesign')]).toBe(false);
        expect(harness.saved[area('layout')]).toBe(true);
        expect(harness.saved[`${origin}:ansichtsmodus`]).toBe('layout');

        await areaSwitch(page, 'redesign').check();
        await expect(frameBody).toHaveAttribute('data-lssw-design', 'custom');
        // The design only colours: the game's own design keeps the Custom layout and its additions.
        const design = page.getByRole('combobox', { name: 'Mission window design' });
        await design.selectOption('standard');
        await expect(frameBody).toHaveAttribute('data-lssw-design', 'standard');
        await expect(frameBody).toHaveClass(/(^|\s)lssw-mission(\s|$)/u);
        await design.selectOption('custom');
        await expect(frameBody).toHaveAttribute('data-lssw-design', 'custom');
        await areaSwitch(page, 'layout').uncheck();
        await expect(page.locator('.lssw-workspace')).toHaveCount(0);
        await expect(page.locator('body')).toHaveClass(/lssw-tone/u);
        // Without the layout the game's own arrangement shows, in the chosen design.
        await expect(mission.frameLocator('iframe').locator('.lssw-scheduled-facts')).toHaveCount(0);
        await expect(frameBody).not.toHaveClass(/(^|\s)lssw-mission(\s|$)/u);
        await expect(frameBody).toHaveClass(/lssw-mission-skin/u);
        await expect(areaSwitch(page, 'layout')).toBeFocused();
        expect(harness.saved[`${origin}:ansichtsmodus`]).toBe('appearance');

        // The map layout alone turns the sidebar off and keeps the rest of the layout area.
        await areaSwitch(page, 'layout').check();
        await expect(page.locator('.lssw-workspace')).toBeVisible();
        await page.getByLabel('Map layout with sidebar', { exact: true }).uncheck();
        await expect(page.locator('.lssw-workspace')).toHaveCount(0);
        await expect(mission.frameLocator('iframe').locator('.lssw-scheduled-facts')).toBeVisible();
        expect(harness.saved[`${origin}:option.mapLayout`]).toBe(false);
        expect(harness.errors).toEqual([]);
        expect(harness.unexpected).toEqual([]);
    });

    test('First Responder runs in the unstyled mission window while Features is on', async ({ context, page }) => {
        const harness = await prepare(context);
        harness.saved[area('redesign')] = false;
        harness.saved[`${origin}:option.missionWindow`] = 'standard';
        harness.saved[`${origin}:firstResponderVehicleTypes`] = [0, 1];
        await page.goto(`${origin}/missions/1?kind=own&vehicleTable&firstResponder=own`);
        const alarm = page.locator('.lssw-first-responder').getByRole('button', { name: 'FR dispatch', exact: true });
        await expect(alarm).toBeVisible();
        await expect(page.locator('body')).not.toHaveClass(/lssw-mission/u);
        await expect(page.locator('body')).toHaveClass(/lssw-ui/u);
        await alarm.click();
        expect(await page.evaluate(() => window.__firstResponderActions)).toEqual(['select:3', 'alarmNext']);
        expect(harness.errors).toEqual([]);
        expect(harness.unexpected).toEqual([]);
    });

    test('switching Features off removes First Responder, and Original view in the menu turns every area off',
        async ({ context, page }) => {
            const harness = await prepare(context);
            const mission = await context.newPage();
            await Promise.all([page.goto(`${origin}/`), mission.goto(`${origin}/missions/1?kind=own&vehicleTable&firstResponder=own`)]);
            await expect(mission.locator('.lssw-first-responder')).toBeVisible();
            await openView(page, 'settings');
            await areaSwitch(page, 'features').uncheck();
            await expect(mission.locator('.lssw-first-responder')).toHaveCount(0);
            await expect(mission.locator('body')).toHaveClass(/lssw-mission/u);
            await areaSwitch(page, 'features').check();
            await expect(mission.locator('.lssw-first-responder')).toBeVisible();

            await page.evaluate(() => window.__menuCommands.get('View · Original view')!());
            await expect(page.locator('.lssw-workspace')).toHaveCount(0);
            for (const name of ['redesign', 'layout', 'features']) await expect(areaSwitch(page, name)).not.toBeChecked();
            await expect(mission.locator('.lssw-first-responder')).toHaveCount(0);
            await expect(mission.locator('body')).not.toHaveClass(/lssw-mission|lssw-ui/u);
            await page.evaluate(() => window.__menuCommands.get('View · Map layout')!());
            await expect(page.locator('.lssw-workspace')).toBeVisible();
            for (const name of ['redesign', 'layout', 'features']) await expect(areaSwitch(page, name)).toBeChecked();
            expect(harness.errors).toEqual([]);
            expect(harness.unexpected).toEqual([]);
        });

    test('stored view modes keep their meaning until an area is chosen', async ({ context, page }) => {
        const harness = await prepare(context);
        harness.saved[`${origin}:ansichtsmodus`] = 'appearance';
        await page.goto(`${origin}/`);
        await expect(page.locator('body')).toHaveClass(/lssw-tone/u);
        await expect(page.locator('.lssw-workspace')).toHaveCount(0);
        await openView(page, 'settings');
        for (const name of ['redesign', 'layout', 'features']) await expect(areaSwitch(page, name)).toBeChecked();
        await expect(page.getByLabel('Map layout with sidebar', { exact: true })).not.toBeChecked();
        expect(harness.saved).not.toHaveProperty(area('redesign'));
        expect(harness.errors).toEqual([]);
    });

    test('an installer without area storage keeps the view modes and says how to get the areas', async ({ context, page }) => {
        const harness = await prepare(context, { bridge: true, beforeAreas: true });
        await page.goto(`${origin}/`);
        await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
        await openView(page, 'settings');
        await expect(page.getByRole('checkbox', { name: /^Use the /u })).toHaveCount(0);
        await expect(page.getByLabel('Map layout with sidebar', { exact: true })).toHaveCount(0);
        await expect(page.locator('#lssw-view-settings')).toContainText(
            'Update the installer to switch Redesign, Layout and Features separately.');
        await expect(page.getByRole('group', { name: 'First Responder' })).toBeVisible();
        await page.getByRole('button', { name: 'Restyle only', exact: true }).click();
        await expect(page.locator('.lssw-workspace')).toHaveCount(0);
        expect(harness.saved[`${origin}:ansichtsmodus`]).toBe('appearance');
        expect(harness.saved).not.toHaveProperty(area('layout'));
        expect(harness.errors).toEqual([]);
        expect(harness.unexpected).toEqual([]);
    });

    test('the Pages bridge stores area and option keys with simple values only', async ({ context, page }) => {
        const harness = await prepare(context, { bridge: true });
        await page.goto(`${origin}/`);
        await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
        const result = await page.evaluate(() => {
            const target = document.getElementById('lss-redesign-pages-runtime')!;
            function call(...args: unknown[]) {
                delete target.dataset.lsswReply;
                target.dispatchEvent(new CustomEvent('lssw-pages-request', { detail: JSON.stringify(args) }));
                return JSON.parse(target.dataset.lsswReply ?? 'null');
            }
            const scoped = (name: string) => `${location.origin}:${name}`;
            call('set', scoped('option.futureChoice'), 'sim');
            call('set', scoped('option.futureSwitch'), false);
            for (const value of [{ a: 1 }, ['x'], 3, 'Upper', 'x'.repeat(40), null]) call('set', scoped('option.badValue'), value);
            call('set', scoped('other.thing'), true);
            call('set', scoped('option.'), true);
            call('set', 'option.unscoped', true);
            call('set', 'https://other-game.test:option.elsewhere', true);
            return [call('get', scoped('option.futureChoice')), call('get', scoped('option.futureSwitch')),
                call('get', scoped('option.badValue'))];
        });
        expect(result).toEqual(['sim', false, null]);
        expect(Object.keys(harness.saved).filter(key => /option\.|other\.thing/u.test(key)).sort())
            .toEqual([`${origin}:option.futureChoice`, `${origin}:option.futureSwitch`]);
    });

    test('a schema 2 file without areas takes them from its view mode', async ({ context, page }) => {
        const harness = await prepare(context);
        harness.saved[area('redesign')] = true;
        await page.goto(`${origin}/`);
        await openView(page, 'settings');
        await page.locator('.lssw-settings-transfer input[type="file"]').setInputFiles({
            name: 'settings.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({
                format: 'lss-redesign-settings', schema: 2, edition: 'game.test', settings: { ansichtsmodus: 'off' },
            })),
        });
        await page.locator('.lssw-transfer-next').click();
        for (const name of ['redesign', 'layout', 'features']) expect(harness.saved[area(name)], name).toBe(false);
        await expect(page.locator('body')).not.toHaveClass(/lssw-tone/u);
        expect(harness.errors).toEqual([]);
    });

    test('with an installer without area storage, First Responder keeps to the restyled mission window',
        async ({ context, page }) => {
            const harness = await prepare(context, { bridge: true, beforeAreas: true });
            harness.saved[`${origin}:einsatzfensterOptik`] = false;
            await page.goto(`${origin}/missions/1?kind=own&vehicleTable&firstResponder=own`);
            await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
            await expect(page.locator('body')).not.toHaveClass(/lssw-mission/u);
            await expect(page.locator('.lssw-first-responder')).toHaveCount(0);
            expect(harness.errors).toEqual([]);
        });

    test('the Pages bridge caps the number of area and option keys per game address', async ({ context, page }) => {
        const harness = await prepare(context, { bridge: true });
        await page.goto(`${origin}/`);
        await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
        const kept = await page.evaluate(() => {
            const target = document.getElementById('lss-redesign-pages-runtime')!;
            function call(...args: unknown[]) {
                delete target.dataset.lsswReply;
                target.dispatchEvent(new CustomEvent('lssw-pages-request', { detail: JSON.stringify(args) }));
                return JSON.parse(target.dataset.lsswReply ?? 'null');
            }
            for (let index = 0; index < 100; index++) call('set', `${location.origin}:option.spam${index}`, true);
            // A known key can still change once the cap is reached.
            call('set', `${location.origin}:option.spam0`, false);
            return call('get', `${location.origin}:option.spam0`);
        });
        expect(kept).toBe(false);
        const stored = Object.keys(harness.saved).filter(key => key.startsWith(`${origin}:option.spam`));
        expect(stored.length).toBeLessThanOrEqual(64);
        expect(harness.saved[`${origin}:option.spam99`]).toBeUndefined();
    });

    for (const theme of ['light', 'dark']) {
        test(`axe: settings areas with an area off, ${theme}`, async ({ context, page }) => {
            const harness = await prepare(context);
            harness.saved[`${origin}:changelogVersion`] = version;
            harness.saved[area('redesign')] = false;
            await page.goto(`${origin}/?theme=${theme}`);
            await openView(page, 'settings');
            await expect(page.locator('.lssw-option-note:not([hidden])').first()).toBeVisible();
            const results = await new AxeBuilder({ page }).include('#lssw-view-settings')
                .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
            expect(results.violations).toEqual([]);
            expect(harness.errors).toEqual([]);
        });
    }
});

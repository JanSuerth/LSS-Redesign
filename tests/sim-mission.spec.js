import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';
import { openView, prepare } from './harness.js';

// SimModus mission window (issue #131): the choice, the exclusive mount, the tabs and the way back.
const origin = 'https://game.test';
const flags = 'unitTables&vehicleTable&aaoGrid&gameFrame&distance&vehicleNeeds&patients&shared';
const missionUrl = (theme = 'light', lang = 'de', host = origin, extra = '') =>
    `${host}/missions/1?kind=own&lang=${lang}&theme=${theme}&${flags}${extra}`;
const choose = (page, value) => page.evaluate(value => GM_setValue(`${location.origin}:einsatzfensterModus`, value), value);
const nativeMarkup = page => page.locator('#iframe-inside-container').evaluate(node => node.innerHTML);
const activeTab = page => page.locator('#lssw-sim .lssw-sim-tabs [aria-selected="true"]');
const simTabs = shell => shell.locator('.lssw-sim-tabs').getByRole('tab');
// Visible text only: a hidden request-to-speak badge is not part of a tab's name.
const visibleText = { useInnerText: true };

test('SimModus takes the game nodes into its frame and gives them back unchanged', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    harness.saved[`${origin}:ansichtsmodus`] = 'off';
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(missionUrl());
    const body = page.locator('body');
    await expect(body).not.toHaveClass(/lssw-/u);
    const original = await nativeMarkup(page);

    await page.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'layout'));
    await expect(body).toHaveClass(/(^|\s)lssw-sim(\s|$)/u);
    await expect(body).not.toHaveClass(/lssw-mission/u);
    const shell = page.locator('#lssw-sim');
    await expect(shell).toHaveAttribute('aria-label', 'SimModus-Einsatzfenster');
    // The mission data on the side, the progress on top, the lists in tabs.
    await expect(shell.locator('.lssw-sim-side #missionH1')).toHaveText('Übung im Gerätehaus');
    await expect(shell.locator('.lssw-sim-side #missing_text')).toBeVisible();
    await expect(shell.locator('.lssw-sim-side #tooltip-affected_people')).toBeVisible();
    await expect(shell.locator('.lssw-sim-side #amount_of_people')).toBeVisible();
    await expect(shell.locator('.lssw-sim-top #mission_bar_1')).toBeVisible();
    await expect(simTabs(shell)).toHaveText(['Im Einsatz\n7\nSprechwunsch', 'Fahrzeuge', 'Patienten\n3', 'Maßnahmen', 'Dokumentation\n1'], visibleText);
    await expect(activeTab(page)).toHaveText('Fahrzeuge');
    await expect(shell.locator('#lssw-sim-panel-vehicles #mission-form')).toBeVisible();
    await expect(shell.locator('#lssw-sim-panel-vehicles #mission-aao-group')).toBeVisible();
    await expect(shell.locator('#lssw-sim-panel-units #mission_vehicle_driving')).toBeHidden();
    await expect(page.locator('#col_left > *, #col_right > *')).toHaveCount(0);
    // The game's own dispatch bar stays where it is.
    await expect(page.locator('#container_navbar_alarm #lssw-sim, #lssw-sim #container_navbar_alarm')).toHaveCount(0);

    await page.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
    await expect(body).not.toHaveClass(/lssw-/u);
    expect(await nativeMarkup(page)).toBe(original);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

test('tabs follow the keyboard, keep their choice and show live counts', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(missionUrl('light', 'de', origin, '&speak'));
    const shell = page.locator('#lssw-sim');
    const units = shell.getByRole('tab', { name: /Im Einsatz/u });
    // A request to speak marks the Assigned tab; the counts stay plain numbers.
    await expect(units).toHaveAttribute('data-alert', '');
    await expect(units.locator('.lssw-sim-speak')).toHaveText('Sprechwunsch');

    await activeTab(page).focus();
    await page.keyboard.press('ArrowRight');
    await expect(activeTab(page)).toHaveText('Patienten3');
    await expect(activeTab(page)).toBeFocused();
    await expect(shell.locator('#lssw-sim-panel-patients .mission_patient')).toHaveCount(3);
    await page.keyboard.press('End');
    await expect(activeTab(page)).toHaveText('Dokumentation1');
    await expect(shell.locator('#lssw-sim-panel-log #new_mission_reply')).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(activeTab(page)).toHaveText(/^Im Einsatz/u);
    await expect(shell.locator('#lssw-sim-panel-units #mission_vehicle_at_mission')).toBeVisible();
    await expect(shell.locator('#lssw-sim-panel-vehicles')).toBeHidden();
    await expect(page.locator('#lssw-sim .lssw-sim-tab[tabindex="0"]')).toHaveCount(1);

    // The side summary opens the patients tab.
    await shell.getByRole('button', { name: 'Zum Tab Patienten' }).click();
    await expect(activeTab(page)).toHaveText('Patienten3');
    await expect(shell.locator('.lssw-sim-patients')).toContainText('3 Patienten');

    // Selecting a vehicle counts on the Vehicles tab; the game's own counter keeps working.
    await shell.getByRole('tab', { name: /^Fahrzeuge/u }).click();
    await shell.locator('#mission-form input.vehicle_checkbox').first().check();
    await expect(shell.getByRole('tab', { name: /^Fahrzeuge/u }).locator('.lssw-sim-count')).toHaveText('1');
    await expect(page.locator('#vehicle_amount')).toHaveText('1');

    // The choice lasts for this browser tab.
    await shell.getByRole('tab', { name: /^Dokumentation/u }).click();
    await page.reload();
    await expect(activeTab(page)).toHaveText('Dokumentation1');
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    expect(harness.errors).toEqual([]);
});

test('the AAO folds away with the same choice as the standard window', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(missionUrl());
    const toggle = page.getByRole('button', { name: 'AAO' });
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#mission-aao-group')).toBeVisible();
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#mission-aao-group')).toBeHidden();
    expect(await page.evaluate(() => localStorage.getItem('lssw-aao-collapsed'))).toBe('1');
    await toggle.click();
    // No AAO button is cut off: each stays inside the tab.
    const panel = await page.locator('#lssw-sim-panel-vehicles').boundingBox();
    for (const box of await page.locator('#mission_aao_no_category .btn').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().right))) {
        expect(box).toBeLessThanOrEqual(panel.x + panel.width + 1);
    }
    expect(harness.errors).toEqual([]);
});

test('a planned mission shows its countdown and facts with the mission data', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(`${origin}/missions/1?lang=en&theme=light&unitTables`);
    const facts = page.locator('#lssw-sim .lssw-sim-side .lssw-sim-facts');
    await expect(facts).toContainText('Starts in');
    await expect(facts).toContainText('Duration: 30 minutes');
    const countdown = facts.locator('#mission_countdown_start_in_sample');
    const first = Number(await countdown.textContent());
    await expect.poll(async () => Number(await countdown.textContent())).toBeLessThan(first);
    // No text of the game stays behind in the emptied column.
    expect(await page.locator('#col_left').evaluate(node => node.textContent.trim())).toBe('');
    expect(harness.errors).toEqual([]);
});

test('the back button and the menu switch windows and keep the native state', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(missionUrl());
    const body = page.locator('body');
    const vehicle = page.locator('#mission-form input.vehicle_checkbox').first();
    await vehicle.check();
    const comments = () => page.evaluate(() => {
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_COMMENT);
        let count = 0;
        while (walker.nextNode()) count += 1;
        return count;
    });
    for (let round = 0; round < 2; round += 1) {
        await choose(page, 'standard');
        await expect(body).toHaveClass(/(^|\s)lssw-mission(\s|$)/u);
        await expect(page.locator('#lssw-sim')).toHaveCount(0);
        await expect(page.locator('.lssw-briefing')).toHaveCount(1);
        await expect(vehicle).toBeChecked();
        await choose(page, 'sim');
        await expect(body).not.toHaveClass(/lssw-mission/u);
        await expect(page.locator('#lssw-sim #mission-form')).toHaveCount(1);
        await expect(page.locator('.lssw-briefing, .lssw-pane-units, #lssw-distance-panel')).toHaveCount(0);
        await expect(vehicle).toBeChecked();
        await expect(page.locator('#vehicle_amount')).toHaveText('1');
    }
    const settled = await comments();
    await choose(page, 'standard');
    await choose(page, 'sim');
    await expect(page.locator('#lssw-sim')).toHaveCount(1);
    expect(await comments()).toBe(settled);

    await page.getByRole('button', { name: 'Standardfenster' }).click();
    await expect(body).toHaveClass(/(^|\s)lssw-mission(\s|$)/u);
    await expect(page.locator('#missionH1')).toBeFocused();
    expect(harness.saved[`${origin}:einsatzfensterModus`]).toBe('standard');
    // Without mission styling, neither window runs.
    await choose(page, 'sim');
    await page.evaluate(() => GM_setValue(`${location.origin}:einsatzfensterOptik`, false));
    await expect(body).not.toHaveClass(/lssw-sim|lssw-mission/u);
    await expect(page.locator('#lssw-sim')).toHaveCount(0);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    expect(harness.errors).toEqual([]);
});

test('First Responder stays in the game\'s dispatch bar in SimModus', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(`${origin}/missions/1?kind=own&lang=en&vehicleTable&firstResponder=own`);
    await expect(page.locator('#lssw-sim')).toHaveCount(1);
    expect(harness.errors).toEqual([]);
    const actions = page.locator('#container_navbar_alarm > .lssw-first-responder');
    await expect(actions.getByRole('button')).toHaveCount(2);
    await expect(actions).toBeVisible();
    await choose(page, 'standard');
    await expect(page.locator('#container_navbar_alarm > .lssw-first-responder')).toHaveCount(1);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    expect(harness.errors).toEqual([]);
});

test('the top bar names the creation time, state and number', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(missionUrl('light', 'de', origin, '&missionMeta'));
    const meta = page.locator('#lssw-sim .lssw-sim-meta');
    await expect(meta.locator('.lssw-sim-created')).toHaveText('Einsatz eingegangen: 06. Dezember, 20:59 Uhr');
    await expect(meta.locator('.lssw-sim-state')).toHaveText('Bedarf offen');
    await expect(meta.locator('.lssw-sim-state')).toHaveAttribute('title', 'In Bearbeitung, nicht alle Anforderungen erfüllt');
    await expect(meta.locator('.lssw-sim-number')).toHaveText('#1');
    expect(harness.errors).toEqual([]);
});

test('the suggestion ticks free vehicles for the open needs and never dispatches', async ({ context, page }) => {
    const host = 'https://www.leitstellenspiel.de';
    const harness = await prepare(context, { gameOrigin: host });
    harness.saved[`${host}:einsatzfensterModus`] = 'sim';
    // The needs fixture's vehicle list, whose checkboxes carry vehicle types.
    await page.goto(`${host}/missions/1?kind=own&lang=de&theme=light&gameFrame&vehicleNeeds`);
    const panel = page.locator('#lssw-sim-panel-vehicles');
    await panel.getByRole('button', { name: 'Vorschlag' }).click();
    // Drehleiter, ELW 2 and 2 ELW 1 from the game's needs text, nearest vehicle of each type first.
    await expect(panel.getByRole('status')).toHaveText('4 Fahrzeuge ausgewählt');
    await expect(panel.locator('input.vehicle_checkbox:checked')).toHaveCount(4);
    await expect(page.locator('#vehicle_amount')).toHaveText('4');
    await expect(page.locator('#lssw-sim-tab-vehicles .lssw-sim-count')).toHaveText('4');
    // A second press finds the needs covered and selects nothing more.
    await panel.getByRole('button', { name: 'Vorschlag' }).click();
    await expect(panel.getByRole('status')).toHaveText('0 Fahrzeuge ausgewählt');
    await panel.getByRole('button', { name: 'Auswahl aufheben' }).click();
    await expect(panel.locator('input.vehicle_checkbox:checked')).toHaveCount(0);
    // Script clicks do nothing: only the player's own press selects.
    await panel.getByRole('button', { name: 'Vorschlag' }).evaluate(button => button.click());
    await expect(panel.locator('input.vehicle_checkbox:checked')).toHaveCount(0);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    expect(harness.errors).toEqual([]);
});

// The Dutch and US maps of vehicle types: the fixture names 2 fire engines, and its list holds one of them.
for (const [host, lang, button, status] of [
    ['https://www.meldkamerspel.com', 'nl', 'Voorstel', '1 voertuig geselecteerd'],
    ['https://www.missionchief.com', 'en', 'Suggest', '1 vehicle selected'],
]) {
    test(`the suggestion uses the vehicle types of ${new URL(host).hostname}`, async ({ context, page }) => {
        const harness = await prepare(context, { gameOrigin: host });
        harness.saved[`${host}:einsatzfensterModus`] = 'sim';
        await page.goto(`${host}/missions/1?kind=own&lang=${lang}&theme=light&gameFrame&vehicleNeeds&parity`);
        const panel = page.locator('#lssw-sim-panel-vehicles');
        await panel.getByRole('button', { name: button, exact: true }).click();
        await expect(panel.getByRole('status')).toHaveText(status);
        await expect(panel.locator('input.vehicle_checkbox:checked')).toHaveAttribute('vehicle_type_id', '1');
        expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
        expect(harness.errors).toEqual([]);
    });
}

test('the US suggestion proposes patrol cars and supervisors by their exact types', async ({ context, page }) => {
    const host = 'https://www.missionchief.com';
    const harness = await prepare(context, { gameOrigin: host });
    harness.saved[`${host}:einsatzfensterModus`] = 'sim';
    await page.goto(`${host}/missions/1?kind=own&lang=en&theme=light&gameFrame&vehicleNeeds&parity`);
    // The game's text as on a live US mission; types 10 and 47 as read from the game's vehicle pages.
    await page.evaluate(() => {
        document.querySelector('#missing_text [data-requirement-type="vehicles"]').innerHTML =
            '<b>Missing Vehicles:</b> 1 Patrol car, 1 Police Supervisor / Sheriff';
        const boxes = document.querySelectorAll('#mission-form input.vehicle_checkbox');
        boxes[2].setAttribute('vehicle_type_id', '47');
        boxes[4].setAttribute('vehicle_type_id', '10');
    });
    const panel = page.locator('#lssw-sim-panel-vehicles');
    await panel.getByRole('button', { name: 'Suggest', exact: true }).click();
    await expect(panel.getByRole('status')).toHaveText('2 vehicles selected');
    expect(await panel.locator('input.vehicle_checkbox:checked').evaluateAll(nodes => nodes.map(node => node.getAttribute('vehicle_type_id'))))
        .toEqual(['47', '10']);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    expect(harness.errors).toEqual([]);
});

test('the log answers an author and keeps reply templates per game address', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(missionUrl());
    await page.locator('#lssw-sim-tab-log').click();
    const panel = page.locator('#lssw-sim-panel-log');
    const field = panel.locator('#mission_reply_content');
    await panel.getByRole('button', { name: 'Antwort an Coordinator' }).click();
    await expect(field).toHaveValue('@Coordinator ');
    await expect(field).toBeFocused();

    await expect(panel.getByText('Noch keine Vorlagen.', { exact: false })).toBeVisible();
    await field.fill('RTW auf Anfahrt');
    await panel.getByRole('button', { name: 'Als Vorlage speichern' }).click();
    await expect.poll(() => harness.saved[`${origin}:einsatzVorlagen`]).toEqual(['RTW auf Anfahrt']);
    await field.fill('@Coordinator');
    await panel.getByRole('button', { name: 'RTW auf Anfahrt', exact: true }).click();
    await expect(field).toHaveValue('@Coordinator RTW auf Anfahrt');
    await panel.getByRole('button', { name: 'Vorlage „RTW auf Anfahrt“ löschen' }).click();
    await expect.poll(() => harness.saved[`${origin}:einsatzVorlagen`]).toEqual([]);
    await expect(panel.getByRole('button', { name: 'Als Vorlage speichern' })).toBeFocused();
    // Leaving the window removes the helpers from the game's replies.
    await choose(page, 'standard');
    await expect(page.locator('.lssw-sim-reply-to, .lssw-sim-templates')).toHaveCount(0);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    expect(harness.errors).toEqual([]);
});

test('the actions tab holds the distance limits and content of other scripts', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(missionUrl('light', 'de', origin, '&extraContent'));
    // The game's notice stays in sight above the tabs.
    await expect(page.locator('#lssw-sim .lssw-sim-messages > .fixture-speak')).toBeVisible();
    await page.locator('#lssw-sim-tab-actions').click();
    const panel = page.locator('#lssw-sim-panel-actions');
    await expect(panel.locator('#group_max_distance').first()).toBeAttached();
    await panel.getByText('Weitere Inhalte des Spiels').click();
    await expect(panel.locator('.fixture-extra')).toBeVisible();
    await choose(page, 'standard');
    await expect(page.locator('#iframe-inside-container > .fixture-extra')).toHaveCount(1);
    expect(harness.errors).toEqual([]);
});

test('an unknown saved value falls back to the standard window', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    harness.saved[`${origin}:einsatzfensterModus`] = 'classic';
    await page.goto(missionUrl());
    await expect(page.locator('body')).toHaveClass(/(^|\s)lssw-mission(\s|$)/u);
    await expect(page.locator('#lssw-sim')).toHaveCount(0);
    expect(harness.errors).toEqual([]);
});

// The editions the issue names, on their own addresses: German, Dutch and US English texts, and the special-rights
// switch of the Dutch and US games, which stays inside the dispatch form so that it is still sent.
for (const [host, lang, tabs, region] of [
    ['https://www.leitstellenspiel.de', 'de', ['Im Einsatz\n7\nSprechwunsch', 'Fahrzeuge', 'Patienten\n3', 'Maßnahmen', 'Dokumentation\n1'], 'SimModus-Einsatzfenster'],
    ['https://www.meldkamerspel.com', 'nl', ['Ingezet\n7\nSpraakaanvraag', 'Voertuigen', 'Patiënten\n3', 'Maatregelen', 'Logboek\n1'], 'SimModus-inzetvenster'],
    ['https://www.missionchief.com', 'en', ['Assigned\n7\nRequest to speak', 'Vehicles', 'Patients\n3', 'Actions', 'Log\n1'], 'Sim mode mission window'],
]) {
    test(`SimModus on ${new URL(host).hostname}`, async ({ context, page }) => {
        const harness = await prepare(context, { gameOrigin: host });
        harness.saved[`${host}:einsatzfensterModus`] = 'sim';
        await page.goto(missionUrl('light', lang, host, lang === 'de' ? '' : '&specialRights'));
        const shell = page.getByRole('region', { name: region });
        await expect(simTabs(shell)).toHaveText(tabs, visibleText);
        if (lang !== 'de') {
            await expect(shell.locator('#mission-form #sonderrechte_switch #sonderrechte')).toHaveCount(1);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
        expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
        expect(harness.errors).toEqual([]);
        expect(harness.unexpected).toEqual([]);
    });
}

test.describe('view menu', () => {
    test.use({ locale: 'en-US' });

    test('the mission window choice is saved per game address', async ({ context, page }) => {
        const harness = await prepare(context, { bridge: true });
        await page.goto(`${origin}/`);
        await openView(page, 'settings');
        const group = page.getByRole('group', { name: 'Mission windows' });
        const select = group.getByRole('combobox', { name: 'Mission window view' });
        await expect(select).toHaveValue('standard');
        await expect(select.locator('option')).toHaveText(['Standard', 'Sim mode']);
        await select.selectOption('sim');
        await expect.poll(() => harness.saved[`${origin}:einsatzfensterModus`]).toBe('sim');
        expect(harness.saved['https://other-game.test:einsatzfensterModus']).toBeUndefined();
        // Key details and the collapsible requirements belong to the standard window.
        await expect(group.getByRole('checkbox', { name: 'Show key details in the header' })).toBeDisabled();
        await expect(group.getByRole('checkbox', { name: 'Restyle mission windows' })).toBeEnabled();
        await group.getByRole('checkbox', { name: 'Restyle mission windows' }).uncheck();
        await expect(select).toBeDisabled();
        await group.getByRole('checkbox', { name: 'Restyle mission windows' }).check();
        await select.selectOption('standard');
        await expect(group.getByRole('checkbox', { name: 'Show key details in the header' })).toBeEnabled();
        expect(harness.errors).toEqual([]);
        expect(harness.unexpected).toEqual([]);
    });

    test('an installer that cannot store the choice shows no select and keeps the standard window', async ({ context, page }) => {
        const harness = await prepare(context, { bridge: true, beforeMissionLayout: true });
        harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
        await page.goto(`${origin}/`);
        await openView(page, 'settings');
        await expect(page.getByRole('group', { name: 'Mission windows' })).toBeVisible();
        await expect(page.getByRole('combobox', { name: 'Mission window view' })).toHaveCount(0);
        await page.goto(missionUrl());
        await expect(page.locator('body')).toHaveClass(/(^|\s)lssw-mission(\s|$)/u);
        await expect(page.locator('#lssw-sim')).toHaveCount(0);
        expect(harness.errors).toEqual([]);
    });
});

test('below 1000 px the mission data folds above the tabs', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.setViewportSize({ width: 900, height: 800 });
    await page.goto(missionUrl());
    const toggle = page.getByRole('button', { name: 'Einsatzdaten' });
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('#lssw-sim .lssw-sim-side #missionH1')).toBeHidden();
    await expect(page.locator('#lssw-sim .lssw-sim-tabs')).toBeVisible();
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(toggle).toBeHidden();
    await expect(page.locator('#lssw-sim .lssw-sim-side #missionH1')).toBeVisible();
    expect(harness.errors).toEqual([]);
});

for (const theme of ['light', 'dark']) {
    for (const width of [900, 1280]) {
        test(`axe: SimModus window, ${theme}, ${width} px`, async ({ context, page }) => {
            const harness = await prepare(context);
            harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
            await page.setViewportSize({ width, height: 800 });
            await page.goto(missionUrl(theme, 'de', origin, '&speak&missionMeta&extraContent'));
            const shell = page.locator('#lssw-sim');
            await expect(shell).toBeVisible();
            for (const name of ['Im Einsatz', 'Fahrzeuge', 'Patienten', 'Maßnahmen', 'Dokumentation']) {
                await shell.getByRole('tab', { name: new RegExp(`^${name}`, 'u') }).click();
                // Only our own frame is checked: the game's markup inside it is the game's.
                const results = await new AxeBuilder({ page }).include('#lssw-sim')
                    .exclude('#lssw-sim [role="tabpanel"] > :not(.lssw-sim-tool-row, .lssw-sim-templates, .lssw-sim-aao-toggle, .lssw-sim-more)')
                    .exclude('#lssw-sim .lssw-sim-more > :not(summary)').exclude('#lssw-sim .lssw-sim-side .lssw-sim-section > :not(h2, .lssw-sim-patients)')
                    .exclude('#lssw-sim .lssw-sim-progress')
                    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
                expect(results.violations).toEqual([]);
            }
            const box = await shell.boundingBox();
            expect(box.x + box.width).toBeLessThanOrEqual(width);
            expect(harness.errors).toEqual([]);
        });
    }
}

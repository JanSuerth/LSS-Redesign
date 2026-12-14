import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page } from '@playwright/test';
import { openView, prepare } from './harness.ts';

// SimModus mission window (issue #131): our own window over the game's hidden one. It reads the game's page, and
// each press of a player proxies exactly one native control.
const origin = 'https://game.test';
const flags = 'unitTables&vehicleTable&aaoGrid&gameFrame&distance&vehicleNeeds&patients&shared';
const missionUrl = (theme = 'light', lang = 'de', host = origin, extra = '') =>
    `${host}/missions/1?kind=own&lang=${lang}&theme=${theme}&${flags}${extra}`;
const choose = (page: Page, value: string) => page.evaluate(value => GM_setValue(`${location.origin}:option.missionWindow`, value), value);
// The game's live countdowns keep ticking between two reads, so their times are left out of the comparison.
const nativeMarkup = (page: Page) => page.locator('#iframe-inside-container')
    .evaluate(node => node.innerHTML.replace(/\b\d{2}:\d{2}:\d{2}\b/gu, '--:--:--'));
const activeTab = (page: Page) => page.locator('#lssw-sim [role="tab"][aria-selected="true"]');
const nativeActions = (page: Page) => page.evaluate(() => window.__nativeActions ?? 0);

test('SimModus draws its own window over the hidden game window and leaves it unchanged', async ({ context, page }) => {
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
    const shell = page.getByRole('region', { name: 'SimModus-Einsatzfenster' });
    await expect(shell).toBeVisible();
    // The game's window stays in the page, hidden, with its controls and counters.
    await expect(page.locator('#missionH1')).toBeHidden();
    await expect(page.locator('#mission-form')).toBeAttached();
    await expect(shell).toContainText('Übung im Gerätehaus');
    await expect(shell.getByRole('tab')).toHaveText([/^Im Einsatz/u, 'Fahrzeuge8', /^Patienten/u, /^Maßnahmen/u, /^Dokumentation/u]);
    // As in the mockup, the Vehicles tab counts the free vehicles the game loaded.
    await expect(activeTab(page)).toHaveText('Fahrzeuge8');
    await expect(activeTab(page).locator('[title="freie Fahrzeuge geladen"]')).toHaveText('8');

    await page.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
    await expect(body).not.toHaveClass(/lssw-/u);
    await expect(page.locator('#lssw-sim')).toHaveCount(0);
    expect(await nativeMarkup(page)).toBe(original);
    expect(await nativeActions(page)).toBe(0);
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

test('SimModus is a layout choice, and its suggestion and templates are features that can be off', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    harness.saved[`${origin}:area.redesign`] = false;
    harness.saved[`${origin}:option.vehicleSuggestion`] = false;
    harness.saved[`${origin}:option.replyTemplates`] = false;
    await page.goto(missionUrl());
    const shell = page.getByRole('region', { name: 'SimModus-Einsatzfenster' });
    await expect(shell).toBeVisible();
    await expect(page.locator('body')).not.toHaveClass(/lssw-mission/u);
    const suggest = page.locator('#lssw-sim .sm-actbar > button', { hasText: 'Vorschlag' });
    const templates = page.locator('#lssw-sim .sm-cr > button', { hasText: 'Vorlagen' });
    await expect(suggest).toHaveCount(0);
    await expect(templates).toHaveCount(0);
    // Turning a feature on builds the window again with it.
    await page.evaluate(() => GM_setValue(`${location.origin}:option.vehicleSuggestion`, true));
    await expect(suggest).toHaveCount(1);
    await expect(templates).toHaveCount(0);
    await page.evaluate(() => GM_setValue(`${location.origin}:option.replyTemplates`, true));
    await expect(templates).toHaveCount(1);
    // Without the Features area both stay out.
    await page.evaluate(() => GM_setValue(`${location.origin}:area.features`, false));
    await expect(suggest).toHaveCount(0);
    await expect(templates).toHaveCount(0);
    await expect(shell).toBeVisible();
    expect(await nativeActions(page)).toBe(0);
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

// Layout (arrangement) and design (colours) are separate choices (issues #132, #143): every layout takes every design.
for (const layout of ['standard', 'custom', 'sim']) {
    for (const design of ['standard', 'custom', 'sim']) {
        test(`the ${layout} layout takes the ${design} design`, async ({ context, page }) => {
            const harness = await prepare(context, { bridge: true });
            harness.saved[`${origin}:option.missionWindow`] = layout;
            harness.saved[`${origin}:option.missionDesign`] = design;
            await page.goto(missionUrl());
            const body = page.locator('body');
            const original = layout === 'standard' && design === 'standard';
            await expect(page.locator('#lssw-sim')).toHaveCount(layout === 'sim' ? 1 : 0);
            await expect(body).toHaveClass(layout === 'custom' ? /(^|\s)lssw-mission(\s|$)/u : /^(?!.*(^|\s)lssw-mission(\s|$))/u);
            await expect(body).toHaveClass(layout === 'standard' && !original ? /lssw-mission-skin/u : /^(?!.*lssw-mission-skin)/u);
            if (original) await expect(body).not.toHaveAttribute('data-lssw-design');
            else await expect(body).toHaveAttribute('data-lssw-design', design);
            // The game's own arrangement keeps every native control in place.
            if (layout === 'standard') await expect(page.locator('#mission-form')).toBeVisible();
            expect(await nativeActions(page)).toBe(0);
            expect(harness.errors).toEqual([]);
            expect(harness.unexpected).toEqual([]);
        });
    }
}

test('each design brings its own colours to every layout, and the game\'s design is the game\'s look', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    const design = (value: string) => page.evaluate(value => GM_setValue(`${location.origin}:option.missionDesign`, value), value);
    const backgroundOf = (selector: string) => page.locator(selector).first().evaluate(node => getComputedStyle(node).backgroundColor);
    const colourOf = (selector: string) => page.locator(selector).first().evaluate(node => getComputedStyle(node).color);
    harness.saved[`${origin}:option.missionWindow`] = 'sim';
    await page.goto(missionUrl());
    // Until chosen, the design keeps what the window showed before: SimDispatcher for the SimModus window.
    await expect(page.locator('body')).toHaveAttribute('data-lssw-design', 'sim');
    expect(await page.locator('#lssw-sim').evaluate(node => getComputedStyle(node).fontFamily)).toContain('Noto Sans');
    const simSurface = await backgroundOf('#lssw-sim');
    // The SimModus window in the game's colours and font, and in LSS-Redesign's palette.
    await design('standard');
    await expect.poll(() => colourOf('#lssw-sim')).toBe('rgb(51, 51, 51)');
    expect(await page.locator('#lssw-sim').evaluate(node => getComputedStyle(node).fontFamily)).not.toContain('Noto Sans');
    await design('custom');
    await expect.poll(() => colourOf('#lssw-sim')).toBe('rgb(32, 44, 60)');

    // The Custom layout in the SimModus colours, and in the game's colours.
    await choose(page, 'custom');
    await design('sim');
    await expect.poll(() => backgroundOf('.mission_header_info')).toBe(simSurface);
    await design('standard');
    await expect.poll(() => backgroundOf('.mission_header_info')).toBe('rgb(255, 255, 255)');
    expect(await colourOf('.mission_header_info')).toBe('rgb(51, 51, 51)');

    // The game's own arrangement in the SimModus colours: the panels change colour, the game's own design does not.
    await choose(page, 'standard');
    await design('sim');
    await expect.poll(() => backgroundOf('.mission_header_info')).toBe(simSurface);
    await design('standard');
    await expect(page.locator('body')).not.toHaveAttribute('data-lssw-design');
    await expect.poll(() => backgroundOf('.mission_header_info')).not.toBe(simSurface);

    // The SimModus window in the game's design takes the game's dark surface in its dark theme.
    await choose(page, 'sim');
    await page.goto(missionUrl('dark'));
    await expect.poll(() => backgroundOf('#lssw-sim')).toBe('rgb(80, 80, 80)');
    expect(await nativeActions(page)).toBe(0);
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

// Contrast of the designs other than the game's own, which keeps the game's colours and contrast as the game shows them.
for (const theme of ['light', 'dark']) {
    for (const [layout, design] of [['standard', 'custom'], ['standard', 'sim'], ['custom', 'sim'], ['sim', 'custom']]) {
        test(`axe: the ${layout} layout in the ${design} design, ${theme}`, async ({ context, page }) => {
            const harness = await prepare(context, { bridge: true });
            harness.saved[`${origin}:option.missionWindow`] = layout;
            harness.saved[`${origin}:option.missionDesign`] = design;
            await page.goto(missionUrl(theme));
            await expect(page.locator('body')).toHaveAttribute('data-lssw-design', design);
            const results = await new AxeBuilder({ page }).include(layout === 'sim' ? '#lssw-sim' : '#iframe-inside-container')
                .withRules(['color-contrast']).analyze();
            expect(results.violations).toEqual([]);
            expect(harness.errors).toEqual([]);
        });
    }
}

test('the assigned vehicles come from the game tables, with requests to speak first', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(missionUrl('light', 'de', origin, '&speak'));
    const units = page.locator('#lssw-sim-tab-units');
    // A request to speak makes the tab blink while another tab is open.
    await expect(units).toHaveAttribute('data-alarm', '');
    await expect(units).toContainText('× 5');
    await units.click();
    await expect(units).not.toHaveAttribute('data-alarm', '');
    const panel = page.locator('#lssw-sim-panel-units');
    await expect(panel.getByRole('button', { name: 'Sprechwunsch bearbeiten' }).first()).toBeVisible();
    await expect(panel).toContainText('3 anfahrend · 2 vor Ort');
    await expect(panel).toContainText('Florian Sampletown 80-18-03');
    // The arrival counts down with the game's cell.
    const eta = panel.locator('.sm-an').first();
    const first = await eta.textContent();
    await expect.poll(() => eta.textContent()).not.toBe(first);
    expect(await nativeActions(page)).toBe(0);
    expect(harness.errors).toEqual([]);
});

test('the game\'s message after a dispatch shows for a moment under the top bar', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(missionUrl());
    const note = page.locator('#lssw-sim .sm-note');
    await expect(note).not.toHaveAttribute('data-tone');
    await expect(page.locator('#lssw-sim .sm-pw')).toBeVisible();
    // As in the live game: the answer lands in #infoBox, a slot the window hides.
    const flash = (kind: string, text: string) => page.evaluate(([kind, text]) => {
        const container = document.getElementById('iframe-inside-container')!;
        let box = document.getElementById('infoBox');
        if (!box) {
            box = document.createElement('div');
            box.id = 'infoBox';
            container.prepend(box);
        }
        box.insertAdjacentHTML('beforeend', `<div class="alert fade in alert-${kind}"><button class="close" data-dismiss="alert">×</button>${text}</div>`);
    }, [kind, text]);
    await flash('success', 'Löschfahrzeug 1 wurde erfolgreich informiert.');
    await expect(note).toHaveAttribute('data-tone', 'g');
    await expect(note.locator('[aria-live="polite"]')).toHaveText('Löschfahrzeug 1 wurde erfolgreich informiert.');
    await expect(note.getByRole('link')).toHaveCount(0);
    // The strip spans the window under the top bar; the navigation and progress stay free.
    await expect(page.locator('#lssw-sim .sm-pw')).toBeVisible();
    const [strip, bar, shell] = await Promise.all(['#lssw-sim .sm-note', '#lssw-sim .sm-top', '#lssw-sim'].map(selector => page.locator(selector).boundingBox()));
    expect(Math.abs(strip!.width - shell!.width)).toBeLessThanOrEqual(1);
    expect(Math.abs(strip!.y - (bar!.y + bar!.height))).toBeLessThanOrEqual(1);
    // A shortened message shows in full while the keyboard is on the strip.
    const longText = 'Langer Text '.repeat(60);
    await flash('success', longText);
    const message = note.locator('.sm-note-t');
    // The native slot is read on a later frame. Measure the replacement, not the previous one-line notice.
    await expect(message).toHaveText(longText.trim());
    const clamped = await message.evaluate(node => node.clientHeight);
    await note.getByRole('button', { name: 'Meldung schließen' }).focus();
    expect(await message.evaluate(node => node.clientHeight)).toBeGreaterThan(clamped);
    expect(await message.evaluate(node => node.scrollHeight - node.clientHeight)).toBeLessThanOrEqual(1);
    for (const theme of ['light', 'dark']) {
        await page.evaluate(theme => document.body.classList.toggle('dark', theme === 'dark'), theme);
        const scan = await new AxeBuilder({ page }).include('#lssw-sim .sm-note').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
        expect(scan.violations.map(violation => `${theme}: ${violation.id}`)).toEqual([]);
    }
    await page.evaluate(() => document.body.classList.remove('dark'));
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    // Five seconds, then it leaves.
    await expect(note).not.toHaveAttribute('data-tone', { timeout: 8000 });

    // An error stays until closed and speaks at once.
    await flash('danger', 'Ein Fahrzeug ist nicht mehr verfügbar.');
    await expect(note).toHaveAttribute('data-tone', 'r');
    await expect(note.locator('[aria-live="assertive"]')).toHaveText('Ein Fahrzeug ist nicht mehr verfügbar.');
    await page.waitForTimeout(5500);
    await expect(note).toHaveAttribute('data-tone', 'r');
    const close = note.getByRole('button', { name: 'Meldung schließen' });
    await close.focus();
    await page.keyboard.press('Enter');
    await expect(note).not.toHaveAttribute('data-tone');
    await expect(activeTab(page)).toBeFocused();
    expect(await nativeActions(page)).toBe(0);
    expect(harness.errors).toEqual([]);
});

test('the game\'s answer in its message slot shows on load', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
        const box = document.createElement('div');
        box.id = 'infoBox';
        box.innerHTML = '<div class="alert fade in alert-success"><button class="close" data-dismiss="alert">×</button>Fahrzeug wurde erfolgreich informiert.</div>';
        document.getElementById('iframe-inside-container')?.prepend(box);
    }));
    await page.goto(missionUrl());
    const note = page.locator('#lssw-sim .sm-note');
    await expect(note).toHaveAttribute('data-tone', 'g');
    await expect(note).toContainText('Fahrzeug wurde erfolgreich informiert.');
    expect(harness.errors).toEqual([]);
});

test('notes of the mission itself stay out of the top bar', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
        const alert = document.createElement('div');
        alert.className = 'alert alert-info';
        alert.textContent = 'Synthetic notice';
        document.getElementById('iframe-inside-container')?.prepend(alert);
    }));
    await page.goto(missionUrl());
    await expect(page.locator('#lssw-sim')).toBeVisible();
    await page.waitForTimeout(300);
    await expect(page.locator('#lssw-sim .sm-note')).not.toHaveAttribute('data-tone');
    expect(harness.errors).toEqual([]);
});

test('tabs follow the keyboard and keep their choice in this browser tab', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(missionUrl());
    await activeTab(page).focus();
    await page.keyboard.press('ArrowRight');
    await expect(activeTab(page)).toHaveText(/^Patienten/u);
    await expect(activeTab(page)).toBeFocused();
    await expect(page.locator('#lssw-sim-panel-patients')).toBeVisible();
    await expect(page.locator('#lssw-sim-panel-vehicles')).toBeHidden();
    await page.keyboard.press('End');
    await expect(activeTab(page)).toHaveText(/^Dokumentation/u);
    await page.keyboard.press('ArrowRight');
    await expect(activeTab(page)).toHaveText(/^Im Einsatz/u);
    await expect(page.locator('#lssw-sim [role="tab"][tabindex="0"]')).toHaveCount(1);

    // The column's summary opens the patients tab.
    await page.getByRole('button', { name: 'Zum Tab Patienten' }).click();
    await expect(activeTab(page)).toHaveText(/^Patienten/u);
    await page.locator('#lssw-sim-tab-log').click();
    await page.reload();
    await expect(activeTab(page)).toHaveText(/^Dokumentation/u);
    expect(await nativeActions(page)).toBe(0);
    expect(harness.errors).toEqual([]);
});

test('a vehicle row ticks the game checkbox and the game counter follows', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(missionUrl());
    const panel = page.locator('#lssw-sim-panel-vehicles');
    const add = panel.getByRole('button', { name: /^Engine 12-131 vormerken$/u });
    const box = page.locator('#mission-form input.vehicle_checkbox:checked');
    // A script's click does nothing: only the player's own press reaches the game.
    await add.evaluate((button: HTMLElement) => button.click());
    await expect(box).toHaveCount(0);
    await add.click();
    await expect(box).toHaveCount(1);
    await expect(page.locator('#vehicle_amount')).toHaveText('1');
    await expect(panel.locator('.sm-actbar')).toContainText(/Vorgemerkt\s*1/u);
    await panel.getByRole('button', { name: 'Engine 12-131 nicht mehr vormerken' }).first().click();
    await expect(box).toHaveCount(0);
    expect(await nativeActions(page)).toBe(0);
    expect(harness.errors).toEqual([]);
});

test('the AAO shows the matching rules and folds away with the standard window\'s choice', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(missionUrl());
    const panel = page.locator('#lssw-sim-panel-vehicles');
    const chips = panel.locator('.sm-abx .sm-ab1:not(.sm-more)');
    // Available rules match; the others wait under “Alle”.
    await expect(chips).toHaveCount(11);
    await panel.getByPlaceholder('AAO filtern …').fill('pol');
    await expect(chips).toHaveText([/Police unit/u]);
    await panel.getByPlaceholder('AAO filtern …').fill('');
    const collapse = panel.getByRole('button', { name: 'AAO ausblenden' });
    await collapse.click();
    await expect(panel.locator('.sm-abx')).toBeHidden();
    expect(await page.evaluate(() => localStorage.getItem('lssw-aao-collapsed'))).toBe('1');
    await panel.getByRole('button', { name: 'AAO einblenden' }).click();
    await expect(chips).toHaveCount(11);
    expect(await nativeActions(page)).toBe(0);
    expect(harness.errors).toEqual([]);
});

test('the AAO holds one row while the game works out availability, so nothing below moves', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(missionUrl('light', 'de', origin, '&aaoPending'));
    const panel = page.locator('#lssw-sim-panel-vehicles');
    const rules = panel.locator('.sm-aaop');
    const below = panel.locator('.sm-filt');
    // The tabs stand at once; their counts turn, and a bar holds the row.
    await expect(rules).toHaveAttribute('aria-busy', 'true');
    await expect(panel.getByRole('button', { name: /^Passend/u })).toBeVisible();
    await expect(panel.locator('.sm-ah .sm-spin:visible')).toHaveCount(2);
    await expect(panel.locator('.sm-abx .sm-skr')).toBeVisible();
    // The rules already wait out of sight, so a hotkey works from the start.
    await expect(panel.locator('.sm-abx .sm-ab1.sm-off[accesskey="k"]')).toHaveCount(1);
    await expect(panel.getByRole('status').filter({ hasText: 'AAO: wird geladen …' })).toHaveCount(1);
    await expect(panel.getByPlaceholder('AAO filtern …')).toBeDisabled();
    const before = await below.boundingBox();

    // The game's pass ends: its labels turn green or red.
    await page.evaluate(() => {
        for (const button of document.querySelectorAll<HTMLElement>('#mission-aao-group .aao_btn')) {
            button.querySelector('.label')!.className = `label ${button.dataset.fixtureAvailable === 'true' ? 'label-success' : 'label-danger'}`;
        }
    });
    // Well before the five-second fallback.
    await expect(rules).not.toHaveAttribute('aria-busy', { timeout: 2000 });
    await expect(panel.locator('.sm-ah .sm-spin:visible')).toHaveCount(0);
    await expect(panel.locator('.sm-abx .sm-ab1:not(.sm-more):not(.sm-off)').first()).toBeVisible();
    expect(await below.boundingBox()).toEqual(before);
    // A later pass greys the buttons out again; the loading state does not come back.
    await page.evaluate(() => { for (const button of document.querySelectorAll('#mission-aao-group .aao_btn')) button.classList.add('aao_btn-disabled'); });
    await page.waitForTimeout(200);
    await expect(rules).not.toHaveAttribute('aria-busy');
    expect(await nativeActions(page)).toBe(0);
    expect(harness.errors).toEqual([]);
});

test('the AAO shows one row and "N more" until the player opens it', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.setViewportSize({ width: 1000, height: 800 });
    await page.goto(missionUrl());
    const panel = page.locator('#lssw-sim-panel-vehicles');
    await panel.locator('.sm-ah [data-rule-tab="all"]').click();
    const shown = panel.locator('.sm-abx .sm-ab1:not(.sm-more):not(.sm-off)');
    const folded = panel.locator('.sm-abx .sm-ab1.sm-off');
    const more = panel.locator('.sm-abx .sm-more');
    // One row: every shown rule and the button stand on the same line.
    await expect.poll(() => panel.locator('.sm-abx > :not(.sm-off)')
        .evaluateAll((nodes: HTMLElement[]) => new Set(nodes.map(node => node.offsetTop)).size)).toBe(1);
    const hidden = await folded.count();
    expect(hidden).toBeGreaterThan(0);
    await expect(more).toHaveText(`${hidden} weitere`);
    // Folded rules stay rendered for their hotkeys, but out of sight, the tab order and the accessibility tree.
    await expect(folded.first()).toHaveAttribute('tabindex', '-1');
    await expect(folded.first()).toHaveAttribute('aria-hidden', 'true');
    // A folded rule keeps its hotkey and comes into view when it takes the focus.
    const keyed = panel.locator('.sm-abx .sm-ab1[accesskey="k"]');
    await expect(keyed).toHaveClass(/sm-off/u);
    await keyed.focus();
    await expect(keyed).not.toHaveClass(/sm-off/u);
    await expect(keyed).not.toHaveAttribute('aria-hidden');
    await keyed.blur();
    await more.click();
    await expect(folded).toHaveCount(0);
    await expect(more).toHaveText('Weniger zeigen');
    await expect(more).toHaveAttribute('aria-expanded', 'true');
    await more.click();
    await expect(folded).toHaveCount(hidden);
    expect(await shown.count()).toBeGreaterThan(0);
    expect(await nativeActions(page)).toBe(0);
    expect(harness.errors).toEqual([]);
});

test('an AAO chip presses the game\'s rule button once', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(missionUrl());
    await page.locator('#lssw-sim-panel-vehicles .sm-abx .sm-ab1:not(.sm-more)').filter({ hasText: 'Hazmat' }).click();
    await expect.poll(() => nativeActions(page)).toBe(1);
    expect(harness.errors).toEqual([]);
});

test('a planned mission counts its assigned vehicles against what it needs', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(`${origin}/missions/1?lang=en&theme=light&unitTables&vehicleNeeds&scheduled`);
    const needs = page.locator('#lssw-sim-column .sm-need');
    // The RTW en route counts as pending; a label without a known type stays a plain count.
    await expect(needs.getByRole('row', { name: /^RTW/u })).toContainText('+1 · 1 missing');
    await expect(needs.getByRole('row', { name: /^Löschfahrzeuge/u })).toContainText('2 needed');
    await expect(page.locator('#lssw-sim-column h2').filter({ hasText: 'Requirements' })).toHaveText('Requirements · on scene by the start');
    await page.locator('#lssw-sim-tab-units').click();
    const units = page.locator('#lssw-sim-panel-units');
    await expect(units).toContainText('Planned mission: every vehicle must be on scene by');
    // The fixture's start is two minutes away; every vehicle en route arrives later.
    await expect(units.locator('.sm-late')).toHaveCount(3);
    await expect(units.locator('.sm-late').first()).toHaveText('after start');
    for (const theme of ['light', 'dark']) {
        await page.evaluate(theme => {
            document.body.classList.toggle('dark', theme === 'dark');
            document.body.classList.toggle('bright', theme !== 'dark');
        }, theme);
        const scan = await new AxeBuilder({ page }).include('#lssw-sim-panel-units').withRules(['color-contrast']).analyze();
        expect(scan.violations).toEqual([]);
    }
    expect(harness.errors).toEqual([]);
});

test('patients and care read the game\'s live markup', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(missionUrl());
    const column = page.locator('#lssw-sim-column');
    await expect(column).toContainText('12 Betroffene müssen versorgt werden');
    await expect(column.locator('.sm-care ~ table tr')).toHaveText([/^Betreuungshelfer.*3$/u, /^Verpflegungshelfer.*1$/u]);
    await page.locator('#lssw-sim-tab-patients').click();
    const panel = page.locator('#lssw-sim-panel-patients');
    // The name is the card's own text; the detail labels stay out of it.
    await expect(panel.getByText('Sample A.', { exact: true })).toBeVisible();
    await expect(panel.getByText(/Sample A\. Transport/u)).toHaveCount(0);
    expect(harness.errors).toEqual([]);
});

test('a mass-casualty incident groups its patients by need', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(missionUrl('dark', 'de', origin, '&patients=40'));
    await page.locator('#lssw-sim-tab-patients').click();
    const panel = page.locator('#lssw-sim-panel-patients');
    await expect(panel.locator('.sm-manv')).toContainText(/\d+× Wir benötigen: NEF/u);
    await expect(panel.getByRole('button', { name: 'Gruppiert nach Bedarf' })).toHaveAttribute('aria-pressed', 'true');
    await expect(panel.locator('.sm-ps').last()).toContainText('40');
    // Grouped, only the group rows show until one is opened.
    await expect(panel.getByText('Sample 9.', { exact: true })).toHaveCount(0);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.screenshot({ path: test.info().outputPath('manv.png') });
    // "Vorschlag: 11 NEF" only ticks the free vehicles of that type and opens the Vehicles tab; it dispatches nothing.
    await page.evaluate(() => {
        const boxes = document.querySelectorAll('#vehicle_show_table_all input.vehicle_checkbox');
        for (const [index, [type, id]] of [[3, ['RTW', 28]], [5, ['NEF', 29]]] as const) {
            boxes[index].closest('tr')!.setAttribute('vehicle_type', type);
            boxes[index].setAttribute('vehicle_type_id', String(id));
        }
    });
    await panel.getByRole('button', { name: /^Vorschlag: \d+ NEF$/u }).click();
    await expect(activeTab(page)).toHaveAttribute('id', 'lssw-sim-tab-vehicles');
    await expect(page.locator('#vehicle_show_table_all input.vehicle_checkbox').nth(5)).toBeChecked();
    await expect(page.locator('#vehicle_show_table_all input.vehicle_checkbox').nth(3)).not.toBeChecked();
    expect(await nativeActions(page)).toBe(0);
    await page.locator('#lssw-sim-tab-patients').click();
    await panel.getByRole('button', { name: 'Einzeln' }).click();
    await expect(panel.getByText('Sample 9.', { exact: true })).toBeVisible();
    expect(harness.errors).toEqual([]);
});

test('the water supply and the log read the game\'s live markup', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(missionUrl('light', 'de', origin, '&supplies'));
    const line = page.locator('#lssw-sim-column .sm-wl');
    // On scene and en route against the need; the game's missing part stays empty in the bar.
    await expect(line).toHaveText(/Wasser\s*9.600 \/ 12.000\s*fehlt 2.400/u);
    await expect(page.locator('#lssw-sim-column .sm-wbar i')).toHaveCount(2);
    await page.locator('#lssw-sim-tab-log').click();
    const message = page.locator('#lssw-sim-panel-log .sm-msg').first();
    await expect(message).toContainText('20:31');
    await expect(message.locator('.sm-h + div')).not.toContainText('[20:31]');
    expect(harness.errors).toEqual([]);
});

test('the top bar names the creation time, state and number', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(missionUrl('light', 'de', origin, '&missionMeta'));
    const top = page.locator('#lssw-sim .sm-top');
    // Another day keeps the game's date, without its clock word.
    await expect(top).toContainText('06. Dezember, 20:59');
    await expect(top.getByRole('status')).toHaveText('In Bearbeitung');
    // As in the mockup, the mission tile takes the state's colour.
    await expect(page.locator('#lssw-sim .sm-title .sm-ic')).toHaveAttribute('data-tone', 'y');
    await expect(top).toContainText('#1');
    await expect(top.getByRole('progressbar')).toHaveAttribute('aria-valuemax', '100');
    expect(harness.errors).toEqual([]);
});

test('the standard window button and the menu switch windows and keep the native state', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(missionUrl());
    const body = page.locator('body');
    const checked = page.locator('#mission-form input.vehicle_checkbox:checked');
    await page.locator('#lssw-sim-panel-vehicles').getByRole('button', { name: 'Engine 12-131 vormerken' }).click();
    await expect(checked).toHaveCount(1);
    for (let round = 0; round < 2; round += 1) {
        await choose(page, 'custom');
        await expect(body).toHaveClass(/(^|\s)lssw-mission(\s|$)/u);
        await expect(page.locator('#lssw-sim')).toHaveCount(0);
        await expect(page.locator('#mission-form')).toBeVisible();
        await expect(checked).toHaveCount(1);
        await choose(page, 'sim');
        await expect(body).not.toHaveClass(/lssw-mission/u);
        await expect(page.locator('#lssw-sim')).toHaveCount(1);
        await expect(page.locator('#mission-form')).toBeHidden();
        await expect(checked).toHaveCount(1);
    }
    await page.getByRole('button', { name: 'Zurück zum Standard-Einsatzfenster' }).click();
    await expect(body).toHaveClass(/(^|\s)lssw-mission(\s|$)/u);
    await expect(page.locator('#missionH1')).toBeFocused();
    // Back to the Custom layout the restyle switch keeps, with the installer's own key in step.
    expect(harness.saved[`${origin}:option.missionWindow`]).toBe('custom');
    expect(harness.saved[`${origin}:einsatzfensterModus`]).toBe('standard');
    // The SimModus window is a layout choice: it stays without the restyled window and leaves with the Layout area.
    await choose(page, 'sim');
    await page.evaluate(() => GM_setValue(`${location.origin}:einsatzfensterOptik`, false));
    await expect(page.locator('#lssw-sim')).toHaveCount(1);
    await page.evaluate(() => GM_setValue(`${location.origin}:area.layout`, false));
    await expect(body).not.toHaveClass(/lssw-sim|lssw-mission/u);
    await expect(page.locator('#lssw-sim')).toHaveCount(0);
    expect(await nativeActions(page)).toBe(0);
    expect(harness.errors).toEqual([]);
});

test('the response choice of an edition without the game switch is dropped on leaving', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(missionUrl());
    const field = page.locator('#mission-form input[name="sonderrechte"]');
    const noSiren = page.getByRole('button', { name: 'Ohne Sondersignal' });
    await noSiren.click();
    await expect(field).toHaveValue('0');
    await page.getByRole('button', { name: 'Mit Sondersignal' }).click();
    await expect(field).toHaveCount(0);
    await noSiren.click();
    await expect(field).toHaveCount(1);
    await choose(page, 'standard');
    await expect(field).toHaveCount(0);
    expect(await nativeActions(page)).toBe(0);
    expect(harness.errors).toEqual([]);
});

test('First Responder sits in the action bar of the vehicles tab', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(`${origin}/missions/1?kind=own&lang=en&vehicleTable&firstResponder=own`);
    await expect(page.locator('#lssw-sim-panel-vehicles .sm-actbar .sm-fr')).toHaveCount(2);
    await expect(page.locator('#container_navbar_alarm > .lssw-first-responder')).toHaveCount(0);
    await choose(page, 'standard');
    await expect(page.locator('#lssw-sim')).toHaveCount(0);
    await expect(page.locator('#container_navbar_alarm > .lssw-first-responder')).toHaveCount(1);
    expect(await nativeActions(page)).toBe(0);
    expect(harness.errors).toEqual([]);
});

for (const width of [640, 760, 1100, 1280]) {
    test(`the vehicles tab keeps its buttons in one row at the right edge at ${width} px`, async ({ context, page }) => {
        const harness = await prepare(context);
        harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
        await page.setViewportSize({ width, height: 800 });
        await page.goto(`${origin}/missions/1?kind=own&lang=de&${flags}&firstResponder=own`);
        const bar = page.locator('#lssw-sim-panel-vehicles .sm-actbar');
        await expect(bar.locator('.sm-fr')).toHaveCount(2);
        const place = () => bar.evaluate(node => {
            const box = node.getBoundingClientRect();
            const buttons = [...node.querySelectorAll('button')].filter(button => button.offsetParent).map(button => button.getBoundingClientRect());
            const right = Math.max(...buttons.map(rect => rect.right));
            return { tops: new Set(buttons.map(rect => Math.round(rect.top))).size, right: Math.round(right), gap: Math.round(box.right - right), overflow: node.scrollWidth - node.clientWidth };
        });
        const before = await place();
        expect(before.tops).toBe(1);
        expect(before.overflow).toBeLessThanOrEqual(0);
        // The last button ends at the bar's padding, not wherever the text before it stops.
        expect(before.gap).toBeLessThanOrEqual(12);
        // Below 720 px they take a row of their own. A long missing list shortens instead of moving them.
        const missing = bar.locator('.sm-vg > span:last-child');
        await missing.evaluate(node => { node.textContent = Array.from({ length: 30 }, (_, i) => `${i + 1} LF`).join(' · '); });
        expect(await place()).toEqual(before);
        // A short or empty missing list does not move them either.
        await missing.evaluate(node => { node.textContent = '1 LF'; });
        expect(await place()).toEqual(before);
        await missing.evaluate(node => { node.textContent = ''; });
        expect(await place()).toEqual(before);
        expect(harness.errors).toEqual([]);
    });
}

test('the crew stands against the vehicle type\'s standard maximum', async ({ context, page }) => {
    const host = 'https://www.leitstellenspiel.de';
    const harness = await prepare(context, { gameOrigin: host });
    harness.saved[`${host}:einsatzfensterModus`] = 'sim';
    // The fixture's assigned vehicles are all of type 1 (LF 10, nine seats).
    await page.goto(`${host}/missions/1?kind=own&lang=de&theme=light&unitTables`);
    await page.locator('#lssw-sim-tab-units').click();
    const row = (name: string) => page.locator('#lssw-sim-panel-units .sm-u').filter({ hasText: name }).locator('.sm-crew');
    await expect(row('Engine 12-131')).toHaveText('9/9');
    await expect(row('Engine 12-131')).not.toHaveClass(/sm-low/u);
    await expect(row('Patrol 41.08')).toHaveText('2/9');
    await expect(row('Patrol 41.08')).toHaveClass(/sm-low/u);
    await expect(row('Patrol 41.08')).toHaveAttribute('title', 'Besatzung 2 von regulär max. 9');
    expect(harness.errors).toEqual([]);
});

test('the suggestion ticks free vehicles for the open needs and never dispatches', async ({ context, page }) => {
    const host = 'https://www.leitstellenspiel.de';
    const harness = await prepare(context, { gameOrigin: host });
    harness.saved[`${host}:einsatzfensterModus`] = 'sim';
    // The needs fixture's vehicle list, whose checkboxes carry vehicle types.
    await page.goto(`${host}/missions/1?kind=own&lang=de&theme=light&gameFrame&vehicleNeeds`);
    const checked = page.locator('#mission-form input.vehicle_checkbox:checked');
    const suggest = page.locator('#lssw-sim-panel-vehicles').getByRole('button', { name: 'Vorschlag' });
    // Script clicks do nothing: only the player's own press selects.
    await suggest.evaluate((button: HTMLElement) => button.click());
    await expect(checked).toHaveCount(0);
    await suggest.click();
    // Drehleiter, ELW 2 and 2 ELW 1 from the game's needs text, nearest vehicle of each type first.
    await expect(checked).toHaveCount(4);
    await expect(page.locator('#vehicle_amount')).toHaveText('4');
    await expect(suggest).toHaveAttribute('aria-pressed', 'true');
    // A second press takes the suggestion back.
    await suggest.click();
    await expect(checked).toHaveCount(0);
    expect(await nativeActions(page)).toBe(0);
    expect(harness.errors).toEqual([]);
});

test('after more vehicles load, a second press completes the suggestion, and a third takes it back', async ({ context, page }) => {
    const host = 'https://www.leitstellenspiel.de';
    const harness = await prepare(context, { gameOrigin: host });
    harness.saved[`${host}:einsatzfensterModus`] = 'sim';
    await page.goto(`${host}/missions/1?kind=own&lang=de&theme=light&gameFrame&vehicleNeeds`);
    const table = page.locator('#mission-form table[id^="vehicle_show_table_"] tbody');
    // The second ELW 1 is not loaded yet.
    await table.locator('input[value="3"]').evaluate(box => box.closest('tr')!.remove());
    const checked = page.locator('#mission-form input.vehicle_checkbox:checked');
    const panel = page.locator('#lssw-sim-panel-vehicles');
    await panel.getByRole('button', { name: 'Vorschlag', exact: true }).click();
    await expect(checked).toHaveCount(3);
    await expect(panel.locator('.sm-gap')).toContainText('1 ELW 1');
    // Nothing more fits yet: the press would take the suggestion back.
    await expect(panel.getByRole('button', { name: 'Vorschlag', exact: true })).toHaveAttribute('aria-pressed', 'true');

    // The game's "Mehr laden" adds a row; the player then completes the suggestion with the same, unchanged button.
    await table.evaluate(body => body.insertAdjacentHTML('beforeend',
        '<tr><td><input type="checkbox" class="vehicle_checkbox" value="7" vehicle_type_id="3" aria-label="Testfahrzeug 7"></td></tr>'));
    const more = panel.getByRole('button', { name: 'Vorschlag', exact: true });
    await expect(more).not.toHaveAttribute('aria-pressed');
    await more.click();
    await expect(checked).toHaveCount(4);
    await expect(page.locator('#mission-form input.vehicle_checkbox[value="7"]')).toBeChecked();
    await expect(panel.locator('.sm-gap')).toHaveCount(0);

    // Complete now: the next press takes the whole suggestion back.
    const again = panel.getByRole('button', { name: 'Vorschlag', exact: true });
    await expect(again).toHaveAttribute('aria-pressed', 'true');
    await again.click();
    await expect(checked).toHaveCount(0);
    expect(await nativeActions(page)).toBe(0);
    expect(harness.errors).toEqual([]);
});

// The Dutch and US maps of vehicle types: the fixture names 2 fire engines, and its list holds one of them.
for (const [host, lang, button] of [
    ['https://www.meldkamerspel.com', 'nl', 'Voorstel'],
    ['https://www.missionchief.com', 'en', 'Suggest'],
]) {
    test(`the suggestion uses the vehicle types of ${new URL(host).hostname}`, async ({ context, page }) => {
        const harness = await prepare(context, { gameOrigin: host });
        harness.saved[`${host}:einsatzfensterModus`] = 'sim';
        await page.goto(`${host}/missions/1?kind=own&lang=${lang}&theme=light&gameFrame&vehicleNeeds&parity`);
        await page.locator('#lssw-sim-panel-vehicles').getByRole('button', { name: button, exact: true }).click();
        await expect(page.locator('#mission-form input.vehicle_checkbox:checked')).toHaveAttribute('vehicle_type_id', '1');
        expect(await nativeActions(page)).toBe(0);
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
        document.querySelector('#missing_text [data-requirement-type="vehicles"]')!.innerHTML =
            '<b>Missing Vehicles:</b> 1 Patrol car, 1 Police Supervisor / Sheriff';
        const boxes = document.querySelectorAll('#mission-form input.vehicle_checkbox');
        boxes[2].setAttribute('vehicle_type_id', '47');
        boxes[4].setAttribute('vehicle_type_id', '10');
    });
    await page.locator('#lssw-sim-panel-vehicles').getByRole('button', { name: 'Suggest', exact: true }).click();
    await expect(page.locator('#mission-form input.vehicle_checkbox:checked')).toHaveCount(2);
    expect(await page.locator('#mission-form input.vehicle_checkbox:checked').evaluateAll(nodes => nodes.map(node => node.getAttribute('vehicle_type_id'))))
        .toEqual(['47', '10']);
    expect(await nativeActions(page)).toBe(0);
    expect(harness.errors).toEqual([]);
});

test('the log answers an author and keeps reply templates per game address', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(missionUrl());
    await page.locator('#lssw-sim-tab-log').click();
    const panel = page.locator('#lssw-sim-panel-log');
    const area = panel.getByRole('textbox', { name: 'Rückmeldung schreiben …' });
    await panel.getByRole('button', { name: /mit @Erwähnung antworten$/u }).first().click();
    await expect(area).toHaveValue(/^@\S+ $/u);
    await expect(area).toBeFocused();
    // The composer mirrors the game's own field, which sends the reply.
    await area.fill('RTW auf Anfahrt');
    await expect(page.locator('#mission_reply_content')).toHaveValue('RTW auf Anfahrt');

    await panel.getByRole('button', { name: /^Vorlagen/u }).click();
    await expect(panel.getByRole('button', { name: /^Lagemeldung/u })).toBeVisible();
    await panel.getByRole('button', { name: 'Vorlagen bearbeiten' }).click();
    await panel.getByRole('textbox', { name: 'Name' }).fill('Ankunft');
    await panel.getByRole('textbox', { name: /^Text mit/u }).fill('Ankunft in {ankunft}');
    await panel.getByRole('button', { name: 'Speichern' }).click();
    const templates = () => harness.saved[`${origin}:einsatzVorlagen`] as { name: string }[] | undefined;
    await expect.poll(() => templates()?.map(template => template.name))
        .toEqual(['Lagemeldung', 'Bin unterwegs', 'Ankunft']);
    await panel.getByRole('button', { name: 'Vorlage „Ankunft“ löschen' }).click();
    await expect.poll(() => templates()?.length).toBe(2);
    expect(await nativeActions(page)).toBe(0);
    expect(harness.errors).toEqual([]);
});

test('the actions tab lists the game actions and filters them', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.goto(missionUrl());
    await page.locator('#lssw-sim-tab-actions').click();
    const panel = page.locator('#lssw-sim-panel-actions');
    await expect(panel).toContainText('Maximale Entfernung');
    // The limit folds into one line; “Ändern” unfolds the game's choices.
    await expect(panel.getByRole('button', { name: '1 km' })).toHaveCount(0);
    await panel.getByRole('button', { name: 'Ändern' }).click();
    await expect(panel.getByRole('button', { name: 'Ändern' })).toHaveAttribute('aria-expanded', 'true');
    await expect(panel.getByRole('button', { name: '1 km' })).toBeVisible();
    // Finishing is not possible on this mission, so “Nur verfügbare” hides it until the player turns the filter off.
    await expect(panel).not.toContainText('Bei Verbandseinsätzen nicht möglich');
    await panel.getByRole('button', { name: 'Nur verfügbare' }).click();
    await expect(panel.getByRole('button', { name: 'Nur verfügbare' })).toHaveAttribute('aria-pressed', 'false');
    await panel.getByPlaceholder('Maßnahme suchen …').fill('Standard');
    await expect(panel.getByRole('button', { name: 'Standardfenster' })).toBeVisible();
    await expect(panel).not.toContainText('Maximale Entfernung');
    expect(await nativeActions(page)).toBe(0);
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
// switch of the Dutch and US games, which the response buttons press.
for (const [host, lang, tabs, region] of [
    ['https://www.leitstellenspiel.de', 'de', ['Im Einsatz', 'Fahrzeuge', 'Patienten', 'Maßnahmen', 'Dokumentation'], 'SimModus-Einsatzfenster'],
    ['https://www.meldkamerspel.com', 'nl', ['Ingezet', 'Voertuigen', 'Patiënten', 'Maatregelen', 'Documentatie'], 'SimModus-inzetvenster'],
    ['https://www.missionchief.com', 'en', ['Assigned', 'Vehicles', 'Patients', 'Actions', 'Log'], 'Sim mode mission window'],
] as const) {
    test(`SimModus on ${new URL(host).hostname}`, async ({ context, page }) => {
        const harness = await prepare(context, { gameOrigin: host });
        harness.saved[`${host}:einsatzfensterModus`] = 'sim';
        await page.goto(missionUrl('light', lang, host, lang === 'de' ? '' : '&specialRights'));
        const shell = page.getByRole('region', { name: region });
        await expect(shell.getByRole('tab')).toHaveText(tabs.map(tab => new RegExp(`^${tab}`, 'u')));
        if (lang !== 'de') {
            // The second response button presses the game's switch once.
            await shell.locator('.sm-seg button').nth(1).click();
            await expect.poll(() => nativeActions(page)).toBe(1);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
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
        // The window choice is part of the Layout area; the SimModus tools are features that need it.
        const group = page.getByRole('group', { name: 'Layout' });
        const select = group.getByRole('combobox', { name: 'Mission window layout' });
        const facts = page.getByRole('checkbox', { name: 'Show key details in the header' });
        const suggestion = page.getByRole('checkbox', { name: 'Vehicle suggestion' });
        // Until chosen, the restyle that is on by default keeps the Custom layout.
        await expect(select).toHaveValue('custom');
        await expect(select.locator('option')).toHaveText(['Standard', 'Custom', 'Sim mode']);
        await expect(suggestion).toHaveAccessibleDescription('Needs “Mission window layout: Sim mode” under Layout.');
        await select.selectOption('sim');
        await expect.poll(() => harness.saved[`${origin}:option.missionWindow`]).toBe('sim');
        // The installer's own key follows for its mission start.
        expect(harness.saved[`${origin}:einsatzfensterModus`]).toBe('sim');
        expect(harness.saved['https://other-game.test:option.missionWindow']).toBeUndefined();
        // Key details and the collapsible requirements belong to the Custom layout and say so.
        await expect(facts).toHaveAccessibleDescription('Needs “Mission window layout: Custom” under Layout.');
        await expect(suggestion).not.toHaveAttribute('aria-describedby');
        // The choice needs the Layout area, not the redesign.
        await page.getByRole('checkbox', { name: 'Use the redesign', exact: true }).uncheck();
        await expect(select).toBeEnabled();
        await page.getByRole('checkbox', { name: 'Use the layout', exact: true }).uncheck();
        await expect(select).toBeDisabled();
        await page.getByRole('checkbox', { name: 'Use the layout', exact: true }).check();
        await page.getByRole('checkbox', { name: 'Use the redesign', exact: true }).check();
        await select.selectOption('standard');
        expect(harness.saved[`${origin}:einsatzfensterModus`]).toBe('standard');
        expect(harness.saved[`${origin}:einsatzfensterOptik`]).toBe(false);
        await expect(facts).toHaveAccessibleDescription('Needs “Mission window layout: Custom” under Layout.');
        await select.selectOption('custom');
        expect(harness.saved[`${origin}:einsatzfensterOptik`]).toBe(true);
        await expect(facts).not.toHaveAttribute('aria-describedby');
        expect(harness.errors).toEqual([]);
        expect(harness.unexpected).toEqual([]);
    });

    test('an installer that cannot store the choice shows no select and keeps the standard window', async ({ context, page }) => {
        const harness = await prepare(context, { bridge: true, beforeMissionLayout: true });
        harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
        await page.goto(`${origin}/`);
        await openView(page, 'settings');
        await expect(page.getByRole('group', { name: 'Layout' })).toBeVisible();
        await expect(page.getByRole('combobox', { name: 'Mission window layout' })).toHaveCount(0);
        await expect(page.getByRole('checkbox', { name: 'Vehicle suggestion' })).toHaveCount(0);
        await page.goto(missionUrl());
        await expect(page.locator('body')).toHaveClass(/(^|\s)lssw-mission(\s|$)/u);
        await expect(page.locator('#lssw-sim')).toHaveCount(0);
        expect(harness.errors).toEqual([]);
    });
});

test('below 1000 px the mission data folds into a rail with a drawer', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
    await page.setViewportSize({ width: 900, height: 800 });
    await page.goto(missionUrl());
    const toggle = page.getByRole('button', { name: 'Spalte ausklappen' });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#lssw-sim-column')).toHaveAttribute('data-open', '');
    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();
    // The tabs keep their names while they show only icons.
    await expect(page.getByRole('tab', { name: /^Fahrzeuge/u })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    expect(harness.errors).toEqual([]);
});

for (const theme of ['light', 'dark']) {
    // 390 px stands in for a 1280 px desktop at about 330 % zoom.
    for (const width of [390, 900, 1280]) {
        test(`axe: SimModus window, ${theme}, ${width} px`, async ({ context, page }) => {
            const harness = await prepare(context);
            harness.saved[`${origin}:einsatzfensterModus`] = 'sim';
            await page.setViewportSize({ width, height: 800 });
            // The blinking tab is checked at rest; both of its states use readable colors.
            await page.emulateMedia({ reducedMotion: 'reduce' });
            await page.goto(missionUrl(theme, 'de', origin, `&speak&missionMeta&extraContent${width === 1280 ? '&patients=40' : ''}`));
            const shell = page.locator('#lssw-sim');
            await expect(shell).toBeVisible();
            for (const key of ['units', 'vehicles', 'patients', 'actions', 'log']) {
                await page.locator(`#lssw-sim-tab-${key}`).click();
                const results = await new AxeBuilder({ page }).include('#lssw-sim')
                    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
                expect(results.violations.map(violation => `${key}: ${violation.id} ${violation.nodes[0]?.target}`)).toEqual([]);
            }
            const box = (await shell.boundingBox())!;
            expect(box.x + box.width).toBeLessThanOrEqual(width);
            expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
            await page.screenshot({ path: test.info().outputPath('shot.png') });
            expect(harness.errors).toEqual([]);
        });
    }
}

test('the mission card adds the mission type data after the window is drawn and keeps it for a day', async ({ context, page }) => {
    // The vehicle names of the optional vehicles follow the game edition.
    const host = 'https://www.leitstellenspiel.de';
    const harness = await prepare(context, { gameOrigin: host });
    harness.saved[`${host}:einsatzfensterModus`] = 'sim';
    // The list arrives late: the window is drawn without it, and the credits wait in place.
    let release!: () => void;
    const held = new Promise<void>(resolve => { release = resolve; });
    await context.route('**/einsaetze.json', async route => { await held; await route.fallback(); });
    await page.goto(missionUrl('light', 'de', host, '&missionType=205&overlays=a&creditEvent'));
    const column = page.locator('#lssw-sim-column');
    const field = (label: string) => column.locator('.sm-fld').filter({ has: page.locator('.sm-l', { hasText: new RegExp(`^${label}$`, 'u') }) });
    await expect(page.locator('#lssw-sim')).toBeVisible();
    await expect(field('Ø Credits')).toHaveText('Ø Credits…');
    await expect(field('Einsatztyp')).toHaveText('Einsatztyp#205 + A');
    await expect(field('Einsatztyp').locator('a')).toHaveAttribute('href', '/einsaetze/205?additive_overlays=a');
    release();

    await expect(field('Ø Credits')).toHaveText('Ø Credits5.500 ×2');
    await expect(field('Ø Credits')).toHaveAttribute('title', 'Credits im Durchschnitt für diesen Einsatztyp · Credits-Aktion: ×2');
    // The rows about the type stay folded until the player opens them.
    const more = column.getByRole('button', { name: 'Mehr zum Einsatztyp' });
    await expect(more).toHaveAttribute('aria-expanded', 'false');
    await expect(field('Mögliche Patienten')).toBeHidden();
    await expect(more).toHaveAttribute('aria-controls', 'lssw-sim-type-more');
    await expect(page.locator('#lssw-sim-type-more')).toBeHidden();
    await more.click();
    await expect(more).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('#lssw-sim-type-more')).toBeVisible();
    const results = await new AxeBuilder({ page }).include('#lssw-sim-column')
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(results.violations.map(violation => `${violation.id} ${violation.nodes[0]?.target}`)).toEqual([]);
    await expect(field('Mögliche Patienten')).toHaveText('Mögliche Patienten2–4 · NEF 33 % · Transport 30 %');
    await expect(field('Eventuell benötigt')).toHaveText('Eventuell benötigtDrehleiter 75 % · ELW 2 75 %');
    await expect(field('Ausbreitung').locator('a')).toHaveText(['Feuer auf Bauernhof - Groß']);
    await expect(field('Ausbreitung').locator('a')).toHaveAttribute('href', '/einsaetze/206');
    await expect(field('Folgeeinsätze').locator('a')).toHaveText(['Nachlöscharbeiten']);

    // The next window of the day reads the kept list and asks the game nothing.
    await page.goto(missionUrl('light', 'de', host, '&missionType=205'));
    await expect(field('Ø Credits')).toHaveText('Ø Credits5.100');
    // The open rows stay open in the next window of the session.
    await expect(more).toHaveAttribute('aria-expanded', 'true');
    await expect(field('Eventuell benötigt')).toHaveText('Eventuell benötigtDrehleiter 75 %');
    await expect(field('Folgeeinsätze')).toBeHidden();
    expect(harness.requests.filter(item => item.path === '/einsaetze.json')).toHaveLength(1);

    // Without a mission type there is nothing to show.
    await page.goto(missionUrl('light', 'de', host));
    await expect(page.locator('#lssw-sim')).toBeVisible();
    await expect(field('Ø Credits')).toBeHidden();
    await expect(field('Einsatztyp')).toBeHidden();
    await expect(more).toBeHidden();
    expect(await nativeActions(page)).toBe(0);
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

test('the mission card leaves out the type data when the list cannot load, or a variant is unknown', async ({ context, page }) => {
    const host = 'https://www.leitstellenspiel.de';
    const harness = await prepare(context, { gameOrigin: host });
    harness.saved[`${host}:einsatzfensterModus`] = 'sim';
    const column = page.locator('#lssw-sim-column');
    const field = (label: string) => column.locator('.sm-fld').filter({ has: page.locator('.sm-l', { hasText: new RegExp(`^${label}$`, 'u') }) });
    const more = column.getByRole('button', { name: 'Mehr zum Einsatztyp' });

    // A variant the list does not know shows no numbers of its base type.
    await page.goto(missionUrl('light', 'de', host, '&missionType=205&overlays=z'));
    await expect(field('Einsatztyp')).toHaveText('Einsatztyp#205 + Z');
    await expect(field('Ø Credits')).toBeHidden();
    await expect(more).toBeHidden();

    // A failed load leaves the type and no loading mark for the next window.
    await page.evaluate(() => localStorage.removeItem('lssw-mission-types'));
    await context.unroute('**/einsaetze.json').catch(() => {});
    await context.route('**/einsaetze.json', route => route.fulfill({ status: 404, body: '' }));
    const fresh = await context.newPage();
    await fresh.goto(missionUrl('light', 'de', host, '&missionType=205'));
    const freshField = (label: string) => fresh.locator('#lssw-sim-column .sm-fld').filter({ has: fresh.locator('.sm-l', { hasText: new RegExp(`^${label}$`, 'u') }) });
    await expect(freshField('Einsatztyp')).toHaveText('Einsatztyp#205');
    await expect(freshField('Ø Credits')).toBeHidden();
    await expect(fresh.getByRole('button', { name: 'Mehr zum Einsatztyp' })).toBeHidden();
    expect(await fresh.evaluate(() => localStorage.getItem('lssw-mission-types'))).toBeNull();
    expect(await nativeActions(page)).toBe(0);
    expect(harness.errors).toEqual([]);
});

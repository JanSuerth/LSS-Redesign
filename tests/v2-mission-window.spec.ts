import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

const origin = 'https://game.test';
let script: string;
test.beforeAll(async () => { script = await buildV2(); });
test.beforeEach(async ({ context }) => {
    await context.route('**/*', route => {
        const { pathname } = new URL(route.request().url());
        if (pathname === '/host') return route.fulfill({ contentType: 'text/html',
            body: '<iframe width="580" height="800" title="Mission" src="/missions/1?kind=alliance&vehicleTable&theme=dark&lang=en"></iframe>' });
        return fulfillFixture(route, pathname, { '/missions/1': 'mission.html', '/': 'overview.html' });
    });
    await context.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, script);
});

for (const framed of [false, true]) {
    test('the original controls survive preset changes and the modal editor ' + (framed ? 'in a frame' : 'standalone'), async ({ page }) => {
        await page.goto(origin + (framed ? '/host' : '/missions/1?kind=alliance&vehicleTable&lang=en'));
        const view = framed ? page.frameLocator('iframe') : page;
        const chooser = view.locator('#mw-layout');
        const field = view.locator('#mission_reply_content');
        const box = view.locator('input.vehicle_checkbox').first();
        const original = await box.elementHandle();
        await field.fill('draft');
        await box.check();
        for (const id of ['sim', 'compact', 'overview', 'native']) {
            await chooser.selectOption(id);
            await expect(chooser).toHaveValue(id);
            expect(await original.evaluate(node => node === document.querySelector('input.vehicle_checkbox'))).toBe(true);
            expect(await box.evaluate(node => (node as HTMLInputElement).form === document.getElementById('mission-form'))).toBe(true);
            await expect(view.locator('form form')).toHaveCount(0);
            await expect(view.locator('#container_navbar_alarm')).toHaveCount(1);
            await expect(view.locator('#new_mission_reply')).toHaveCount(1);
            await expect(field).toHaveValue('draft');
            await expect(box).toBeChecked();
        }
        await view.locator('#mw-edit').click();
        const editor = view.locator('dialog.lssr-mw-editor');
        await expect(editor).toBeVisible();
        await editor.locator('.mwe-advanced').click();
        const scenario = editor.locator('.mwe-scenario');
        await expect(scenario).toHaveValue('full');
        await expect(scenario.locator('option')).toHaveCount(7);
        await scenario.selectOption('small');
        await page.keyboard.press('Escape');
        await expect(editor).toBeVisible();
        await box.evaluate(node => (node as HTMLElement).focus());
        expect(await editor.evaluate(node => node.contains(document.activeElement))).toBe(true);
        await editor.locator('.mwe-cancel').click();
        await expect(editor).toHaveCount(0);
        await expect(field).toHaveValue('draft');
        await expect(box).toBeChecked();
        expect(await box.evaluate(() => window.__nativeActions)).toBe(0);
        await view.locator('#mw-edit').click();
        await editor.locator('.mwe-advanced').click();
        await expect(scenario).toHaveValue('full');
        await editor.locator('.mwe-cancel').click();
    });
}

test('saving a draft activates one personal layout and later saves edit it in place', async ({ page }) => {
    await page.goto(origin + '/missions/1?kind=own&lang=en');
    await page.locator('#mw-edit').click();
    await page.locator('.lssr-mw-editor .mwe-advanced').click();
    page.once('dialog', async prompt => {
        expect(prompt.type()).toBe('prompt');
        await prompt.accept('Training');
    });
    await page.locator('.mwe-save').click();
    const chooser = page.locator('#mw-layout');
    await expect(chooser.locator('option:checked')).toHaveText('Training');
    await page.reload();
    await expect(chooser.locator('option:checked')).toHaveText('Training');
    await page.locator('#mw-edit').click();
    await page.locator('.lssr-mw-editor .mwe-advanced').click();
    await page.locator('.mwe-save').click();
    await expect(chooser.locator('option:not([value=original])')).toHaveCount(5);
    await expect(page.locator('.lssr-mw-editor')).toHaveCount(0);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('one press after editing still reaches the native dispatch control exactly once', async ({ page }) => {
    await page.addInitScript(() => {
        localStorage.setItem('lssr2:game.test:feature.firstResponder', 'true');
        localStorage.setItem('lssr2:game.test:firstResponder.types', '[8]');
        localStorage.setItem('lssr2:game.test:firstResponder.hotkey', '"f"');
    });
    await page.goto(origin + '/missions/1?kind=own&vehicleTable&firstResponder=own&lang=en');
    await page.locator('#mw-edit').click();
    await page.locator('.mwe-advanced').click();
    await page.locator('.mwe-handle').focus();
    await page.keyboard.press('f');
    expect(await page.evaluate(() => window.__firstResponderActions)).toEqual([]);
    await page.locator('.mwe-cancel').click();
    await page.locator('#mw-layout').selectOption('overview');
    await page.locator('.lssr-first-responder button').first().click();
    expect(await page.evaluate(() => window.__firstResponderActions)).toEqual(['select:1', 'alarmNext']);
});

test('switches tabs by keyboard and preserves the previous tab for the next mission', async ({ page }) => {
    await page.goto(origin + '/missions/1?kind=own&lang=en&patients=16&vehicleTable&aaoGrid');
    await page.locator('#mw-layout').selectOption('sim');
    const tabs = page.locator('.mw-tabbar');
    const vehicles = tabs.getByRole('tab', { name: 'Vehicles 8', exact: true });
    await vehicles.click();
    await expect(page.locator('#mission-aao-group')).toBeInViewport();
    await vehicles.press('ArrowRight');
    await expect(tabs.getByRole('tab', { name: 'People' })).toHaveAttribute('aria-selected', 'true');
    await page.goto(origin + '/missions/1?kind=own&lang=en');
    await expect(page.locator('.mw-panel[data-panel=patients] .mw-empty')).toBeVisible();
    await expect(tabs.getByRole('tab', { name: 'People' })).toHaveAttribute('aria-selected', 'true');
    const scan = await new AxeBuilder({ page }).include('.mw-tabbar').include('.mw-tools')
        .withRules(['aria-valid-attr-value', 'button-name', 'select-name', 'aria-required-children']).analyze();
    expect(scan.violations).toEqual([]);
});

test('reply templates insert editable localized drafts without submitting', async ({ page }) => {
    await page.addInitScript(() => {
        localStorage.setItem('lssr2:game.test:feature.replyTemplates', 'true');
        localStorage.setItem('lssr2:game.test:mission.replyTemplates', JSON.stringify([{ name: 'Example', text: '{mission} / {patients}' }]));
    });
    await page.goto(origin + '/missions/1?kind=alliance&lang=en');
    const field = page.locator('#mission_reply_content');
    await field.fill('Test ');
    await page.locator('.mw-reply-templates select').selectOption({ index: 1 });
    await expect(field).toHaveValue('Test Alliance training exercise / 0');
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('grouping, clearing, undo and opening the FR menu never dispatch', async ({ page }) => {
    await page.addInitScript(() => {
        for (const key of ['firstResponder', 'clearSelection']) localStorage.setItem('lssr2:game.test:feature.' + key, 'true');
        localStorage.setItem('lssr2:game.test:firstResponder.types', '[8]');
        const root = { kind: 'column', children: [
            { kind: 'panel', panel: 'dispatch', frMode: 'split', buttonStyle: 'icons' },
            { kind: 'panel', panel: 'vehicles' },
            { kind: 'panel', panel: 'selection', groupByType: true },
        ] };
        localStorage.setItem('lssr2:game.test:mission.presets', JSON.stringify({ version: 1, active: 'own-actions',
            personal: [{ name: 'Actions', id: 'own-actions', root, navigation: 'footer' }] }));
    });
    await page.goto(origin + '/missions/1?kind=own&vehicleTable&firstResponder=own&lang=en');
    const toggle = page.locator('.mw-fr-toggle');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const clear = page.locator('[data-mw-action=clear]');
    const previous = page.locator('.vehicle_checkbox').nth(3);
    await expect(previous).toBeChecked();
    await clear.click();
    await expect(clear).toBeDisabled();
    const box = page.locator('.vehicle_checkbox:enabled').first();
    await box.check();
    await expect(page.locator('.mw-selection details summary')).toContainText('(1)');
    await clear.click();
    await expect(box).not.toBeChecked();
    await page.locator('[data-mw-action=undo]').click();
    await expect(box).toBeChecked();
    await page.selectOption('#mw-layout', 'native');
    await expect(toggle).toHaveCount(0);
    await expect(page.locator('.lssr-first-responder button:visible')).toHaveCount(2);
    expect(await page.evaluate(() => window.__firstResponderActions)).toEqual(['select:4', 'select:1', 'select:1', 'select:1']);
});

test('tab indicators count live patients and only replies received while hidden', async ({ page }) => {
    await page.goto(origin + '/missions/1?kind=alliance&patients=16&lang=en');
    await page.selectOption('#mw-layout', 'sim');
    const badge = page.locator('[data-counter=unread]');
    await expect(badge).toHaveCount(0);
    const patients = page.locator('[data-counter=patients]');
    await expect(patients).toHaveText('16');
    await page.locator('.mission_patient').first().evaluate(node => node.remove());
    await expect(patients).toHaveText('15');
    await page.locator('#mission_replies').evaluate(list => list.append(document.createElement('li')));
    await expect(badge).toHaveText('1');
    await page.locator('[role=tab]:has([data-counter=unread])').click();
    await expect(badge).toHaveCount(0);
    await page.locator('#mission_replies').evaluate(list => list.append(document.createElement('li')));
    await expect(badge).toHaveCount(0);
});

test('SimDispatcher status remains square at the full row height, including wrapped rows', async ({ page }) => {
    await page.goto(origin + '/missions/1?kind=own&lang=en&vehicleTable');
    await page.selectOption('#mw-layout', 'sim');
    const row = page.locator('#mission-form tbody tr').first();
    for (const size of [48, 65, 36]) {
        await row.evaluate((node, n) => { (node as HTMLElement).style.height = n + 'px'; }, size);
        await expect.poll(() => row.evaluate(el => {
            const badge = el.querySelector('.building_list_fms')!.getBoundingClientRect();
            const height = el.getBoundingClientRect().height;
            return Math.max(Math.abs(height - badge.height), Math.abs(height - badge.width));
        })).toBeLessThan(1);
    }
    await page.selectOption('#mw-layout', 'compact');
    await expect(page.locator('.mw-live[data-panel=vehicles]')).toHaveAttribute('data-status', 'native');
    await expect(page.locator('.mw-live[data-panel=assigned]')).toHaveAttribute('data-status', 'native');
    await expect(row.locator('.building_list_fms').first()).toHaveCSS('border-radius', '3px');
    await page.selectOption('#mw-layout', 'native');
    await expect(row.locator('.building_list_fms').first()).toHaveCSS('border-radius', '3px');
    expect(await row.evaluate(node => (node as HTMLElement).style.getPropertyValue('--mw-fms'))).toBe('');
});

test('scheduled header retains the game timer and switches to remaining work at zero', async ({ page }) => {
    await page.goto(origin + '/missions/1?scheduled&lang=de');
    const header = page.locator('#mission_progress_info');
    await expect(header.locator('.mw-planned')).toContainText('Dauer');
    await expect(header.locator('.mw-planned time')).toHaveAttribute('datetime', /^\d{4}-/u);
    await expect(header.locator('.progress')).toBeHidden();
    await header.locator('[id^=mission_countdown_start_in]').evaluate(node => {
        clearInterval(window.__countdownTimer);
        if (node !== window.__nativeCountdown) throw new Error('Timer was replaced');
        node.textContent = '00:00';
    });
    await expect(header.locator('.mw-planned')).toBeHidden();
    await expect(header.locator('.mw-duration')).toBeVisible();
    await expect(header.locator('.mw-duration')).toContainText('Dauer');
    await header.locator('[id^=mission_countdown_start_in]').evaluate(node => {
        const replacement = node.cloneNode() as HTMLElement;
        replacement.textContent = '00:32';
        node.replaceWith(replacement);
    });
    await expect(header.locator('.mw-planned')).toBeVisible();
    await header.locator('[id^=mission_countdown_start_in]').evaluate(node => node.classList.add('hidden'));
    await expect(header.locator('.mw-planned')).toBeHidden();
    await expect(header.locator('.mw-duration')).toBeVisible();
    await expect(header.locator('.progress')).toBeVisible();
    await expect(header.locator('[role=progressbar]')).toHaveAttribute('aria-valuenow', '75');
});

test('Shift+Enter never submits a reply and multiline fields keep line breaks', async ({ page }) => {
    await page.goto(origin + '/missions/1?kind=alliance&lang=en');
    const field = page.locator('#mission_reply_content');
    await field.fill('Sample');
    await field.press('Shift+Enter');
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    await field.evaluate(input => {
        const area = document.createElement('textarea');
        area.id = input.id;
        input.replaceWith(area);
    });
    await field.fill('Sample');
    await field.press('Shift+Enter');
    await expect(field).toHaveValue('Sample\n');
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    await field.press('Enter');
    expect(await page.evaluate(() => window.__nativeActions)).toBe(1);
});

test('AAO search and availability retain native shortcuts, colors and handlers', async ({ page }) => {
    await page.goto(origin + '/missions/1?kind=own&lang=en&vehicleTable&aaoGrid&patients=16');
    await page.selectOption('#mw-layout', 'sim');
    const aao = page.locator('.mw-live[data-panel=aao]');
    await aao.locator('input[type=search]').fill('Police');
    const rule = aao.locator('a.aao_btn:visible');
    await expect(rule).toHaveCount(1);
    await expect(rule).toHaveCSS('background-color', 'rgb(14, 59, 110)');
    await rule.click();
    expect(await page.evaluate(() => window.__nativeActions)).toBe(1);
    await aao.locator('input[type=search]').fill('');
    await aao.locator('[data-filter=match]').check();
    await expect(aao.locator('[data-fixture-available=false]:visible')).toHaveCount(0);
    await expect(aao.locator('[accesskey=k]')).toHaveCount(1);
    // Rules without a shortcut carry an empty accesskey and show no empty brackets.
    const plain = aao.locator('a.aao_btn[accesskey=""]').first();
    expect(await plain.evaluate(node => getComputedStyle(node, '::after').content)).toMatch(/^(none|normal)$/);
});

test('arrival margin has a fixed 30 second boundary and never estimates from a distance', async ({ page }) => {
    await page.goto(origin + '/missions/1?kind=own&vehicleTable&lang=en');
    await page.locator('#mission_progress_info').evaluate(node => {
        node.append(Object.assign(document.createElement('span'), { id: 'mission_countdown_sample', textContent: '01:00' }));
    });
    const travel = page.locator('.alarm_distance_0_1');
    for (const [seconds, expected] of [['01:01', 'After estimated end'], ['01:00', 'Close'], ['00:30', 'Close'], ['00:29', 'Before estimated end']]) {
        await travel.evaluate((node, value) => node.textContent = value, seconds);
        await expect(travel).toHaveAttribute('data-mw-arrival', expected);
    }
    await travel.evaluate(node => node.textContent = '0.5 km');
    await expect(travel).not.toHaveAttribute('data-mw-arrival');
});

test('unmapped native content stays reachable without shrinking the mission layout', async ({ page }) => {
    await page.setViewportSize({ width: 1208, height: 797 });
    await page.goto(origin + '/missions/1?kind=alliance&vehicleTable&lang=de');
    await page.selectOption('#mw-layout', 'sim');
    const area = page.locator('#mw-area');
    const height = await area.evaluate(el => el.clientHeight);
    await page.locator('#col_left').evaluate(col => {
        const extra = document.createElement('div');
        extra.style.height = '275px';
        extra.append(Object.assign(document.createElement('button'), { type: 'button', id: 'extra', textContent: 'Extra' }));
        col.append(extra);
    });
    expect(await area.evaluate(el => el.clientHeight)).toBe(height);
    await expect(page.locator('.vehicle_checkbox').first()).toBeInViewport();
    await page.locator('#extra').scrollIntoViewIfNeeded();
    await expect(page.locator('#extra')).toBeInViewport();
});

test('first vehicle and wrapped dispatch buttons fit the initial viewport in each bundled layout', async ({ page }) => {
    await page.addInitScript(() => {
        for (const key of ['firstResponder', 'vehicleSuggestion', 'clearSelection']) {
            localStorage.setItem('lssr2:game.test:feature.' + key, 'true');
        }
    });
    await page.goto(origin + '/missions/1?kind=alliance&lang=de&vehicleTable&firstResponder=own&unitTables&patients=16&manyVehicles&aaoGrid&distance&gameFrame&theme=dark');
    const bar = page.locator('.mw-panel[data-panel=dispatch]');
    const inspect = stripTypeScriptTypes(readFileSync(new URL('../scripts/inspect-ui.mts', import.meta.url), 'utf8'));
    for (const [width, height] of [[1208, 747], [828, 587], [580, 700]]) {
        await page.setViewportSize({ width, height });
        for (const id of ['native', 'sim', 'compact', 'overview']) {
            await page.selectOption('#mw-layout', id);
            await expect(page.locator('.vehicle_checkbox').first(), id + ' at ' + width).toBeInViewport();
            expect(await page.evaluate(inspect)).toMatchObject({
                mission: { restyled: true, vehicleList: true, firstVehicleInView: true },
            });
            await expect.poll(() => bar.evaluate(el => Math.max(el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight))).toBeLessThan(2);
            expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        }
    }
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('resizing keeps the first vehicle in view until the player scrolls', async ({ page }) => {
    await page.addInitScript(() => {
        for (const key of ['firstResponder', 'vehicleSuggestion', 'clearSelection']) {
            localStorage.setItem('lssr2:game.test:feature.' + key, 'true');
        }
    });
    await page.goto(origin + '/missions/1?kind=own&lang=nl&vehicleTable&unitTables&vehicleNeeds&liveBar&firstResponder=own&gameFrame&aaoGrid&patients=16&distance&manyVehicles');
    await page.selectOption('#mw-layout', 'overview');
    const panel = page.locator('.mw-panel[data-panel=vehicles]');
    const first = panel.locator('.vehicle_checkbox').first();
    for (const [width, height] of [[1024, 768], [1280, 720], [900, 600]]) {
        await page.setViewportSize({ width, height });
        await expect(first).toBeInViewport();
    }
    // When the whole short list fits, the browser clamps scrollTop to zero by itself.
    await page.goto(origin + '/missions/1?kind=own&lang=nl&vehicleTable&unitTables&vehicleNeeds&missionMeta&firstResponder=own&gameFrame&aaoGrid&patients=16');
    await page.selectOption('#mw-layout', 'overview');
    await expect(first).toBeInViewport();
    await page.setViewportSize({ width: 1920, height: 1080 });
    await expect.poll(() => panel.evaluate(node => node.scrollTop)).toBe(0);
    await page.setViewportSize({ width: 888, height: 617 });
    await expect(first).toBeInViewport();
    await panel.evaluate(node => { node.scrollTop = 0; });
    await page.setViewportSize({ width: 900, height: 600 });
    await expect(first).not.toBeInViewport();
    expect(await panel.evaluate(node => node.scrollTop)).toBe(0);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('SimModus keeps demand and care beside the fleet and retains the original notice', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(origin + '/missions/1?kind=own&lang=de&unitTables&vehicleTable&aaoGrid&gameFrame&distance&vehicleNeeds&patients=16&shared');
    const original = await page.locator('#missing_text').elementHandle();
    await page.selectOption('#mw-layout', 'sim');
    const row = page.locator('#mission-form .mission_vehicle_label').first();
    await expect(row).toBeInViewport();
    await expect.poll(() => row.evaluate(el => el.getBoundingClientRect().top)).toBeLessThan(440);
    const left = page.locator('#mw-area [data-mw-path="0"]');
    await expect(left.locator('[data-panel=care].mw-panel')).toBeVisible();
    await expect(left.locator('.mw-comparison > div').first()).toHaveText('ELW 1 2');
    await left.locator('.mw-original-notice').click();
    await expect(page.locator('#missing_text')).toBeVisible();
    await left.locator('.mw-original-notice').click();
    await page.locator('#missing_text').evaluate(node => node.append(Object.assign(document.createElement('button'), { textContent: 'Extra' })));
    await expect(page.locator('#missing_text button')).toBeVisible();
    await page.selectOption('#mw-layout', 'native');
    expect(await page.locator('#missing_text').evaluate((node, source) => node === source, original)).toBe(true);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('standalone layouts keep the viewport when the game resets the host height to auto', async ({ page }) => {
    await page.goto(origin + '/missions/1?kind=alliance&lang=de&vehicleTable&unitTables&patients=16&manyVehicles&aaoGrid');
    const host = page.locator('#iframe-inside-container');
    await host.evaluate(el => { (el as HTMLElement).style.height = 'auto'; });
    for (const [width, height] of [[1280, 900], [960, 760]]) {
        await page.setViewportSize({ width, height });
        for (const id of ['sim', 'overview', 'compact', 'native']) {
            await page.selectOption('#mw-layout', id);
            await expect(page.locator('.mw-stage'), id + ' at ' + width).toHaveCSS('height', (height - 32) + 'px', { timeout: 1500 });
            await expect(page.locator('.vehicle_checkbox').first()).toBeInViewport();
            if (id === 'sim') {
                const tabs = page.locator('.mw-sim-frame > .mw-tabs > .mw-tabbar button');
                await tabs.first().click();
                await expect(tabs.first()).toHaveAttribute('aria-selected', 'true');
                await tabs.nth(1).click();
                await expect(page.locator('.vehicle_checkbox').first()).toBeInViewport();
            }
        }
    }
    expect(await host.evaluate(el => (el as HTMLElement).style.height)).toBe('auto');
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

for (const language of ['de', 'en', 'nl']) {
    test('reply variables insert current person counts without sending in ' + language, async ({ page }) => {
        await page.addInitScript(() => {
            localStorage.setItem('lssr2:game.test:feature.replyTemplates', 'true');
            localStorage.setItem('lssr2:game.test:mission.replyTemplates', JSON.stringify([{
                name: 'Sample', text: '{patients_with_open_needs}/{prisoners}/{affected_people}/{first_arrival}',
            }]));
        });
        await page.goto(origin + '/missions/1?kind=alliance&lang=' + language);
        await page.evaluate(() => {
            document.getElementById('col_left')!.insertAdjacentHTML('beforeend',
                '<div id="patient_full_view"><div class="mission_patient"><div class="alert-danger">RTW</div></div></div>'
                + '<div id="prisoner_full_view"><div class="mission_prisoner">A</div></div>'
                + '<div class="alert"><span id="tooltip-affected_people"></span>12 people</div>');
        });
        await page.locator('.mw-reply-templates select').selectOption({ index: 1 });
        await expect(page.locator('#mission_reply_content')).toHaveValue('1/1/12/');
        await page.selectOption('#mw-layout', 'sim');
        await expect(page.locator('#mission_reply_content')).toHaveValue('1/1/12/');
        expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
    });
}

test('late native people panels rebind after replacement and survive changing layouts', async ({ page }) => {
    await page.goto(origin + '/missions/1?kind=alliance&lang=en');
    await page.selectOption('#mw-layout', 'sim');
    await page.evaluate(() => {
        document.getElementById('col_left')!.insertAdjacentHTML('beforeend',
            '<div id="patient_full_view"><div class="mission_patient"><div class="alert-warning">RTW</div></div></div>'
            + '<div class="alert"><span id="tooltip-affected_people"></span>12 people</div>');
    });
    const patients = page.locator('.mw-live[data-panel=patients] #patient_full_view');
    await expect(patients.locator('[data-mwp-state=needs]')).toHaveCount(1);
    const counts = page.locator('.mw-live[data-panel=care] .mwp-counts');
    await expect(counts).toContainText('12');
    await page.locator('#tooltip-affected_people').evaluate(node => {
        node.closest('.alert')!.outerHTML = '<div class="alert"><span id="tooltip-affected_people"></span>17 people</div>';
    });
    await expect(counts).toContainText('17');
    await patients.evaluate(list => {
        list.outerHTML = '<div id="patient_full_view"><div class="mission_patient">Sample</div></div>';
    });
    await expect(patients.locator('[data-mwp-state=stopped]')).toHaveCount(1);
    await page.selectOption('#mw-layout', 'overview');
    await expect(page.locator('#tooltip-affected_people')).toHaveCount(1);
    await expect(patients).toHaveCount(1);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('forwarded navigation follows the replacement link and stops when the game removes it', async ({ page }) => {
    await page.goto(origin + '/missions/1?liveBar&lang=de');
    const next = page.locator('#mission_next_mission_btn');
    const arrow = page.locator('.mw-navigation [data-mw-nav=next]');
    await next.evaluate(node => {
        node.addEventListener('click', event => { event.preventDefault(); document.title = 'stale'; });
        const fresh = document.createElement('a');
        fresh.id = node.id;
        fresh.textContent = 'Weiter (7)';
        fresh.addEventListener('click', event => { event.preventDefault(); document.title = 'current'; });
        node.replaceWith(fresh);
    });
    await arrow.click();
    await expect(page).toHaveTitle('current');
    await expect(next).toBeHidden();
    await expect(arrow.locator('.mw-nav-count')).toHaveText('7');
    await expect(arrow).toHaveAccessibleName('Nächster 7');
    await next.evaluate(node => { node.textContent = 'Weiter (12)'; });
    await expect(arrow).toHaveAccessibleName('Nächster 12');
    await page.setViewportSize({ width: 900, height: 640 });
    await page.selectOption('#mw-layout', 'sim');
    await expect(arrow).toHaveAccessibleName('Nächster 12');
    const previous = page.locator('.mw-navigation [data-mw-nav=previous]');
    await expect(previous).toHaveAccessibleName('Vorheriger');
    expect((await previous.boundingBox())!.width).toBeGreaterThanOrEqual(24);
    await next.evaluate(node => node.remove());
    await expect(arrow).toBeHidden();
});

test('empty native columns do not scroll the mission header and extra links remain reachable', async ({ page }) => {
    await page.goto(origin + '/missions/1?kind=alliance&lang=de&vehicleTable&unitTables&patients=16&manyVehicles&distance&gameFrame&aaoGrid');
    for (const [width, height] of [[1440, 900], [828, 587]]) {
        await page.setViewportSize({ width, height });
        for (const layout of ['native', 'compact', 'overview', 'sim']) {
            await page.selectOption('#mw-layout', layout);
            expect(await page.locator('.mw-host').evaluate(el => el.scrollHeight - el.clientHeight)).toBe(0);
        }
    }
    await page.locator('#col_left').evaluate(col => col.insertAdjacentHTML('beforeend',
        '<div class="alert alert-info"><a href="#info">Additional information</a></div>'));
    const link = page.getByText('Additional information');
    await link.scrollIntoViewIfNeeded();
    await expect(link).toBeInViewport();
});

test('keyboard focus follows clear and undo', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('lssr2:game.test:feature.clearSelection', 'true'));
    await page.goto(origin + '/missions/1?kind=own&vehicleTable&lang=en');
    await page.locator('input.vehicle_checkbox:enabled').first().check();
    const clear = page.locator('[data-mw-action=clear]');
    const undo = page.locator('[data-mw-action=undo]');
    await expect(clear).toBeEnabled();
    await clear.press('Enter');
    await expect(undo).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(clear).toBeFocused();
});

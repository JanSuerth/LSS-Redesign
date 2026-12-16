import { expect, test, type Page } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture } from './read-fixture.ts';

const missionUrl = 'https://www.leitstellenspiel.de/missions/1?scheduled&vehicleNeeds&unitTables&vehicleTable&kind=own&lang=de';
const panelSelector = '#mw-area .mw-live[data-panel=missing]';
const tableSelector = panelSelector + ' .mw-planned-needs table';
const countdownSelector = '#mission_countdown_start_in_sample';
let script: string;

test.beforeAll(async () => { script = await buildV2(); });
test.beforeEach(async ({ context }) => {
    await context.route('**/*', route => fulfillFixture(route, new URL(route.request().url()).pathname, {
        '/missions/1': 'mission.html',
    }));
});

async function open(page: Page, { narrow = false, noForm = false } = {}) {
    await page.setViewportSize({ width: narrow ? 960 : 1440, height: 900 });
    await page.addInitScript(({ source, noForm }) => {
        document.addEventListener('DOMContentLoaded', () => {
            // The deferred fixture script creates the native countdown and tables before the runtime starts.
            clearInterval(window.__countdownTimer);
            clearInterval(window.__unitTimer);
            document.getElementById('mission_countdown_start_in_sample')!.textContent = '00:02:00';
            const left = document.getElementById('col_left')!;
            const requirement = [...left.childNodes].find(node => node.nodeValue?.startsWith('Benötigte ELW 1:'))!;
            requirement.nodeValue = 'Benötigte ELW 1: 4';
            left.append(document.createElement('br'), 'Benötigte Polizeimotorräder: 1',
                document.createElement('br'), 'Benötigte MEK-Fahrzeuge: 2');
            left.append(document.createElement('br'), 'Benötigtes Personal: 3', document.createElement('br'));
            document.querySelector('#mission_vehicle_at_mission a[vehicle_type_id]')!.setAttribute('vehicle_type_id', '3');
            for (const [index, eta] of ['00:01:59', '00:02:00', '00:02:01'].entries()) {
                const cell = document.getElementById('vehicle_drive_' + (index + 1))!;
                cell.closest('tr')!.querySelector('a[vehicle_type_id]')!.setAttribute('vehicle_type_id', '3');
                cell.textContent = eta;
            }
            const selected = document.querySelector<HTMLInputElement>('#mission-form .vehicle_checkbox')!;
            selected.setAttribute('vehicle_type_id', '3');
            selected.checked = true;
            const form = document.getElementById('mission-form')!;
            form.addEventListener('submit', event => {
                event.preventDefault();
                window.__nativeActions++;
            });
            document.getElementById('mission_alarm_btn')!.addEventListener('click', () => window.__nativeActions++);
            if (noForm) form.remove();
        });
        window.unsafeWindow = window;
        new Function(source)();
    }, { source: script, noForm });
    await page.goto(missionUrl + (narrow ? '&theme=dark' : '&theme=light'));
    if (!noForm) await page.locator('#mw-layout').selectOption('sim');
}

function row(page: Page, label: string) {
    return page.locator(tableSelector + ' tbody tr').filter({ hasText: label }).locator('th, td');
}

test('counts on-scene units and includes arrivals exactly at the start', async ({ page }) => {
    await open(page);
    const table = page.locator(tableSelector);
    await expect(table).toBeVisible();
    await expect(table.getByRole('columnheader')).toHaveCount(5);
    await expect(table.getByRole('columnheader', { name: 'Pünktlich' })).toBeVisible();
    await expect(table).not.toContainText('Personal');
    // Columns are requirement, total, on scene, en route by start, and estimated remaining.
    await expect(row(page, 'ELW 1')).toHaveText(['ELW 1', '4', '1', '2', '1']);
    await expect(row(page, 'Sonderfahrzeuge')).toHaveText(['Sonderfahrzeuge', '2', '?', '?', '?']);
    await expect(page.locator('#mission-form .vehicle_checkbox').first()).toBeChecked();
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('the 960px drawer updates when a matching unit loses its ETA', async ({ page }) => {
    await open(page, { narrow: true });
    const left = page.locator('#mw-sim-left');
    const drawer = page.locator('.mw-sim-rail').getByRole('button', { name: 'Nachforderungen' });
    await expect(left).toBeHidden();
    await drawer.click();
    await expect(drawer).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator(tableSelector)).toBeInViewport();
    await expect(row(page, 'ELW 1')).toHaveText(['ELW 1', '4', '1', '2', '1']);
    expect(await page.locator(tableSelector + ' thead th').evaluateAll(cells => cells.every(cell =>
        cell.clientHeight <= parseFloat(getComputedStyle(cell).lineHeight) + 11))).toBe(true);
    expect(await left.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);

    await page.locator('#vehicle_drive_3').evaluate(cell => {
        cell.removeAttribute('sortvalue');
        cell.textContent = '';
    });
    await expect(row(page, 'ELW 1')).toHaveText(['ELW 1', '4', '1', '?', '?']);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('a live notice takes precedence and the planned values disappear at zero', async ({ page }) => {
    await open(page);
    const panel = page.locator(panelSelector);
    const table = page.locator(tableSelector);
    await expect(table).toBeVisible();

    await page.locator('#col_left').evaluate(left => {
        const notice = document.createElement('div');
        notice.id = 'missing_text';
        notice.className = 'alert alert-danger alert-missing-vehicles';
        notice.textContent = 'Aktuelle Nachforderung: 1 ELW 1';
        left.append(notice);
    });
    const notice = panel.locator('#missing_text');
    await expect(notice).toBeVisible();
    await expect(notice).toHaveText('Aktuelle Nachforderung: 1 ELW 1');
    await expect(table).toBeHidden();

    await notice.evaluate(el => { el.setAttribute('hidden', ''); });
    await expect(table).toBeVisible();
    await page.locator(countdownSelector).evaluate(el => { el.textContent = '00:00:00'; });
    await expect(table).toBeHidden();
    await expect(panel.locator('.mw-empty')).toBeVisible();
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('a scheduled mission without a vehicle form still displays native requirements', async ({ page }) => {
    await open(page, { noForm: true });
    await expect(page.locator('#mission-form')).toHaveCount(0);
    await expect(page.locator('#col_left')).toBeVisible();
    await expect(page.locator('#col_left')).toContainText('Benötigte ELW 1: 4');
    await expect(page.locator(countdownSelector)).toBeVisible();
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('arrivals change the estimate and only vehicles on scene fulfil a planned requirement', async ({ page }) => {
    await open(page);
    const elw = row(page, 'ELW 1');
    await expect(page.locator(panelSelector + ' .mw-planned-needs small')).toContainText('1 × ELW 1');
    await page.locator(countdownSelector).evaluate(el => { el.textContent = '00:02:01'; });
    await expect(elw).toHaveText(['ELW 1', '4', '1', '3', '0']);
    const line = page.locator(tableSelector + ' tr').filter({ hasText: 'ELW 1' });
    await expect(line).toHaveAttribute('data-coverage', 'pending');
    const count = page.locator('.mw-sim-rail [data-rail=missing] b');
    const openCount = await page.locator(tableSelector + ' [data-coverage]:not([data-coverage=met])').count();
    await expect(count).toHaveText(String(openCount));
    await page.locator('#mission_vehicle_driving .building_list_fms').evaluateAll(nodes => {
        for (const node of nodes) node.classList.replace('building_list_fms_3', 'building_list_fms_4');
    });
    await expect(elw).toHaveText(['ELW 1', '4', '4', '0', '0']);
    await expect(line).toHaveAttribute('data-coverage', 'met');
    await expect(count).toHaveText(String(openCount - 1));
    await expect(page.locator(panelSelector + ' .mw-needs-met')).toHaveCount(0);
});

test('ordinary missions only report all met with a positive game state and no live notice', async ({ page }) => {
    await page.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, script);
    await page.goto('https://www.leitstellenspiel.de/missions/1?kind=own&lang=de&vehicleNeeds&vehicleTable');
    await page.selectOption('#mw-layout', 'sim');
    const met = page.locator(panelSelector + ' .mw-needs-met');
    const notice = page.locator('#missing_text');
    await notice.evaluate(el => { el.setAttribute('hidden', ''); });
    await expect(page.locator(panelSelector + ' .mw-empty')).toBeVisible();
    await expect(met).toHaveCount(0);
    await page.locator('#mission_general_info img').first().evaluate(img => img.setAttribute('src', '/images/test_gruen.png'));
    await expect(met).toContainText('Alle Anforderungen erfüllt');
    await notice.evaluate(el => { el.removeAttribute('hidden'); });
    await expect(met).toHaveCount(0);
    await expect(page.locator(panelSelector + ' .mw-comparison')).toBeVisible();
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('rebinds the start clock and removes the forecast when the game removes it', async ({ page }) => {
    await open(page);
    const clock = page.locator(countdownSelector);
    await expect(page.locator(tableSelector)).toBeVisible();
    await clock.evaluate(el => {
        const replacement = el.cloneNode(false);
        replacement.textContent = '00:01:00';
        el.replaceWith(replacement);
    });
    await expect(row(page, 'ELW 1')).toHaveText(['ELW 1', '4', '1', '0', '3']);
    await clock.evaluate(el => el.remove());
    await expect(page.locator(tableSelector)).toHaveCount(0);
});

test('ignores a spanning link row but keeps vehicles with missing type data unknown', async ({ page }) => {
    await open(page);
    const elw = row(page, 'ELW 1');
    const scene = page.locator('#mission_vehicle_at_mission');
    await expect(elw).toHaveText(['ELW 1', '4', '1', '2', '1']);
    await scene.evaluate(table => {
        const cell = (table as HTMLTableElement).tBodies[0].insertRow().insertCell();
        cell.colSpan = 6;
        cell.append(Object.assign(document.createElement('a'), { href: '#', textContent: 'More' }));
        table.querySelector('a[vehicle_type_id]')!.setAttribute('vehicle_type_id', '4');
    });
    await expect(elw).toHaveText(['ELW 1', '4', '0', '2', '2']);
    await expect(scene.getByText('More')).toHaveCount(1);
    await scene.evaluate(table => {
        const cell = (table as HTMLTableElement).tBodies[0].insertRow().insertCell();
        cell.append(Object.assign(document.createElement('span'), { className: 'building_list_fms building_list_fms_4' }));
    });
    await expect(elw).toHaveText(['ELW 1', '4', '?', '2', '?']);
});

test('an absent driving table means no arrivals until the game adds it', async ({ page }) => {
    await open(page);
    const elw = row(page, 'ELW 1');
    await expect(elw).toHaveText(['ELW 1', '4', '1', '2', '1']);
    await page.locator('#mission_vehicle_driving').evaluate(table => {
        const parent = table.parentElement!;
        table.remove();
        document.addEventListener('restore-driving', () => parent.append(table), { once: true });
    });
    await expect(elw).toHaveText(['ELW 1', '4', '1', '0', '3']);
    await page.evaluate(() => document.dispatchEvent(new Event('restore-driving')));
    await expect(elw).toHaveText(['ELW 1', '4', '1', '2', '1']);
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

test('German planned police requirements use both MEK vehicle types and motorcycles', async ({ page }) => {
    await open(page);
    await page.locator('#mission_vehicle_driving a[vehicle_type_id]').evaluateAll(links => {
        links.forEach((link, index) => link.setAttribute('vehicle_type_id', String([81, 82, 95][index])));
    });
    await expect(row(page, 'MEK-Fahrzeuge')).toHaveText(['MEK-Fahrzeuge', '2', '0', '2', '0']);
    await expect(row(page, 'Polizeimotorräder')).toHaveText(['Polizeimotorräder', '1', '0', '0', '1']);
});

test('a hidden deadline stops both forecasts and a replacement clock can take over', async ({ page }) => {
    await open(page);
    const scheduled = page.locator(countdownSelector);
    const planned = page.locator(tableSelector);
    const available = page.locator('#mission-form .alarm_distance_0_1');
    const driving = page.locator('#vehicle_drive_1');
    await expect(available).toHaveAttribute('data-mw-arrival', 'Bis zum Start');
    await expect(driving).toHaveAttribute('data-mw-arrival', 'Bis zum Start');
    await scheduled.evaluate(el => {
        const end = document.createElement('span');
        end.id = 'mission_countdown_current';
        end.textContent = '00:01:00';
        document.getElementById('mission_progress_info')!.append(end);
        (el as HTMLElement).style.display = 'none';
    });
    await expect(planned).toBeHidden();
    await expect(available).toHaveAttribute('data-mw-arrival', 'Vor Einsatzende');
    await expect(driving).toHaveAttribute('data-mw-arrival', 'Nach Einsatzende');
    const end = page.locator('#mission_countdown_current');
    await end.evaluate(el => el.setAttribute('hidden', ''));
    await expect(available).not.toHaveAttribute('data-mw-arrival');
    await expect(driving).not.toHaveAttribute('data-mw-arrival');
    await expect(available).toHaveAttribute('data-mw-time', '0:10');
    await scheduled.evaluate(el => {
        const next = el.cloneNode(true) as HTMLElement;
        next.style.display = '';
        el.replaceWith(next);
    });
    await expect(planned).toBeVisible();
    await expect(driving).toHaveAttribute('data-mw-arrival', 'Bis zum Start');
    await scheduled.evaluate(el => el.classList.add('hidden'));
    await expect(planned).toBeHidden();
    await expect(driving).not.toHaveAttribute('data-mw-arrival');
    expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
});

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { build } from 'esbuild';

// Read-only logic of the v2 SimModus mission window (#156 step 3): model, vehicle planner and reply templates. The
// modules are bundled on their own and put on the synthetic mission fixture; nothing is mounted.
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const origin = 'https://game.test';
const flags = 'unitTables&vehicleTable&aaoGrid&gameFrame&distance&vehicleNeeds&patients&shared&supplies&missionMeta';
const host = 'www.leitstellenspiel.de';
let bundle;

test.beforeAll(async () => {
    const result = await build({
        stdin: {
            contents: `import { readSimModel } from './model.js'; import { planSimVehicles } from './plan.js';
                import { fillTemplate, validTemplates } from './template.js';
                window.sim = { readSimModel, planSimVehicles, fillTemplate, validTemplates };`,
            resolveDir: fileURLToPath(new URL('../src/v2/modules/sim/', import.meta.url)),
        },
        bundle: true,
        format: 'iife',
        write: false,
        logLevel: 'silent',
    });
    bundle = result.outputFiles[0].text;
});

test.beforeEach(async ({ context }) => {
    // The fixture counts arrivals and countdowns down every second; the expected times hold only while they stand still.
    await context.addInitScript(() => { window.setInterval = () => 0; });
    await context.route(/^https:\/\/game\.test\//u, route => {
        const { pathname } = new URL(route.request().url());
        const files = { '/missions/1': ['tests/fixtures/mission.html', 'text/html'],
            '/fixture/native.js': ['tests/fixtures/native.js', 'application/javascript'],
            '/fixture/native.css': ['tests/fixtures/native.css', 'text/css'] };
        const file = files[pathname];
        return file ? route.fulfill({ body: read(file[0]), contentType: file[1] }) : route.fulfill({ status: 404 });
    });
});

async function open(page, extra = '') {
    await page.goto(`${origin}/missions/1?kind=own&lang=de&${flags}${extra}`);
    await page.addScriptTag({ content: bundle });
    // The fixture draws its extras after load.
    await page.waitForFunction(() => document.querySelector('.vehicle_checkbox') && document.querySelector('#mission_vehicle_driving tbody tr'));
}

// Plain data of the model: node references become booleans so the result can cross to the test.
const plain = model => JSON.parse(JSON.stringify(model, (key, value) => (value instanceof Node ? true : value)));

test('the model reads the mission, needs, vehicles, AAO, patients and assigned vehicles from the native markup', async ({ page }) => {
    await open(page);
    const model = await page.evaluate(() => {
        const model = window.sim.readSimModel(document);
        return {
            number: model.number, title: model.title, percent: model.percent, state: model.state, shared: model.shared,
            needs: model.needs, missingShown: model.missingShown,
            people: model.people.map(item => [item.label, item.value, item.tone]),
            vehicles: model.vehicles.length, firstVehicle: { key: model.vehicles[0].key, name: model.vehicles[0].name, checked: model.vehicles[0].checked,
                time: model.vehicles[0].time, station: model.vehicles[0].station },
            tabs: model.vehicleTabs.length,
            aao: model.aao.length, aaoNames: model.aao.slice(0, 2).map(rule => rule.name), aaoCategories: model.aaoCategories.length,
            patients: model.patients.map(patient => ({ name: patient.name, percent: patient.percent, needs: patient.needs, tone: patient.tone })),
            patientSummary: model.patientSummary,
            care: model.care.shown ? model.care.needs : null,
            assigned: model.assigned.map(item => ({ name: item.name, type: item.type, driving: item.driving, eta: item.eta, crew: item.crew, owner: item.owner })),
            controls: { alarm: model.controls.alarm instanceof HTMLElement, reply: model.controls.replyField instanceof HTMLElement,
                share: model.controls.share instanceof HTMLElement, loadMore: model.controls.loadMore },
        };
    });
    expect(model.number).toBe('1');
    expect(model.title).toBe('Übung im Gerätehaus');
    expect(model.percent).toBe(25);
    expect(model.shared).toBe(true);
    expect(model.missingShown).toBe(true);
    expect(model.needs).toEqual([
        { kind: 'vehicles', label: 'ELW 1', amount: 2, countText: '2' },
        { kind: 'vehicles', label: 'ELW 2', amount: 1, countText: '1' },
        { kind: 'vehicles', label: 'Drehleiter (DLK 23)', amount: 1, countText: '1' },
        { kind: 'personnel', label: 'Einsatzkräfte', amount: 4, countText: '4' },
    ]);
    expect(model.people).toEqual([['Fire personnel', '0', 'miss'], ['EMS personnel', '6', ''], ['Police personnel', '4', 'ok']]);
    expect(model.vehicles).toBe(8);
    expect(model.firstVehicle).toMatchObject({ key: '1', name: 'Engine 12-131', checked: false, station: 'Fire station Sampletown Centre' });
    expect(model.tabs).toBe(14);
    expect(model.aao).toBeGreaterThan(0);
    expect(model.patients).toHaveLength(3);
    expect(model.patients[0]).toMatchObject({ name: 'Sample A.', percent: 40, needs: ['NEF'], tone: 'r' });
    expect(model.patients[1]).toMatchObject({ name: 'Sample B.', percent: 0, needs: [] });
    expect(model.patientSummary).toBe('3');
    expect(model.care).toEqual([{ label: 'Betreuungshelfer', amount: 3 }, { label: 'Verpflegungshelfer', amount: 1 }]);
    expect(model.assigned).toHaveLength(5);
    expect(model.assigned.filter(item => item.driving).map(item => item.eta)).toEqual(['00:07:55', '00:19:01', '01:02:03']);
    expect(model.assigned[0]).toMatchObject({ name: 'Florian Sampletown 80-18-03', type: 'MTW', crew: '1', owner: 'Coordinator72' });
    expect(model.controls).toMatchObject({ alarm: false, reply: true, share: false });
});

test('the model of a page without any game markup is empty, not an error', async ({ page }) => {
    await page.goto(`${origin}/missions/1?kind=own&lang=de`);
    await page.addScriptTag({ content: bundle });
    const model = await page.evaluate(() => {
        const empty = new DOMParser().parseFromString('<!doctype html><title>x</title>', 'text/html');
        const model = window.sim.readSimModel(empty);
        return { needs: model.needs, vehicles: model.vehicles.length, assigned: model.assigned.length, patients: model.patients.length,
            percent: model.percent ?? null, title: model.title, state: model.state };
    });
    expect(model).toEqual({ needs: [], vehicles: 0, assigned: 0, patients: 0, percent: null, title: '', state: 'r' });
});

test('building the model changes no native node and triggers no native action', async ({ page }) => {
    await open(page);
    const result = await page.evaluate(() => {
        const events = [];
        for (const type of ['click', 'submit', 'focusin', 'change', 'input']) document.addEventListener(type, () => events.push(type), true);
        const records = [];
        const observer = new MutationObserver(list => records.push(...list));
        observer.observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
        const before = document.documentElement.outerHTML;
        // Property writes (checked, value, selectedIndex) change no markup and fire no event, so they are compared too.
        const formState = () => JSON.stringify([...document.querySelectorAll('input, select, textarea')]
            .map(field => [field.value, field.checked, field.disabled, field.selectedIndex]));
        const fields = formState();
        const focus = document.activeElement;
        const actions = window.__nativeActions;
        window.sim.readSimModel(document);
        window.sim.readSimModel(document);
        const takeRecords = observer.takeRecords();
        return { events, mutations: records.length + takeRecords.length, same: before === document.documentElement.outerHTML,
            fieldsKept: fields === formState(), fieldCount: document.querySelectorAll('input, select, textarea').length > 0, focusKept: focus === document.activeElement, actions: window.__nativeActions - actions };
    });
    expect(result).toEqual({ events: [], mutations: 0, same: true, fieldsKept: true, fieldCount: true, focusKept: true, actions: 0 });
});

test('the planner picks the nearest free vehicles for the open needs and ticks nothing', async ({ page }) => {
    await open(page);
    const result = await page.evaluate(host => {
        // Synthetic vehicle types: engine 1-8 are ELW 1, ELW 2, ELW 1, ladder, other, other, ELW 1, ladder.
        const types = [3, 34, 3, 2, 28, 1, 3, 85];
        for (const [index, box] of document.querySelectorAll('input.vehicle_checkbox').entries()) box.setAttribute('vehicle_type_id', String(types[index]));
        const keys = plan => plan.picks.map(pick => pick.key);
        const fresh = window.sim.planSimVehicles(window.sim.readSimModel(document), host);
        // A vehicle the player already ticked counts first and is not picked again.
        document.querySelectorAll('input.vehicle_checkbox')[6].checked = true;
        const ticked = window.sim.planSimVehicles(window.sim.readSimModel(document), host);
        document.querySelectorAll('input.vehicle_checkbox')[6].checked = false;
        // A disabled vehicle is skipped.
        document.querySelectorAll('input.vehicle_checkbox')[3].disabled = true;
        const disabled = window.sim.planSimVehicles(window.sim.readSimModel(document), host);
        // Other needs than the mission's: a patient's NEF by exact type name; an unknown label stays open.
        document.querySelectorAll('input.vehicle_checkbox')[3].disabled = false;
        const wanted = window.sim.planSimVehicles(window.sim.readSimModel(document), host, [{ label: 'Drehleiter', amount: 2 }, { label: 'Zauberwagen', amount: 1 }]);
        return {
            fresh: keys(fresh), freshOpen: fresh.open,
            ticked: keys(ticked), tickedOpen: ticked.open.map(item => [item.label, item.afterSelection, item.afterPicks]),
            disabled: keys(disabled), disabledOpen: disabled.open.map(item => [item.label, item.afterPicks]),
            wanted: keys(wanted), wantedOpen: wanted.open.map(item => [item.label, item.afterPicks, item.unknown]),
            checkedNow: [...document.querySelectorAll('input.vehicle_checkbox')].filter(box => box.checked).length,
            actions: window.__nativeActions,
        };
    }, host);
    // Fewer vehicle types first: ladder (2 types), ELW 2 (3 types), ELW 1 (5 types).
    expect(result.fresh).toEqual(['4', '2', '1', '3']);
    expect(result.freshOpen.map(item => [item.label, item.afterSelection, item.afterPicks])).toEqual([['Drehleiter (DLK 23)', 1, 0], ['ELW 2', 1, 0], ['ELW 1', 2, 0]]);
    expect(result.ticked).toEqual(['4', '2', '1']);
    expect(result.tickedOpen).toEqual([['Drehleiter (DLK 23)', 1, 0], ['ELW 2', 1, 0], ['ELW 1', 1, 0]]);
    // Without the ladder 4 the other ladder (type 85) is taken.
    expect(result.disabled).toEqual(['8', '2', '1', '3']);
    expect(result.wanted).toEqual(['4', '8']);
    expect(result.wantedOpen).toEqual([['Drehleiter', 0, false], ['Zauberwagen', 1, true]]);
    expect(result.checkedNow).toBe(0);
    expect(result.actions).toBe(0);
});

test('template placeholders come from the model, in German and Dutch names, and unknown ones stay', async ({ page }) => {
    await open(page);
    const result = await page.evaluate(() => {
        // One of the driving vehicles belongs to the player: the game shows a recall link in its row.
        const rows = document.querySelectorAll('#mission_vehicle_driving tbody tr');
        for (const row of [rows[0], rows[1]]) {
            row.cells[row.cells.length - 1].insertAdjacentHTML('beforeend', '<a href="/vehicles/9/backalarm">Recall</a>');
        }
        document.getElementById('missionH1').textContent = '[Verband] Übung im Gerätehaus';
        const model = window.sim.readSimModel(document);
        const fill = text => window.sim.fillTemplate(text, model);
        return {
            de: fill('{einsatz} | {fortschritt} | {fehlt} | {patienten} | {meine_fahrzeuge} | {ankunft}'),
            en: fill('{mission} | {progress} | {missing} | {patients} | {my_vehicles} | {arrival}'),
            nl: fill('{inzet} {voortgang} {ontbreekt} {mijn_voertuigen} {aankomst}'),
            unknown: fill('{unbekannt} {} {Einsatz} {ort}!'),
            valid: [window.sim.validTemplates([{ name: 'A', text: 'x' }]), window.sim.validTemplates([{ name: 'A', text: 'x' }, { name: 'A', text: 'y' }]),
                window.sim.validTemplates([{ name: ' A', text: 'x' }]), window.sim.validTemplates('x'), window.sim.validTemplates([{ name: 'A', text: 'x', more: 1 }])],
        };
    });
    const needs = '2 ELW 1, 1 ELW 2, 1 Drehleiter (DLK 23), 4 Einsatzkräfte';
    expect(result.de).toBe(`Übung im Gerätehaus | 25 % | ${needs} | 3 | Florian Sampletown 80-18-03, Florian Sampletown 01-27W-01 HLP | 00:19:01`);
    expect(result.en).toBe(result.de);
    expect(result.nl).toBe(`Übung im Gerätehaus 25 % ${needs} Florian Sampletown 80-18-03, Florian Sampletown 01-27W-01 HLP 00:19:01`);
    expect(result.unknown).toBe('{unbekannt} {} {Einsatz} !');
    expect(result.valid).toEqual([true, false, false, false, false]);
});

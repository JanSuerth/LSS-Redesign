import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import { build } from 'esbuild';

// Pure logic of the v2 SimModus mission window (#156 steps 1-2): needs, icons and mission type data. The modules
// are bundled on their own and put on the page of the synthetic mission fixture; nothing is mounted.
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const origin = 'https://game.test';
let bundle;
let typeRequests;
let typeResponse;

test.beforeAll(async () => {
    const result = await build({
        stdin: {
            contents: `import * as needs from './needs.js'; import * as icons from './icons.js'; import * as types from './types.js';
                window.sim = { needs, icons, types };`,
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
    typeRequests = 0;
    typeResponse = () => ({ body: JSON.stringify([
        { id: '1', name: 'Synthetic fire', average_credits: 500, chances: { nef: 30, never: 0, always: 100 },
            additional: { possible_patient_min: 1, possible_patient: 3, expansion_missions_ids: [2, 'x'], followup_missions_ids: [3], subsequent_missions_ids: [3, 4] } },
        { id: '1/ab', name: 'Synthetic expansion' },
        { name: 'No id' },
    ]), contentType: 'application/json' });
    await context.route(/^https:\/\/game\.test\//u, route => {
        const { pathname } = new URL(route.request().url());
        if (pathname === '/einsaetze.json') {
            typeRequests++;
            return route.fulfill(typeResponse());
        }
        const files = { '/missions/1': ['tests/fixtures/mission.html', 'text/html'],
            '/fixture/native.js': ['tests/fixtures/native.js', 'application/javascript'],
            '/fixture/native.css': ['tests/fixtures/native.css', 'text/css'] };
        const file = files[pathname];
        return file ? route.fulfill({ body: read(file[0]), contentType: file[1] }) : route.fulfill({ status: 404 });
    });
});

async function open(page) {
    await page.goto(`${origin}/missions/1?kind=own&vehicleNeeds&lang=de`);
    await page.addScriptTag({ content: bundle });
}

test('editions: police hosts use the data of their main edition', async ({ page }) => {
    await open(page);
    const result = await page.evaluate(() => {
        const { needs } = window.sim;
        const types = host => needs.vehicleTypes(host).typesByLabel.get('elw 1');
        return {
            main: types('www.leitstellenspiel.de'),
            police: types('polizei.leitstellenspiel.de'),
            other: types('www.meldkamerspel.com'),
            fire: needs.vehicleTypes('www.missionchief.com').typesByLabel.get('firetruck'),
            patrol: needs.simVehicleTypes('police.missionchief.com').typesByLabel.get('patrol car'),
            crewMain: needs.crewMax('www.leitstellenspiel.de', 0),
            crewPolice: needs.crewMax('polizei.leitstellenspiel.de', '0'),
            crewUnknown: needs.crewMax('www.leitstellenspiel.de', 99999),
        };
    });
    expect(result.main).toEqual([3, 34, 78, 128, 129]);
    expect(result.police).toEqual(result.main);
    expect(result.other).toBeUndefined();
    expect(result.fire).toEqual([0, 1, 13, 18, 30, 33, 48]);
    expect(result.patrol).toEqual([10]);
    expect(result.crewMain).toBe(9);
    expect(result.crewPolice).toBe(9);
    expect(result.crewUnknown).toBeUndefined();
});

test('needs are parsed from the native mission markup', async ({ page }) => {
    await open(page);
    const needs = await page.evaluate(() => window.sim.needs.parseNeeds(document));
    expect(needs.enhanced).toBe(false);
    expect(needs.vehicles).toEqual([
        { label: 'ELW 1', amount: 2, countText: '2' },
        { label: 'ELW 2', amount: 1, countText: '1' },
        { label: 'Drehleiter (DLK 23)', amount: 1, countText: '1' },
    ]);
    expect(needs.personnel).toEqual([{ label: 'Einsatzkräfte', amount: 4, countText: '4' }]);
    expect(await page.evaluate(() => window.sim.needs.readCount('1.234'))).toBe(1234);

    // A sentence without a count is left out instead of leaving a hole in the list.
    const withText = await page.evaluate(() => {
        document.querySelector('#missing_text [data-requirement-type="vehicles"]').innerHTML
            = '<b>Benötigte Fahrzeuge:</b> 2 ELW 1, ELW 2: 1. Weitere Kräfte unterwegs.';
        return window.sim.needs.parseNeeds(document).vehicles;
    });
    expect(withText).toStrictEqual([{ label: 'ELW 1', amount: 2, countText: '2' }, { label: 'ELW 2', amount: 1, countText: '1' }]);
});

test('LSS-Manager replaces the alert: nothing is read, as in v1', async ({ page }) => {
    await open(page);
    const needs = await page.evaluate(() => {
        document.getElementById('missing_text').setAttribute('data-raw-html', '<div>manager</div>');
        return window.sim.needs.parseNeeds(document.getElementById('missing_text'));
    });
    expect(needs).toEqual({ enhanced: true, vehicles: [], personnel: [] });
});

test('icons build an SVG without markup parsing', async ({ page }) => {
    await open(page);
    const icon = await page.evaluate(() => {
        const svg = window.sim.icons.createIcon(document, 'caret-left');
        const empty = window.sim.icons.createIcon(document, '<img src=x onerror=alert(1)>');
        return { ns: svg.namespaceURI, box: svg.getAttribute('viewBox'), hidden: svg.getAttribute('aria-hidden'),
            d: svg.querySelector('path').getAttribute('d').startsWith('M165.66'), emptyD: empty.querySelector('path').getAttribute('d'),
            kids: empty.children.length };
    });
    expect(icon).toEqual({ ns: 'http://www.w3.org/2000/svg', box: '0 0 256 256', hidden: 'true', d: true, emptyD: '', kids: 1 });
});

test('mission types load once a day and a failed load gives nothing', async ({ page }) => {
    const valid = typeResponse;
    await open(page);
    const load = () => page.evaluate(() => window.sim.types.loadMissionTypes({ hostname: location.hostname }));
    const first = await load();
    expect(first['1']).toEqual({ name: 'Synthetic fire', credits: 500, chances: { nef: 30 }, patientsMin: 1, patients: 3,
        expansions: [2], followups: [3, 4] });
    expect(first['1/ab'].name).toBe('');
    expect(typeRequests).toBe(1);
    // Second page load on the same day: served from the cache.
    await open(page);
    expect(await load()).toEqual(first);
    expect(typeRequests).toBe(1);
    expect(await page.evaluate(() => Object.keys(localStorage).filter(key => key.startsWith('lssr2:')))).toContain('lssr2:game.test:missionTypes');

    // A failed load resolves to null, stores nothing and is retried on the next page load.
    await page.evaluate(() => localStorage.clear());
    typeResponse = () => ({ status: 500, body: 'no' });
    await open(page);
    expect(await load()).toBeNull();
    expect(await page.evaluate(() => localStorage.length)).toBe(0);
    // Within one page the failure is shared: a redraw does not ask again.
    expect(await load()).toBeNull();
    expect(typeRequests).toBe(2);
    typeResponse = () => ({ body: 'not json', contentType: 'application/json' });
    await open(page);
    expect(await load()).toBeNull();
    expect(typeRequests).toBe(3);
    // Concurrent calls share one request.
    await page.evaluate(() => localStorage.clear());
    typeResponse = valid;
    await open(page);
    const both = await page.evaluate(() => Promise.all([1, 2].map(() => window.sim.types.loadMissionTypes({ hostname: location.hostname }))));
    expect(both[0]).toEqual(first);
    expect(both[1]).toEqual(first);
    expect(typeRequests).toBe(4);
    // Blocked storage does not throw: the loaded types still serve the page.
    const blocked = await page.evaluate(() => window.sim.types.loadMissionTypes({ hostname: location.hostname,
        storage: { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } } }));
    expect(blocked).toEqual(first);
    expect(typeRequests).toBe(5);
});

test('mission type keys, credit factor and chance names', async ({ page }) => {
    await open(page);
    const result = await page.evaluate(() => {
        const { types } = window.sim;
        document.body.insertAdjacentHTML('beforeend', '<span class="credit-modifier-event">Event x2,5</span>');
        return [types.missionTypeKey({ typeId: '205', overlays: 'ab', overlayIndex: '' }),
            types.missionTypeKey({ typeId: '2', overlays: '', overlayIndex: '0' }),
            types.missionTypeKey({ typeId: 'x', overlays: '', overlayIndex: '' }),
            types.creditFactor(document), types.chanceNames('polizei.leitstellenspiel.de').nef,
            Object.keys(types.chanceNames('www.nowhere.test')).length];
    });
    expect(result).toEqual(['205/ab', '2-0', '', '×2,5', 'NEF', 0]);
});

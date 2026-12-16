import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';
import { fulfillFixture, readFixture } from './read-fixture.ts';

// Synthetic game controls before the desktop starts. Keep references and handlers on the original nodes.
const search = '<form class="navbar-form" id="map_adress_search_form"><input class="form-control" id="map_adress_search" placeholder="Search map"></form>';
const map = `
<div id="map_outer"><div id="map"><div class="leaflet-control-container">
    <div class="leaflet-top leaflet-left">
        <div class="leaflet-control-zoom leaflet-bar leaflet-control">
            <a class="leaflet-control-zoom-in" href="#">+</a><a class="leaflet-control-zoom-out" href="#">−</a>
        </div>
        <div class="leaflet-bar leaflet-control map-expand-button" style="width:30px;height:30px;background-color:white"></div>
    </div>
    <div class="leaflet-top leaflet-right">
        <div class="leaflet-bar leaflet-control dropdown map-filters-container"><div>
            <button type="button" class="map-filters-btn btn dropdown-toggle" id="dropdownMapFiltersBtn" aria-expanded="false">
                <img alt="" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Cpath d='M2 4H22L14 12V18H10V12Z'/%3E%3C/svg%3E">
            </button>
            <ul id="map_filters" class="map-filters dropdown-menu dropdown-menu-right checkbox-menu allow-focus">
                ${['Missions', 'Stations', 'Alliance members'].map(name =>
                    `<li class="filter_list__element"><label><input type="checkbox" checked>${name}</label></li>`).join('')}
            </ul>
        </div></div>
    </div>
    <div class="leaflet-bottom leaflet-left"><div class="leaflet-control-scale leaflet-control">
        <div class="leaflet-control-scale-line" style="width:75px">500 m</div>
    </div></div>
</div></div></div>
<script>{
    const form = document.getElementById('map_adress_search_form');
    const filter = document.getElementById('dropdownMapFiltersBtn');
    const list = document.getElementById('map_filters');
    const controls = [form, form.elements[0], filter, list, list.querySelector('input'),
        document.querySelector('.leaflet-control-zoom-in'), document.querySelector('.map-expand-button')];
    form.onsubmit = event => { event.preventDefault(); window.__nativeActions++; };
    filter.onclick = () => filter.setAttribute('aria-expanded', String(filter.parentElement.classList.toggle('open')));
    list.onchange = () => window.__nativeActions++;
    for (const button of controls.slice(-2)) button.onclick = event => { event.preventDefault(); window.__nativeActions++; };
    window.originalMapControls = () => controls.every(node => node.isConnected);
}</script>`;

const styles = `<style>
#map { position:relative; overflow:hidden }
.leaflet-top,.leaflet-bottom { position:absolute; pointer-events:none; z-index:1000 }
.leaflet-top { top:0 } .leaflet-bottom { bottom:0 } .leaflet-left { left:0 } .leaflet-right { right:0 }
.leaflet-control { position:relative; pointer-events:auto; float:left; clear:both; margin:10px }
.leaflet-bar a { display:block; width:30px; height:30px; text-align:center; background:white }
.map-filters-btn { width:44px; height:44px }
.dropdown-menu { display:none; position:absolute; right:0; top:100%; min-width:160px; background:white; list-style:none }
.open > .dropdown-menu { display:block }
</style>`;
const overview = readFixture('overview.html').replace('</nav>', search + '</nav>')
    .replace('<body>', styles + '<body>').replace(/<div id="map_outer">.*<\/div>/u, map);

let script: string;
test.beforeAll(async () => { script = await buildV2(); });

for (const width of [1280, 960]) for (const theme of ['light', 'dark']) {
    test(`native map controls stay usable beside the grip at ${width}px in ${theme}`, async ({ page }) => {
        await page.setViewportSize({ width, height: 860 });
        await page.route('https://game.test/**', route => {
            const { pathname } = new URL(route.request().url());
            return pathname === '/' ? route.fulfill({ contentType: 'text/html', body: overview }) : fulfillFixture(route, pathname, {});
        });
        await page.addInitScript(({ script, width }) => {
            if (width === 960) {
                const tree = { type: 'split', direction: 'row', shares: [1, 2], children: [
                    { type: 'stack', panels: ['map'], active: 0 }, { type: 'stack', panels: ['missions'], active: 0 }] };
                localStorage.setItem('lssr2:game.test:desktop.layout', JSON.stringify({ version: 1, tree }));
            }
            window.unsafeWindow = window;
            new Function(script)();
        }, { script, width });
        await page.goto(`https://game.test/?theme=${theme}`);
        const tile = page.locator('#lssr-tile-map');
        const input = tile.locator('#map_adress_search');
        const filter = tile.locator('#dropdownMapFiltersBtn');
        const list = tile.locator('#map_filters');
        await expect(input).toBeVisible();
        await expect(page.locator('#map_adress_search_form')).toHaveCount(1);
        await expect(list).toBeHidden();
        await input.fill('Test street');
        await input.press('Enter');
        await expect(filter).toHaveAccessibleName('Map filters');
        await filter.press('Space');
        await expect(list).toBeVisible();
        await expect(list.getByLabel('Missions')).toBeInViewport();
        if (process.env.MAP_SHOTS) await tile.locator('..').screenshot({ path: `.local/map-${width}-${theme}.png` });
        const box = async (selector: string) => (await page.locator(selector).boundingBox())!;
        const grip = await box('[data-active="map"] > .lssr-handle');
        const field = await box('#map_adress_search');
        const button = await box('#dropdownMapFiltersBtn');
        const menu = await box('#map_filters');
        const zoom = await box('.leaflet-control-zoom');
        const expand = await box('.map-expand-button');
        const scale = await box('.leaflet-control-scale-line');
        const panel = await box('#lssr-tile-map');
        expect(grip.x + grip.width).toBeLessThanOrEqual(field.x);
        expect(Math.abs(grip.y - field.y)).toBeLessThan(12);
        expect(field.x + field.width).toBeLessThanOrEqual(button.x + 1);
        expect(Math.abs(field.y - button.y)).toBeLessThan(8);
        expect(menu.y).toBeGreaterThanOrEqual(field.y + field.height - 1);
        expect(menu.x).toBeGreaterThanOrEqual(panel.x);
        expect(menu.x + menu.width).toBeLessThanOrEqual(zoom.x);
        expect(panel.x + panel.width - zoom.x).toBeLessThan(80);
        expect(Math.abs(zoom.x - expand.x)).toBeLessThan(12);
        expect(expand.y).toBeGreaterThanOrEqual(zoom.y + zoom.height);
        expect(scale.x - panel.x).toBeLessThan(32);
        expect(panel.y + panel.height - scale.y).toBeLessThan(60);
        await list.getByLabel('Missions').uncheck();
        await filter.click();
        await expect(list).toBeHidden();
        await tile.locator('.leaflet-control-zoom-in').click();
        await tile.locator('.map-expand-button').click();
        await expect(input).toHaveValue('Test street');
        expect(await page.evaluate(() => window.__nativeActions)).toBe(4);
        expect(await page.evaluate('window.originalMapControls()')).toBe(true);
    });
}

test('a short stacked map keeps long filter lists scrollable above the scale', async ({ page }) => {
    await page.route('https://game.test/**', route => {
        const { pathname } = new URL(route.request().url());
        return pathname === '/' ? route.fulfill({ contentType: 'text/html', body: overview.replace('alt=""', 'alt="Layers"') })
            : fulfillFixture(route, pathname, {});
    });
    await page.addInitScript(source => {
        localStorage.setItem('lssr2:game.test:skin', JSON.stringify('game'));
        const tree = { type: 'stack', panels: ['map', 'missions'], active: 0 };
        localStorage.setItem('lssr2:game.test:desktop.layout', JSON.stringify({ version: 1, tree }));
        window.unsafeWindow = window;
        new Function(source)();
    }, script);
    await page.goto('https://game.test/');
    await page.addStyleTag({ content: '#lssr-desktop { width:240px; height:186px; }' });
    const button = page.locator('#dropdownMapFiltersBtn');
    await expect(button).toHaveAccessibleName('Layers');
    const list = page.locator('#map_filters');
    await list.evaluate(node => {
        for (let i = 0; i < 12; i++) node.append(node.lastElementChild!.cloneNode(true));
    });
    await button.click();
    const menu = (await list.boundingBox())!;
    const scale = (await page.locator('.leaflet-control-scale-line').boundingBox())!;
    expect(menu.y + menu.height).toBeLessThanOrEqual(scale.y);
    expect(menu.x).toBeLessThan(20);
    const last = list.getByRole('checkbox').last();
    await last.uncheck();
    await expect(last).toBeInViewport();
    expect(await list.evaluate(node => node.scrollTop)).toBeGreaterThan(0);
});

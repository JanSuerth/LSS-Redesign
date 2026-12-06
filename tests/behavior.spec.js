import { test, expect } from '@playwright/test';
import { prepare, version } from './harness.js';

for (const language of ['en', 'de']) {
    for (const framed of [false, true]) {
        for (const width of [390, 1280]) {
            test(`mission: ${language}, ${framed ? 'frame' : 'standalone'}, ${width}px`, async ({ context, page }) => {
                const harness = await prepare(context);
                await page.setViewportSize({ width, height: 900 });
                await page.goto(`https://game.test/${framed ? 'frame' : 'missions/1'}?lang=${language}&theme=auto&sticky=1`);
                const view = framed ? page.frameLocator('iframe') : page;
                const facts = view.locator('.lssw-scheduled-facts');
                await expect(facts).toBeVisible();
                await expect(facts.locator('dt')).toHaveText(language === 'de' ? ['Beginn in', 'Startzeit', 'Dauer', 'Verdienst']
                    : ['Starts in', 'Start time', 'Duration', 'Reward']);
                await expect(facts.locator('time')).toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}T/);
                const countdown = facts.locator('span');
                const before = Number(await countdown.textContent());
                await expect.poll(async () => Number(await countdown.textContent())).toBeLessThan(before);
                const frame = framed ? page.frames().find(frame => frame.url().includes('/missions/')) : page.mainFrame();
                expect(await countdown.evaluate(node => node === window.__nativeCountdown)).toBe(true);
                await expect.poll(() => frame.evaluate(() => window.__stickyResizes)).toBeGreaterThan(0);
                await expect(view.locator('.lssw-scheduled-mission tbody td').first()).toHaveText('2');
                await view.getByRole('button', { name: 'Native dispatch control', exact: true }).click();
                expect(await frame.evaluate(() => window.__nativeActions)).toBe(1);
                await page.emulateMedia({ colorScheme: 'dark' });
                await expect(view.locator('body')).toHaveClass(/dark/);
                await expect(view.locator('.mission_header_info')).toHaveCSS('background-color', 'rgb(36, 44, 55)');
                await page.emulateMedia({ colorScheme: 'light' });
                await expect(view.locator('.mission_header_info')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
                expect(await frame.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
                const boxes = await view.locator('#col_left, #col_right').evaluateAll(nodes => nodes.map(node => {
                    const r = node.getBoundingClientRect(); return { x: r.x, y: r.y };
                }));
                if (await frame.evaluate(() => innerWidth >= 1200)) expect(Math.abs(boxes[0].y - boxes[1].y)).toBeLessThan(2);
                else expect(boxes[1].y).toBeGreaterThan(boxes[0].y);
                await frame.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'off'));
                await expect(facts).toHaveCount(0);
                await expect(view.locator('#col_left > span')).toBeVisible();
                expect(await view.locator('#col_left > span').evaluate(node => node === window.__nativeCountdown)).toBe(true);
                await frame.evaluate(() => GM_setValue(`${location.origin}:ansichtsmodus`, 'layout'));
                await expect(facts).toBeVisible();
                await expect(view.locator('[data-native-action]')).toHaveCount(3);
                expect(harness.errors).toEqual([]);
                expect(harness.unexpected).toEqual([]);
            });
        }
    }
}

for (const { kind, theme } of [{ kind: 'own', theme: 'light' }, { kind: 'alliance', theme: 'dark' }]) {
    test(`dispatch workflow: ${kind} mission, ${theme} theme`, async ({ browserName, context, page }) => {
        const harness = await prepare(context);
        await page.setViewportSize({ width: 1280, height: 600 });
        const sticky = kind === 'alliance' ? 'fixed' : '1';
        await page.goto(`https://game.test/missions/1?kind=${kind}&theme=${theme}&lang=de&sticky=${sticky}`);

        const goToVehicles = page.getByRole('button', { name: 'Zur Fahrzeugliste' });
        const goToRules = page.getByRole('button', { name: 'Zur AAO' });
        const vehicleForm = page.locator('#mission-form');
        const rules = page.locator('#mission-aao-group');
        const firstVehicle = page.getByRole('checkbox', { name: 'Übungs-Löschfahrzeug 1', exact: true });
        const counter = page.locator('#vehicle_amount');
        const header = page.locator('.mission_header_info');
        const columnTops = () => page.locator('#col_left, #col_right')
            .evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().top));

        await expect(goToVehicles).toBeVisible();
        const [leftTop, rightTop] = await columnTops();
        expect(Math.abs(leftTop - rightTop)).toBeLessThan(2);
        await expect(header).toHaveCSS('background-color', theme === 'dark' ? 'rgb(36, 44, 55)' : 'rgb(255, 255, 255)');
        await expect(page.locator('.lssw-scheduled-facts')).toHaveCount(0);
        await expect(page.locator('#new_mission_reply')).toHaveCount(kind === 'alliance' ? 1 : 0);
        await expect.poll(() => page.evaluate(() => window.__stickyResizes)).toBeGreaterThan(0);

        await goToVehicles.focus();
        await page.keyboard.press('Enter');
        await expect(vehicleForm).toBeFocused();
        // WebKit's default on macOS uses Option+Tab for controls outside text fields.
        const nextControl = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab';
        await page.keyboard.press(nextControl);
        await expect(firstVehicle).toBeFocused();
        const headerBounds = await header.boundingBox();
        expect((await firstVehicle.boundingBox()).y).toBeGreaterThanOrEqual(headerBounds.y + headerBounds.height - 1);
        await expect(counter).toHaveText('0');
        expect(await page.evaluate(() => window.__nativeActions)).toBe(0);
        await page.keyboard.press('Space');
        await expect(counter).toHaveText('1');
        await expect(page.getByRole('button', { name: 'Alarmieren' })).toBeVisible();

        await page.setViewportSize({ width: 1199, height: 600 });
        const [stackedLeft, stackedRight] = await columnTops();
        expect(stackedRight).toBeGreaterThan(stackedLeft);
        await goToRules.click();
        await expect(rules).toBeFocused();
        await expect(counter).toHaveText('1');
        await page.evaluate(() => GM_setValue(`${location.origin}:einsatzSpalten`, false));
        await expect(goToVehicles).toHaveCount(0);
        await expect(vehicleForm).not.toHaveAttribute('tabindex');
        await expect(firstVehicle).toBeChecked();
        await expect(counter).toHaveText('1');
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
        expect(harness.errors).toEqual([]);
        expect(harness.unexpected).toEqual([]);
    });
}

test('mission lightbox preserves native geometry and keeps its iframe and controls', async ({ context, page }) => {
    const harness = await prepare(context);
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('https://game.test/');
    await page.evaluate(() => {
        const box = document.createElement('div');
        box.id = 'lightbox_box';
        box.style.cssText = 'position:fixed;left:35px;top:50px;width:1195px;height:700px;border:1px solid;z-index:10005';
        const iframe = document.createElement('iframe');
        iframe.title = 'Embedded mission';
        iframe.className = 'lightbox_iframe';
        iframe.style.cssText = 'width:1193px;height:698px';
        iframe.src = '/missions/1?kind=own&nativeLightbox&longVehicles';
        box.append(iframe);
        document.body.append(box);
        window.__missionFrame = iframe;
    });

    const lightbox = page.locator('#lightbox_box');
    const iframe = lightbox.locator('iframe');
    const frame = iframe.contentFrame();
    const dispatch = frame.getByRole('button', { name: 'Dispatch', exact: true });
    await expect(dispatch).toBeVisible();
    const wrapper = frame.locator('#iframe-inside-container');
    await expect(wrapper).toHaveCSS('width', '1193px');
    const nativeBox = { x: 35, y: 50, width: 1195, height: 700 };
    const nativeFrame = { x: 36, y: 51, width: 1193, height: 698 };
    expect(await lightbox.boundingBox()).toEqual(nativeBox);
    expect(await iframe.boundingBox()).toEqual(nativeFrame);
    await expect(dispatch).toBeInViewport();
    await expect(frame.getByRole('button', { name: 'Close', exact: true })).toBeInViewport();
    const counter = frame.locator('#vehicle_amount');
    await frame.getByRole('checkbox', { name: 'Training engine 1', exact: true }).check();
    await expect(counter).toHaveText('1');

    await page.evaluate(() => GM_setValue(`${location.origin}:einsatzfensterOptik`, false));
    await expect(frame.locator('body')).not.toHaveClass(/lssw-mission/);
    expect(await lightbox.boundingBox()).toEqual(nativeBox);
    expect(await iframe.boundingBox()).toEqual(nativeFrame);
    await page.evaluate(() => GM_setValue(`${location.origin}:einsatzfensterOptik`, true));
    await expect(frame.locator('body')).toHaveClass(/lssw-mission/);
    await expect(counter).toHaveText('1');
    expect(await iframe.evaluate(node => node === window.__missionFrame)).toBe(true);
    await page.setViewportSize({ width: 1024, height: 680 });
    expect(await lightbox.boundingBox()).toEqual(nativeBox);
    expect(await iframe.boundingBox()).toEqual(nativeFrame);
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

for (const bridge of [false, true]) {
    test(`overview: native controls, keyboard tabs, resize and restore (${bridge ? 'Pages' : 'bundled'})`, async ({ context, page }) => {
        const harness = await prepare(context, { bridge });
        await page.goto('https://game.test/');
        await expect(page.locator('.lssw-workspace')).toBeVisible();
        await page.getByRole('button', { name: 'Native mission control' }).click();
        expect(await page.evaluate(() => window.__nativeActions)).toBe(1);
        await page.getByRole('tab', { name: 'Missions' }).focus();
        await page.keyboard.press('ArrowRight');
        await expect(page.getByRole('tab', { name: 'Buildings' })).toBeFocused();
        await page.getByRole('button', { name: 'Native building control' }).click();
        expect(await page.evaluate(() => window.__nativeActions)).toBe(2);
        await expect.poll(() => page.evaluate(() => window.__mapResizes)).toBeGreaterThan(0);
        await page.setViewportSize({ width: 390, height: 900 });
        await expect(page.locator('.lssw-workspace')).toHaveCount(0);
        await expect(page.locator('#native-overview > #map_outer')).toBeVisible();
        await expect(page.locator('#main_container > footer')).toBeVisible();
        await page.setViewportSize({ width: 1280, height: 900 });
        await expect(page.locator('.lssw-workspace')).toBeVisible();
        await page.locator('.lssw-view > summary').click();
        await page.getByRole('button', { name: 'Original view', exact: true }).click();
        await expect(page.locator('.lssw-workspace')).toHaveCount(0);
        await expect(page.locator('body')).not.toHaveClass(/lssw-tone/);
        expect(harness.errors).toEqual([]);
        expect(harness.unexpected).toEqual([]);
    });

    test(`preferences: tabs, reload, mission frame and origin isolation (${bridge ? 'Pages' : 'bundled'})`, async ({ context, page }) => {
        const harness = await prepare(context, { bridge });
        const second = await context.newPage();
        const other = await context.newPage();
        const mission = await context.newPage();
        await Promise.all([page.goto('https://game.test/'), second.goto('https://game.test/'), other.goto('https://other-game.test/'), mission.goto('https://game.test/frame')]);
        await expect(second.locator('.lssw-workspace')).toBeVisible();
        await expect(other.locator('.lssw-workspace')).toBeVisible();
        await expect(mission.frameLocator('iframe').locator('.lssw-scheduled-facts')).toBeVisible();
        await page.locator('.lssw-view > summary').click();
        await page.getByRole('button', { name: 'Wide', exact: true }).click();
        await expect(second.locator('.lssw-workspace')).toHaveAttribute('data-width', 'wide');
        await second.locator('.lssw-view > summary').click();
        await expect(second.getByRole('button', { name: 'Wide', exact: true })).toHaveAttribute('aria-pressed', 'true');
        await expect(other.locator('.lssw-workspace')).toHaveAttribute('data-width', 'standard');
        await page.getByLabel('Show key details in the header', { exact: true }).uncheck();
        await expect(mission.frameLocator('iframe').locator('.lssw-scheduled-facts')).toHaveCount(0);
        await expect(mission.frameLocator('iframe').locator('.lssw-scheduled-mission')).toBeVisible();
        await page.getByRole('button', { name: 'Original view', exact: true }).click();
        await expect(second.locator('.lssw-workspace')).toHaveCount(0);
        await expect(mission.frameLocator('iframe').locator('body')).not.toHaveClass(/lssw-mission/);
        await expect(other.locator('.lssw-workspace')).toBeVisible();
        await second.reload();
        await expect(second.locator('.lssw-view')).toBeVisible();
        await expect(second.locator('.lssw-workspace')).toHaveCount(0);
        expect(harness.errors).toEqual([]);
        expect(harness.unexpected).toEqual([]);
    });
}

test('Pages bridge queues a manual follow-up and keeps request throttling', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true, holdFirstUpdate: true });
    await page.goto('https://game.test/');
    await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
    await expect.poll(() => harness.requests.filter(r => r.path === '/installer.user.js').length).toBe(1);
    await page.locator('.lssw-view > summary').click();
    await page.getByRole('button', { name: 'Check for updates', exact: true }).click();
    harness.releaseFirstUpdate();
    await expect(page.locator('.lssw-update-notice [role="status"]')).toHaveText('LSS-Redesign is up to date.');
    const updates = await page.evaluate(() => window.__transportRequests.filter(r => r.url.endsWith('/installer.user.js')));
    expect(updates).toHaveLength(2);
    expect(updates[1].at - updates[0].at).toBeGreaterThanOrEqual(1000);
    expect(harness.requests.some(r => r.path === '/layout-release.json')).toBe(true);
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

test('invalid module integrity falls back to the bundled layout', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true, badModule: true });
    await page.goto('https://game.test/');
    await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'bundled');
    await expect(page.locator('.lssw-workspace')).toHaveCount(1);
    expect(harness.unexpected).toEqual([]);
});

test('individual switches restore native requirements and keep unrelated features enabled', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    const mission = await context.newPage();
    await page.goto('https://game.test/');
    await mission.goto('https://game.test/missions/1');
    await expect(mission.locator('.lssw-scheduled-facts')).toBeVisible();
    await page.locator('.lssw-view > summary').click();
    for (const [label, target, className] of [
        ['Restyle mission cards', page, 'lssw-mission-cards'],
        ['Restyle game buttons', mission, 'lssw-game-buttons'],
        ['Quick links to dispatch rules and vehicle list', mission, 'lssw-mission-columns'],
    ]) {
        const toggle = page.getByLabel(label, { exact: true });
        await toggle.uncheck();
        await expect(target.locator('body')).not.toHaveClass(new RegExp(className));
        await expect(mission.locator('.lssw-scheduled-facts')).toBeVisible();
        await toggle.check();
        await expect(target.locator('body')).toHaveClass(new RegExp(className));
    }
    await page.getByLabel('Collapsible vehicle requirements', { exact: true }).uncheck();
    await expect(mission.locator('.lssw-scheduled-mission')).toHaveCount(0);
    await expect(mission.locator('#col_left')).toContainText('Required vehicles: 2');
    await expect(mission.locator('.lssw-scheduled-facts')).toBeVisible();
    await page.getByLabel('Collapsible vehicle requirements', { exact: true }).check();
    await expect(mission.locator('.lssw-scheduled-mission')).toBeVisible();
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

test('Pages bridge rejects writes outside the current origin and malformed preferences', async ({ context, page }) => {
    const harness = await prepare(context, { bridge: true });
    await page.goto('https://game.test/');
    await expect(page.locator('html')).toHaveAttribute('data-lssw-runtime', 'pages');
    await page.evaluate(() => {
        const target = document.getElementById('lss-redesign-pages-runtime');
        for (const args of [
            ['set', 'https://other-game.test:ansichtsmodus', 'off'],
            ['set', 'https://other-game.test:lssw-update-notice-v1', '9.0.0'],
            ['set', `${location.origin}:seitenleistenbreite`, 'invalid'],
            ['set', 'unrelated-setting', true],
        ]) target.dispatchEvent(new CustomEvent('lssw-pages-request', { detail: JSON.stringify(args) }));
    });
    expect(harness.saved['https://other-game.test:ansichtsmodus']).toBeUndefined();
    expect(harness.saved['https://other-game.test:lssw-update-notice-v1']).toBeUndefined();
    expect(harness.saved['https://game.test:seitenleistenbreite']).toBeUndefined();
    expect(harness.saved['unrelated-setting']).toBeUndefined();
    await expect(page.locator('.lssw-workspace')).toHaveAttribute('data-width', 'standard');
});

for (const width of [390, 1280]) {
    for (const theme of ['light', 'dark', 'auto']) {
        test(`theme follows game: ${theme}, ${width}px`, async ({ context, page }) => {
            const harness = await prepare(context);
            await page.setViewportSize({ width, height: 900 });
            // Deliberately disagree with explicit game settings.
            await page.emulateMedia({ colorScheme: theme === 'dark' ? 'light' : 'dark' });
            await page.goto(`https://game.test/?theme=${theme}`);
            const changelogClose = page.locator('.lssw-changelog-header button');
            if (await changelogClose.isVisible()) await changelogClose.click();
            const card = page.locator('.missionSideBarEntry > .panel');
            const button = page.getByRole('button', { name: 'Native mission control' });
            const dark = 'rgb(36, 44, 55)';
            const light = 'rgb(255, 255, 255)';
            await expect(card).toHaveCSS('background-color', theme === 'light' ? light : dark);
            await expect(button).toHaveCSS('background-color', theme === 'light' ? light : dark);
            // Native runtime setting changes must apply without reload or replacing controls.
            await button.evaluate(node => { window.__themeControl = node; });
            await page.evaluate(() => { document.body.classList.add('bright', 'dark'); });
            await expect(card).toHaveCSS('background-color', light);
            await page.evaluate(() => document.body.classList.remove('bright'));
            await expect(card).toHaveCSS('background-color', dark);
            await expect(button).toHaveCSS('background-color', dark);
            expect(await button.evaluate(node => node === window.__themeControl)).toBe(true);
            await button.click();
            expect(await page.evaluate(() => window.__nativeActions)).toBe(1);
            expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
            expect(harness.errors).toEqual([]);
            expect(harness.unexpected).toEqual([]);
        });
    }
}

test('mission cards group native requirements and update patient counts in place', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved['https://game.test:changelogVersion'] = version;
    await page.goto('https://game.test/');
    const card = page.locator('.missionSideBarEntry').first();
    await card.locator('.panel-body').evaluate(body => body.insertAdjacentHTML('beforeend', `
        <div id="mission_missing_fixture">
            <div data-requirement-type="vehicles"><b>Missing vehicles:</b> 2 Firetrucks, 1 Battalion chief unit</div>
            <div data-requirement-type="personnel"><b>Missing personnel:</b> 3 HazMat</div>
            <div data-requirement-type="other"><b>Other resources:</b> 1,000 gal. Water</div>
        </div>
        <div id="mission_patients_fixture">
            <div id="patient_first"><div class="patient_progress" style="height:16px"><div class="progress-striped-inner-active"></div></div></div>
            <div id="patient_second"><div class="patient_progress" style="height:16px"></div></div>
        </div>`));
    const need = card.locator('.lssw-card-needs');
    const toggle = need.locator('summary');
    await expect(toggle).toBeVisible();
    const chevron = () => toggle.evaluate(element => getComputedStyle(element, '::after').transform);
    const collapsed = await chevron();
    expect(collapsed).not.toBe('none');
    await expect(need.locator('dd')).toHaveCount(0);
    await toggle.focus();
    await toggle.press('Enter');
    await expect(need).toHaveAttribute('open', '');
    expect(await chevron()).not.toBe(collapsed);
    await expect(need.locator('dd')).toHaveText(['2', '1', '3', '1,000 gal.']);
    await expect(card.locator('[data-requirement-type="vehicles"]')).toBeHidden();
    await expect(card.locator('#patient_first')).toBeHidden();
    const patients = card.locator('.lssw-card-patients');
    await expect(patients).toHaveText('Patients on scene · 2 · 1 in treatment');
    await patients.click();
    await expect(card.locator('#patient_first')).toBeVisible();
    await card.locator('#patient_first').evaluate(patient => patient.remove());
    await expect(patients).toHaveText('Patients on scene · 1 · 0 in treatment');
    await card.locator('[data-requirement-type="personnel"]').evaluate(group => {
        group.lastChild.textContent = ' 5 HazMat';
    });
    await expect(need.locator('dd')).toHaveText(['2', '1', '5', '1,000 gal.']);
    await page.locator('.lssw-view > summary').click();
    await page.getByRole('button', { name: 'Original view', exact: true }).click();
    await expect(need).toHaveCount(0);
    await expect(card.locator('[data-requirement-type="vehicles"]')).toBeVisible();
    expect(harness.errors).toEqual([]);
});

test('mission card patients and the patient summary keep to the progress bar column', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved['https://game.test:changelogVersion'] = version;
    await page.goto('https://game.test/');
    const card = page.locator('.missionSideBarEntry').first();
    // The game's Bootstrap gutters: a nested row pulls 15px outwards, its columns pad 15px inwards.
    await card.locator('.panel-body').evaluate(body => body.insertAdjacentHTML('beforeend', `
        <style>
            #gutter_fixture { padding-inline: 15px; }
            #gutter_fixture .row { margin-inline: -15px; }
            #gutter_fixture [class*="col-"] { padding-inline: 15px; }
        </style>
        <div id="gutter_fixture">
            <div class="progress" id="bar_fixture" style="height: 8px"></div>
            <div id="mission_patients_one" class="row">
                <div id="patient_one" class="col-md-6"><div class="patient_progress"><span></span></div></div>
            </div>
            <div id="mission_patients_many" class="row">
                <div class="col-md-12" id="mission_patient_summary_many">
                    <img alt="" class="mission_list_patient_icon"><strong>12 Patients</strong> - 12 untreated patients
                    <div class="alert alert-danger"><strong>12x</strong> We need: ambulance</div>
                </div>
            </div>
        </div>`));
    const edges = locator => locator.evaluate(element => {
        const { left, right } = element.getBoundingClientRect();
        return [Math.round(left), Math.round(right)];
    });
    const bar = await edges(card.locator('#bar_fixture'));
    const patients = card.locator('.lssw-card-patients');
    await expect(patients).toBeVisible();
    expect(await edges(patients)).toEqual(bar);
    await patients.click();
    expect((await edges(card.locator('#patient_one')))[0]).toBe(bar[0]);
    const summary = card.locator('#mission_patient_summary_many');
    await expect(summary).toBeVisible();
    expect(await edges(summary)).toEqual(bar);
    expect(await summary.evaluate(element => getComputedStyle(element).borderTopStyle)).toBe('solid');
    expect(harness.errors).toEqual([]);
});

test('a large mission list formats visible changes and defers offscreen updates', async ({ context, page }) => {
    const harness = await prepare(context);
    harness.saved['https://game.test:changelogVersion'] = version;
    await page.goto('https://game.test/?theme=dark');
    const list = page.locator('#missions-panel-body');
    await list.evaluate(root => {
        const cards = document.createDocumentFragment();
        const text = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
        window.requirementReads = 0;
        for (let index = 0; index < 650; index++) {
            const card = document.createElement('article');
            card.className = 'missionSideBarEntry';
            card.dataset.fixtureCard = index;
            card.style.minHeight = '100px';
            card.innerHTML = `
                <span class="game-marker"></span>
                <div id="mission_missing_${index}">
                    <div data-requirement-type="vehicles"><b>Missing vehicles:</b> 2 Firetrucks</div>
                </div>
                <div id="mission_patients_${index}">
                    <div id="patient_${index}"><div class="patient_progress"><span></span></div></div>
                </div>`;
            Object.defineProperties(card.querySelector('[data-requirement-type]'), {
                textContent: { get() { window.requirementReads++; return text.get.call(this); } },
                cloneNode: {
                    value(deep) {
                        window.requirementReads++;
                        return Node.prototype.cloneNode.call(this, deep);
                    },
                },
            });
            cards.append(card);
        }
        root.replaceChildren(cards);
    });
    const first = list.locator('[data-fixture-card="0"]');
    const last = list.locator('[data-fixture-card="649"]');
    await expect(first.locator('.lssw-card-needs')).toBeVisible();
    const settle = () => page.evaluate(() => new Promise(resolve => {
        requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }));
    await settle();
    const initialReads = await page.evaluate(() => window.requirementReads);
    expect(initialReads).toBeGreaterThan(0);
    expect(initialReads).toBeLessThan(30);
    await expect(last.locator('.lssw-card-needs')).toHaveCount(0);
    await expect(list.locator('.lssw-card-needs dd')).toHaveCount(0);
    await page.evaluate(() => { window.requirementReads = 0; });

    await list.evaluate(root => {
        for (const marker of root.querySelectorAll('.game-marker')) marker.textContent = 'Native status updated';
        root.querySelector('[data-fixture-card="0"] .patient_progress span').classList.add('progress-striped-inner-active');
        root.querySelector('[data-fixture-card="649"] [data-requirement-type]').lastChild.textContent = ' 7 Firetrucks';
    });
    await expect(first.locator('.lssw-card-patients')).toContainText('1 in treatment');
    await settle();
    expect(await page.evaluate(() => window.requirementReads)).toBe(0);

    await last.scrollIntoViewIfNeeded();
    await last.locator('.lssw-card-needs summary').click();
    await expect(last.locator('.lssw-card-needs dd')).toHaveText('7');
    await settle();
    await first.locator('[data-requirement-type]').evaluate(group => { group.lastChild.textContent = ' 9 Firetrucks'; });
    await first.scrollIntoViewIfNeeded();
    await first.locator('.lssw-card-needs summary').click();
    await expect(first.locator('.lssw-card-needs dd')).toHaveText('9');
    expect(harness.errors).toEqual([]);
});

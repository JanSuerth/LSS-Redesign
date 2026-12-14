import { expect, test } from '@playwright/test';
import { prepare } from './harness.ts';

for (const { origin, locale, theme, framed, status, needs, warning, unit, transport } of [
    { origin: 'https://www.leitstellenspiel.de', locale: 'de-DE', theme: 'dark', framed: true,
        status: 'in Behandlung', needs: 'mit offenem Bedarf',
        warning: 'Benötigte Fahrzeuge: RTW', unit: 'RTW', transport: 'Transport: Ja' },
    { origin: 'https://www.missionchief.co.uk', locale: 'en-GB', theme: 'light', framed: false,
        status: 'in treatment', needs: 'with outstanding needs',
        warning: 'Required vehicles: Ambulance', unit: 'Ambulance', transport: 'Transport: Yes' },
    { origin: 'https://www.meldkamerspel.com', locale: 'nl-NL', theme: 'dark', framed: false,
        status: 'in behandeling', needs: 'met openstaande behoeften',
        warning: 'Benodigde voertuigen: Ambulance', unit: 'Ambulance', transport: 'Vervoer: Ja' },
]) {
    test.describe(locale, () => {
        test.use({ locale, viewport: { width: 390, height: 800 } });

        test('adds live counts to the game patient bar and keeps its toggle', async ({ context, page }) => {
            const harness = await prepare(context, { gameOrigin: origin });
            // The game sets its page language per edition; our additions follow it.
            await page.goto(`${origin}${framed ? '/frame' : '/missions/1'}?theme=${theme}&kind=alliance&sticky=fixed&lang=${locale.slice(0, 2)}`);
            const view = framed ? page.frameLocator('iframe') : page;
            await expect(view.locator('body')).toHaveClass(/lssw-mission/);
            await expect(view.locator('.lssw-patient-stats')).toHaveCount(0);
            await view.locator('#col_left').evaluate((column, { warning, transport }) => {
                column.insertAdjacentHTML('beforeend', `
                    <div id="patient_button_form" style="margin-bottom: 10px;">
                        <span id="patient_button_text"><strong>2 Patients</strong></span>
                        <input type="button" id="toggle_button" class="btn btn-default btn-xs" value="Hide patient info">
                    </div>
                    <div id="patient_missing_requirements" class="alert alert-danger" style="display: none"></div>
                    <div id="patient_full_view">
                        <div class="mission_patient">
                            Sample A <div class="progress-striped-inner-active"><div id="mission_patients_1"></div></div>
                            <small><span class="label-left">${transport.split(' ')[0]}</span><span>${transport.split(' ')[1]}</span></small>
                        </div>
                        <div class="mission_patient">
                            Sample B <div class="alert alert-danger">${warning}</div>
                        </div>
                    </div>
                `);
                // Stand-in for the game's handler, which stores the choice and hides the cards.
                window.__nativeToggle = column.querySelector('#toggle_button')!;
                window.__nativeToggle.addEventListener('click', () => {
                    window.__nativeActions = (window.__nativeActions ?? 0) + 1;
                    const full = column.querySelector<HTMLElement>('#patient_full_view')!;
                    full.style.display = full.style.display === 'none' ? '' : 'none';
                });
            }, { warning, transport });

            const bar = view.locator('#patient_button_form');
            const stats = bar.locator('.lssw-patient-stats');
            await expect(bar).toHaveClass(/lssw-patient-bar/);
            await expect(stats).toContainText(`1 ${status}`);
            await expect(stats).toContainText(`1 ${needs}`);
            await expect(stats.locator('[data-open="true"]')).toHaveText(`1 ${needs}`);
            await expect(stats.locator('.lssw-patient-open')).toHaveText(`${unit} 1`);
            await expect(bar.locator('.lssw-patient-blocked')).toHaveCount(0);
            await expect(view.locator('details.lssw-patients, .lssw-patient-details')).toHaveCount(0);
            // Shown cards continue the bar's frame.
            const full = view.locator('#patient_full_view');
            expect(await full.evaluate(node => getComputedStyle(node).borderBottomWidth)).toBe('1px');
            expect(await bar.evaluate(node => getComputedStyle(node).borderBottomLeftRadius)).toBe('0px');
            const toggle = bar.locator('#toggle_button');
            const countsBox = (await stats.boundingBox())!;
            const toggleBox = (await toggle.boundingBox())!;
            expect(countsBox.x + countsBox.width <= toggleBox.x || countsBox.y + countsBox.height <= toggleBox.y).toBe(true);
            expect(await stats.evaluate(node => node.scrollWidth)).toBeLessThanOrEqual(await stats.evaluate(node => node.clientWidth));
            await toggle.click();
            expect(await bar.evaluate(node => getComputedStyle(node).borderBottomLeftRadius)).toBe('8px');
            expect(await toggle.evaluate(button => button === window.__nativeToggle && window.__nativeActions === 1)).toBe(true);
            await expect(view.locator('#patient_full_view')).toBeHidden();
            await expect(stats).toBeVisible();
            await toggle.click();
            await expect(view.locator('.mission_patient').first()).toBeVisible();

            await view.locator('.mission_patient').first().evaluate(patient => {
                patient.querySelector('.progress-striped-inner-active')!.classList.remove('progress-striped-inner-active');
                patient.nextElementSibling!.querySelector('.alert')!.remove();
            });
            await expect(stats).toContainText(`0 ${status}`);
            await expect(stats.locator('[data-open="false"]')).toHaveText(`0 ${needs}`);

            const original = view.locator('.mission_patient').first();
            await original.evaluate(patient => {
                patient.insertAdjacentHTML('beforebegin',
                    '<div class="alert alert-danger col-xs-12 patients-collapsed"><div class="clearfix"></div><svg data-icon="circle-chevron-up"></svg></div>');
            });
            await expect(stats).toHaveCount(0);
            await expect(bar).not.toHaveClass(/lssw-patient-bar/);
            await original.evaluate(patient => patient.previousElementSibling!.remove());
            await expect(stats).toBeVisible();

            await page.evaluate(() => window.GM_setValue(`${location.origin}:einsatzfensterOptik`, false));
            await expect(stats).toHaveCount(0);
            await expect(toggle).toBeVisible();
            await page.evaluate(() => window.GM_setValue(`${location.origin}:einsatzfensterOptik`, true));
            await expect(stats).toBeVisible();
            await original.evaluate(patient => {
                patient.nextElementSibling!.remove();
                patient.remove();
            });
            await expect(stats).toHaveCount(0);
            expect(harness.errors).toEqual([]);
            expect(harness.unexpected).toEqual([]);
        });
    });
}

test.describe('German medical commander', () => {
    test.use({ locale: 'de-DE' });

    test('warns about a missing LNA and adds it to the vehicle requirements', async ({ context, page }) => {
        const origin = 'https://www.leitstellenspiel.de';
        const harness = await prepare(context, { gameOrigin: origin });
        await page.goto(`${origin}/missions/1?theme=light&kind=own&vehicleNeeds&lang=de`);
        await expect(page.locator('body')).toHaveClass(/lssw-mission/);
        await page.locator('#col_left').evaluate(column => column.insertAdjacentHTML('beforeend', `
            <div id="patient_button_form"><span id="patient_button_text"><strong>2 Patienten</strong></span>
                <input type="button" id="toggle_button" class="btn btn-default btn-xs" value="Patienteninfos ausblenden"></div>
            <div id="patient_missing_requirements" class="alert alert-danger">2x Wir benötigen: NEF, LNA</div>
            <div id="patient_full_view">
                <div class="mission_patient">Sample A <div class="alert alert-danger">Wir benötigen: NEF, LNA</div></div>
                <div class="mission_patient">Sample B <div class="alert alert-danger">Wir benötigen: LNA</div></div>
            </div>`));
        const bar = page.locator('#patient_button_form');
        await expect(bar.locator('.lssw-patient-blocked')).toHaveText('LNA fehlt – keine Behandlung möglich');
        await expect(bar.locator('.lssw-patient-open')).toHaveText('NEF 1');
        await expect(page.locator('#patient_missing_requirements')).toBeHidden();
        await expect(page.locator('.lssw-active-needs tbody tr', { hasText: 'LNA' })).toHaveCount(1);

        await page.locator('.mission_patient .alert').evaluateAll(alerts => alerts.forEach(alert => alert.remove()));
        await expect(bar.locator('.lssw-patient-blocked')).toHaveCount(0);
        await expect(page.locator('.lssw-active-needs tbody tr', { hasText: 'LNA' })).toHaveCount(0);
        await expect(bar).not.toHaveClass(/lssw-patients-done/);

        // Every patient in treatment and nothing missing: the bar turns green.
        await page.locator('.mission_patient').evaluateAll(patients => patients.forEach(patient => patient.insertAdjacentHTML('beforeend',
            '<div class="progress-striped-inner-active"></div>')));
        await expect(bar).toHaveClass(/lssw-patients-done/);
        expect(await bar.evaluate(node => getComputedStyle(node).borderLeftColor))
            .not.toBe(await page.locator('body').evaluate(node => getComputedStyle(node).color));
        await page.locator('.mission_patient').first().evaluate(patient => patient.insertAdjacentHTML('beforeend',
            '<div class="alert alert-danger">Wir benötigen: RTW</div>'));
        await expect(bar).not.toHaveClass(/lssw-patients-done/);
        expect(harness.errors).toEqual([]);
        expect(harness.unexpected).toEqual([]);
    });
});

test('marks only new chat messages and important radio requests in background tabs', async ({ context, page }) => {
    const origin = 'https://www.meldkamerspel.com';
    const harness = await prepare(context, { gameOrigin: origin });
    await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
        document.querySelector('#chat_panel_body')!.insertAdjacentHTML('afterbegin',
            '<ul id="mission_chat_messages"><li id="fixture-chat-1">History</li></ul>');
        document.querySelector('#radio_panel_body')!.insertAdjacentHTML('afterbegin',
            '<ul id="radio_messages"></ul><ul id="radio_messages_important"><li>Previous request</li></ul>');
    }));
    await page.goto(`${origin}/?theme=dark`);
    const chat = page.getByRole('tab', { name: 'Chat', exact: true });
    const radio = page.getByRole('tab', { name: 'Radio', exact: true });
    const marked = page.locator('.lssw-tab[data-unread]');
    await expect(radio).toBeVisible();
    await expect(marked).toHaveCount(0);
    const radioWidth = await radio.evaluate(tab => tab.getBoundingClientRect().width);
    await page.locator('#radio_messages').evaluate(list => list.append(document.createElement('li')));
    await page.locator('#fixture-chat-1').evaluate(row => row.replaceWith(row.cloneNode(true)));
    await expect(marked).toHaveCount(0);

    await page.locator('#mission_chat_messages').evaluate(list =>
        list.insertAdjacentHTML('afterbegin', '<li id="fixture-chat-2">New chat message</li>'));
    await expect(chat).toHaveAttribute('aria-description', 'New chat messages');
    await expect(radio).not.toHaveAttribute('data-unread');
    await page.locator('#radio_messages_important').evaluate(list =>
        list.insertAdjacentHTML('afterbegin', '<li class="radio_message_vehicle_1">New request</li>'));
    await expect(radio).toHaveAttribute('aria-description', 'New radio requests');
    await expect(marked).toHaveCount(2);
    expect(await radio.evaluate(tab => getComputedStyle(tab, '::after').width)).toBe('8px');
    // The dot sits in room the tab keeps for it: clear of the label, and the tab does not grow (issue #21).
    expect(await radio.evaluate(tab => tab.getBoundingClientRect().width)).toBe(radioWidth);
    const gap = await radio.evaluate(tab => {
        const range = document.createRange();
        range.selectNodeContents(tab);
        const label = [...range.getClientRects()].reduce((right, rect) => Math.max(right, rect.right), 0);
        const style = getComputedStyle(tab, '::after');
        const dot = tab.getBoundingClientRect().right - parseFloat(style.insetInlineEnd || style.right) - parseFloat(style.width);
        return dot - label;
    });
    expect(gap).toBeGreaterThanOrEqual(2);

    await chat.click();
    await expect(chat).not.toHaveAttribute('aria-description');
    await page.locator('#mission_chat_messages').evaluate(list =>
        list.insertAdjacentHTML('afterbegin', '<li>Message while reading</li>'));
    await expect(chat).not.toHaveAttribute('data-unread');
    await page.locator('.radio_message_vehicle_1').evaluate(row => row.remove());
    await expect(radio).not.toHaveAttribute('data-unread');
    await page.locator('#radio_messages_important').evaluate(list =>
        list.insertAdjacentHTML('afterbegin', '<li class="radio_message_vehicle_1">Another request</li>'));
    await expect(radio).toHaveAttribute('data-unread', '');
    await chat.press('End');
    await expect(page.getByRole('tab', { name: 'LSSR', exact: true })).toBeFocused();
    await expect(radio).toHaveAttribute('data-unread', '');
    await page.keyboard.press('ArrowLeft');
    await expect(radio).toBeFocused();
    await expect(radio).not.toHaveAttribute('data-unread');

    await page.setViewportSize({ width: 800, height: 900 });
    await expect(radio).toHaveCount(0);
    await expect(page.locator('#radio_messages_important')).toContainText('Another request');
    await page.setViewportSize({ width: 1280, height: 900 });
    await expect(radio).toHaveAttribute('aria-selected', 'true');
    await expect(marked).toHaveCount(0);
    expect(harness.errors).toEqual([]);
    expect(harness.unexpected).toEqual([]);
});

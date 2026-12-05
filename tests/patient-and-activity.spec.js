import { expect, test } from '@playwright/test';
import { prepare } from './harness.js';

for (const { origin, locale, theme, framed, caption, status, needs, warning, transport } of [
    { origin: 'https://www.leitstellenspiel.de', locale: 'de-DE', theme: 'dark', framed: true,
        caption: 'Patienten vor Ort', status: 'in Behandlung', needs: 'mit offenem Bedarf',
        warning: 'Benötigte Fahrzeuge: RTW', transport: 'Transport: Ja' },
    { origin: 'https://www.missionchief.co.uk', locale: 'en-GB', theme: 'light', framed: false,
        caption: 'Patients on scene', status: 'in treatment', needs: 'with outstanding needs',
        warning: 'Required vehicles: Ambulance', transport: 'Transport: Yes' },
    { origin: 'https://www.meldkamerspel.com', locale: 'nl-NL', theme: 'dark', framed: false,
        caption: 'Patiënten ter plaatse', status: 'in behandeling', needs: 'met openstaande behoeften',
        warning: 'Benodigde voertuigen: Ambulance', transport: 'Vervoer: Ja' },
]) {
    test.describe(locale, () => {
        test.use({ locale, viewport: { width: 390, height: 800 } });

        test('summarizes live patients while preserving native controls', async ({ context, page }) => {
            const harness = await prepare(context, { gameOrigin: origin });
            await page.goto(`${origin}${framed ? '/frame' : '/missions/1'}?theme=${theme}&kind=alliance&sticky=fixed`);
            const view = framed ? page.frameLocator('iframe') : page;
            await expect(view.locator('body')).toHaveClass(/lssw-mission/);
            await expect(view.locator('.lssw-patients')).toHaveCount(0);
            await view.locator('#col_left').evaluate((column, { warning, transport }) => {
                column.insertAdjacentHTML('beforeend', `
                    <div class="mission_patient">
                        Sample A <div class="progress-striped-inner-active"><div id="mission_patients_1"></div></div>
                        <small><span class="label-left">${transport.split(' ')[0]}</span><span>${transport.split(' ')[1]}</span></small>
                        <button type="button" data-native-action>Native patient control</button>
                    </div>
                    <div class="mission_patient">
                        Sample B <div class="alert alert-danger">${warning}</div>
                        <small><span class="label-left">${transport.split(' ')[0]}</span><span>${transport.split(' ')[1]}</span></small>
                    </div>
                `);
                window.__nativePatientControl = column.querySelector('.mission_patient button');
            }, { warning, transport });

            const details = view.locator('.lssw-patients');
            const summary = details.locator('summary');
            await expect(summary).toContainText(`${caption} · 2`);
            await expect(summary).toContainText(`1 ${status}`);
            await expect(summary).toContainText(`1 ${needs}`);
            await expect(summary).not.toContainText('Sample');
            const control = view.getByRole('button', { name: 'Native patient control' });
            await expect(control).toBeHidden();
            await summary.press('Enter');
            await expect(details.getByText(`1 × ${warning}`, { exact: true })).toBeVisible();
            await expect(details.getByText(`2 × ${transport}`, { exact: true })).toBeVisible();
            await expect(control).toBeHidden();
            const individual = details.locator('.lssw-patient-details');
            await individual.press('Enter');
            await expect(individual).toHaveAttribute('aria-expanded', 'true');
            await control.click();
            expect(await control.evaluate(button => button === window.__nativePatientControl && window.__nativeActions === 1)).toBe(true);

            await view.locator('.mission_patient').first().evaluate(patient => {
                patient.querySelector('.progress-striped-inner-active').classList.remove('progress-striped-inner-active');
                patient.nextElementSibling.querySelector('.alert').remove();
            });
            await expect(summary).toContainText(`0 ${status}`);
            await expect(summary).toContainText(`0 ${needs}`);
            await expect(control).toBeVisible();

            const original = view.locator('.mission_patient').first();
            await original.evaluate(patient => {
                patient.insertAdjacentHTML('beforebegin',
                    '<div class="alert alert-danger col-xs-12 patients-collapsed"><div class="clearfix"></div><svg data-icon="circle-chevron-up"></svg></div>');
            });
            await expect(details).toHaveCount(0);
            await original.evaluate(patient => patient.previousElementSibling.classList.remove('patients-collapsed'));
            await expect(details).toHaveCount(0);
            await original.evaluate(patient => patient.previousElementSibling.remove());
            await expect(summary).toBeVisible();
            await expect(control).toBeVisible();

            await page.evaluate(() => window.GM_setValue(`${location.origin}:einsatzfensterOptik`, false));
            await expect(details).toHaveCount(0);
            await expect(control).toBeVisible();
            await page.evaluate(() => window.GM_setValue(`${location.origin}:einsatzfensterOptik`, true));
            await expect(summary).toBeVisible();
            await original.evaluate(patient => {
                patient.nextElementSibling.remove();
                patient.remove();
            });
            await expect(details).toHaveCount(0);
            expect(harness.errors).toEqual([]);
            expect(harness.unexpected).toEqual([]);
        });
    });
}

test('marks only new chat messages and important radio requests in background tabs', async ({ context, page }) => {
    const origin = 'https://www.meldkamerspel.com';
    const harness = await prepare(context, { gameOrigin: origin });
    await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
        document.querySelector('#chat_panel_body').insertAdjacentHTML('afterbegin',
            '<ul id="mission_chat_messages"><li id="fixture-chat-1">History</li></ul>');
        document.querySelector('#radio_panel_body').insertAdjacentHTML('afterbegin',
            '<ul id="radio_messages"></ul><ul id="radio_messages_important"><li>Previous request</li></ul>');
    }));
    await page.goto(`${origin}/?theme=dark`);
    const chat = page.getByRole('tab', { name: 'Chat', exact: true });
    const radio = page.getByRole('tab', { name: 'Radio', exact: true });
    const marked = page.locator('.lssw-tab[data-unread]');
    await expect(radio).toBeVisible();
    await expect(marked).toHaveCount(0);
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
    expect(await radio.evaluate(tab => getComputedStyle(tab, '::after').width)).toBe('7px');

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

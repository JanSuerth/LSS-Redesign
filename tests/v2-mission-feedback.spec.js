import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mjs';

const origin = 'https://game.test';
const mission = '/missions/1';
const slot = '<div id="infoBox"><div class="alert alert-success" id="confirmation"><button class="close" data-dismiss="alert">Close</button><span>Received</span></div></div>';
let script;
test.beforeAll(async () => { script = await buildV2(); });
test.beforeEach(async ({ context }) => {
    await context.route('**/*', route => {
        const { pathname } = new URL(route.request().url());
        if (pathname === '/host') return route.fulfill({ contentType: 'text/html', body: '<iframe src="/missions/1"></iframe>' });
        return route.fulfill({ contentType: 'text/html', body: `<!doctype html><html lang="en"><title>Mission</title>
          <style>#infoBox,.alert{position:fixed;top:0}</style>
          <main id="iframe-inside-container">${slot}<button id="native-tab">Vehicles</button></main>` });
    });
    await context.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, script);
});

test('native success leaves the flow after three seconds of reading time; later feedback on the same node is shown', async ({ page }) => {
    await page.clock.install();
    await page.goto(origin + mission);
    const alert = page.locator('#confirmation');
    await expect(alert).toHaveCSS('position', 'static');
    await expect(page.locator('#infoBox')).toHaveCSS('position', 'static');
    const before = await alert.boundingBox();
    expect((await page.locator('#native-tab').boundingBox()).y).toBeGreaterThanOrEqual(before.y + before.height);
    await alert.locator('button').focus();
    await page.clock.fastForward(5000);
    await expect(alert).toBeVisible();
    await page.locator('#native-tab').focus();
    await page.clock.fastForward(2000);
    await expect(alert).toBeVisible();
    await page.clock.fastForward(1100);
    await expect(alert).toBeHidden();
    expect((await page.locator('#native-tab').boundingBox()).y).toBeLessThan(before.y + before.height);
    await alert.locator('span').evaluate(node => { node.firstChild.data = 'Second confirmation'; });
    await expect(alert).toBeVisible();
    await alert.hover();
    await page.clock.fastForward(4000);
    await expect(alert).toBeVisible();
    await page.mouse.move(400, 400);
    await page.clock.fastForward(3100);
    await expect(alert).toBeHidden();
    await alert.evaluate(node => { node.className = 'alert alert-danger'; });
    await page.clock.fastForward(5000);
    await expect(alert).toBeVisible();
});

test('late native slots in a mission frame preserve simultaneous warnings, actions and native dismissal', async ({ page }) => {
    await page.clock.install();
    await page.goto(origin + '/host');
    const frame = page.frameLocator('iframe');
    const root = frame.locator('#iframe-inside-container');
    await root.evaluate(container => {
        container.insertAdjacentHTML('afterbegin', '<div id="flash_insert_point"><div class="alert alert-success">Saved</div>'
            + '<div class="alert alert-warning">Check selection<button class="close" data-dismiss="alert">Dismiss</button></div>'
            + '<div class="alert alert-info">Information</div><div class="alert alert-success"><a href="#more">Read more</a></div><a class="alert alert-success" href="#action">View result</a></div>'
            + '<div id="toast_layer"><div class="alert alert-success">Other notification</div></div>');
        container.querySelector('.alert-warning button').addEventListener('click', event => {
            container.dataset.dismissals = String(Number(container.dataset.dismissals || 0) + 1);
            event.target.closest('.alert').remove();
        });
    });
    await page.clock.fastForward(4000);
    const box = frame.locator('#flash_insert_point');
    await expect(box.getByText('Saved')).toBeHidden();
    await expect(box.getByText('Information')).toBeVisible();
    await expect(box.getByRole('link', { name: 'Read more' })).toBeVisible();
    await expect(box.getByRole('link', { name: 'View result' })).toBeVisible();
    await expect(frame.locator('#toast_layer .alert')).toBeVisible();
    await expect(root).not.toHaveAttribute('data-dismissals');
    await box.getByRole('button', { name: 'Dismiss' }).press('Enter');
    await expect(root).toHaveAttribute('data-dismissals', '1');
    await expect(box.locator('.alert-warning')).toHaveCount(0);
    await frame.locator('body').evaluate(body => { body.dataset.lssrSkin = 'game'; });
    await expect(box.getByText('Saved')).toBeVisible();
    await expect(frame.locator('#infoBox')).toHaveCSS('position', 'fixed');
});

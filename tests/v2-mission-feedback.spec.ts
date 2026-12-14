import type { Locator } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { buildV2 } from '../scripts/build-v2.mts';

const origin = 'https://game.test';
const mission = '/missions/1';
const slot = '<div id="infoBox"><div class="alert alert-success" id="confirmation"><button class="close" data-dismiss="alert">Close</button><span>Received</span></div></div>';
let script: string;
test.beforeAll(async () => { script = await buildV2(); });
test.beforeEach(async ({ context }) => {
    await context.route('**/*', route => {
        const { pathname, searchParams } = new URL(route.request().url());
        if (pathname === '/host') return route.fulfill({ contentType: 'text/html', body: '<iframe src="/missions/1"></iframe>' });
        return route.fulfill({ contentType: 'text/html', body: `<!doctype html><html lang="en"><title>Mission</title>
          <style>#infoBox,#flash_insert_point,.alert{position:fixed;top:0}.alert{padding:10px}</style>
          <main id="${searchParams.has('standalone') ? 'standalone' : 'iframe-inside-container'}">${slot}<button id="native-tab">Vehicles</button></main>` });
    });
    await context.addInitScript(source => { window.unsafeWindow = window; new Function(source)(); }, script);
});

test('native success leaves the flow after three seconds of reading time; later feedback on the same node is shown', async ({ page }) => {
    await page.clock.install();
    await page.goto(origin + mission);
    const alert = page.locator('#confirmation');
    await expect(alert).toHaveCSS('position', 'static');
    await expect(page.locator('#infoBox')).toHaveCSS('position', 'static');
    const before = (await alert.boundingBox())!;
    expect((await page.locator('#native-tab').boundingBox())!.y).toBeGreaterThanOrEqual(before.y + before.height);
    await alert.locator('button').focus();
    await page.clock.fastForward(5000);
    await expect(alert).toBeVisible();
    await page.locator('#native-tab').focus();
    await page.clock.fastForward(2000);
    await expect(alert).toBeVisible();
    await page.clock.fastForward(1100);
    await expect(alert).toBeHidden();
    expect((await page.locator('#native-tab').boundingBox())!.y).toBeLessThan(before.y + before.height);
    const reopen = page.getByRole('button', { name: 'Show confirmation' });
    await reopen.press('Enter');
    await expect(alert.locator('button')).toBeFocused();
    await page.locator('#native-tab').focus();
    await page.clock.fastForward(5000);
    await expect(alert).toBeVisible();
    await alert.locator('span').evaluate(node => { (node.firstChild as Text).data = 'Second confirmation'; });
    await expect(alert).toBeVisible();
    await alert.hover();
    await page.clock.fastForward(4000);
    await expect(alert).toBeVisible();
    await page.mouse.move(400, 400);
    await page.clock.fastForward(3100);
    await expect(alert).toBeHidden();
    await alert.evaluate(node => { (node as HTMLElement).className = 'alert alert-danger'; });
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
        container.querySelector('.alert-warning button')!.addEventListener('click', event => {
            container.dataset.dismissals = String(Number(container.dataset.dismissals || 0) + 1);
            (event.target as Element).closest('.alert')!.remove();
        });
    });
    const box = frame.locator('#flash_insert_point');
    await intersection(box.getByText('Saved'));
    await page.clock.fastForward(4000);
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
    await expect(box).toHaveCSS('position', 'fixed');
    await expect(box.getByText('Show confirmation')).toHaveCount(0);
    await expect(frame.locator('#infoBox')).toHaveCSS('position', 'fixed');
});

// Wait for the browser's layout observation before advancing the synthetic clock.
async function intersection(locator: Locator) {
    return locator.evaluate(node => new Promise(resolve => {
        const observer = new IntersectionObserver(([entry]) => {
            observer.disconnect();
            resolve(entry.intersectionRatio);
        });
        observer.observe(node);
    }));
}

test('standalone success gets a full reading period after scrolling back and returning to the tab', async ({ page }) => {
    await page.clock.install();
    await page.goto(origin + mission + '?standalone');
    const alert = page.locator('#confirmation');
    await expect(alert).toHaveCSS('position', 'static');
    await page.evaluate(() => {
        document.body.style.height = '3000px';
        window.scrollTo(0, 1000);
    });
    expect(await intersection(alert)).toBe(0);
    await page.clock.fastForward(5000);
    await expect(alert).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    expect(await intersection(alert)).toBe(1);
    await page.clock.fastForward(2000);
    const background = (hidden: boolean) => page.evaluate(value => {
        Object.defineProperty(document, 'hidden', { value, configurable: true });
        document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
    await background(true);
    await page.clock.fastForward(5000);
    await background(false);
    await page.clock.fastForward(2000);
    await expect(alert).toBeVisible();
    await page.clock.fastForward(1100);
    await expect(alert).toBeHidden();
    await alert.evaluate(node => node.remove());
    await expect(page.getByText('Show confirmation')).toHaveCount(0);
});

test('an inactive mission frame keeps its confirmation until the frame is shown', async ({ page }) => {
    await page.clock.install();
    await page.goto(origin + '/host');
    const frame = page.locator('iframe');
    const alert = frame.contentFrame().locator('#confirmation');
    expect(await intersection(alert)).toBe(1);
    await frame.evaluate(node => { (node as HTMLElement).hidden = true; });
    expect(await intersection(alert)).toBe(0);
    await page.clock.fastForward(5000);
    await frame.evaluate(node => { (node as HTMLElement).hidden = false; });
    expect(await intersection(alert)).toBe(1);
    await page.clock.fastForward(3100);
    await expect(alert).toBeHidden();
});

test('cosmetic updates leave confirmations folded until new content or an action arrives', async ({ page }) => {
    await page.clock.install();
    await page.goto(origin + mission + '?standalone');
    const alert = page.locator('#confirmation');
    await alert.evaluate(node => {
        node.innerHTML = '<a class="close" href="#" data-dismiss="alert">Close</a><span>Received</span>';
    });
    await intersection(alert);
    await page.clock.fastForward(3100);
    await expect(alert).toBeHidden();
    await alert.locator('span').evaluate(node => node.classList.add('formatted'));
    await expect(alert).toBeHidden();
    await alert.evaluate(node => node.insertAdjacentHTML('beforeend', '<a href="#details">Details</a>'));
    await expect(alert.getByRole('link', { name: 'Details' })).toBeVisible();
    await page.clock.fastForward(4000);
    await expect(alert).toBeVisible();
    await alert.locator('a[href="#details"]').evaluate(node => node.remove());
    await intersection(alert);
    await page.clock.fastForward(3100);
    await expect(alert).toBeHidden();
    await page.locator('body').evaluate(node => { node.dataset.lssrSkin = 'game'; });
    await expect(alert).toBeVisible();
    await expect(page.getByText('Show confirmation')).toHaveCount(0);
});

// Opens Chromium with the real Tampermonkey extension and the local development build installed.
//
//   npm run extension:open                         synthetic mission fixture, visible browser
//   npm run extension:open -- --url 'https://game.test/frame?lang=de'
//   npm run extension:open -- --headless --screenshot .local/extension.png --width 390
//   npm run extension:open -- --url https://www.leitstellenspiel.de/
//                                                  real game in a persistent local test profile
//
// Synthetic hosts (game.test, other-game.test) are served from tests/fixtures and every other request
// is blocked. A real game URL uses the real network: the player signs in and performs every game action.
// Screenshots and detailed page errors are limited to synthetic hosts unless the player opts in with --watch.
//
//   npm run extension:open -- --url https://www.leitstellenspiel.de/ --watch
//                                                  real game with the player's consent: each `.local/live/request`
//                                                  file runs optional navigation steps (see runSteps) and saves a
//                                                  screenshot and a structural report of the focused tab in
//                                                  .local/live/ (ignored, local only). Game actions are refused.
//                                                  `.local/live/attention` ({"message": "...", "focus": false}) asks the
//                                                  player to act: the Dock icon bounces and a notification appears;
//                                                  "focus": true brings the window to the front.
import { execFile, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { developmentScript, installUserScript, launchWithTampermonkey, openPage, requestAttention, routeFixtures, testOrigins }
    from '../tests/extension/userscript-manager.js';

const { values: options } = parseArgs({ options: {
    url: { type: 'string', default: 'https://game.test/missions/1?lang=en&theme=auto' },
    headless: { type: 'boolean', default: false },
    screenshot: { type: 'string' },
    width: { type: 'string', default: '1280' },
    watch: { type: 'boolean', default: false },
    'allow-sleep': { type: 'boolean', default: false },
} });
const target = new URL(options.url);
const synthetic = testOrigins.includes(target.origin);
if (!synthetic && (options.screenshot || options.headless)) {
    throw new Error('Screenshots and headless runs are limited to the synthetic fixtures. Open the real game visibly instead.');
}
if (synthetic) target.searchParams.set('loader', 'extension');

// Real game sessions keep their sign-in in an ignored local profile. Fixture sessions use a temporary one.
const profile = fileURLToPath(new URL('../.local/extension-profile/', import.meta.url));
if (!synthetic) mkdirSync(profile, { recursive: true });
const { context, extensionId } = await launchWithTampermonkey({
    headless: options.headless,
    userDataDir: synthetic ? undefined : profile,
    viewport: { width: Number(options.width), height: 900 },
});
if (synthetic) await routeFixtures(context);
await installUserScript(context, extensionId, developmentScript());

// The visible browser opens behind the active app and never takes the keyboard focus (see openPage).
const page = await openPage(context);
page.on('pageerror', error => console.error(synthetic ? `Page error: ${error.message}`
    : 'Page error on the game page (details are not printed for live pages).'));
await page.goto(target.href);
for (const other of context.pages()) if (other !== page && !other.url().startsWith('chrome://')) await other.close();

// A visible window behind other windows is still drawn, but not while the screen is locked or asleep.
const undrawn = 'The system does not draw the browser window, for example while the screen is locked. Use --headless for fixtures.';
// Whether the layout is active in the page or its mission frame.
const styled = async () => (await Promise.all(page.frames().map(frame => frame
    .evaluate(() => [...document.body?.classList ?? []].some(name => name.startsWith('lssw-'))).catch(() => false))))
    .some(Boolean);
const waitForLayout = async timeout => {
    const deadline = Date.now() + timeout;
    while (!await styled()) {
        if (Date.now() > deadline) return false;
        await page.waitForTimeout(100);
    }
    return true;
};
// A browser started without a window may register the new script after the first page has started loading.
// One reload (a plain GET of the same address) then runs it.
if (!options.headless && !await waitForLayout(5000)) {
    await page.reload();
    if (!synthetic) console.log('Reloaded the page once so that Tampermonkey runs the new build.');
}

if (options.screenshot) {
    // Wait until the layout is active, so the shot never shows native markup only.
    if (!await waitForLayout(15000)) throw new Error('The layout did not start within 15 seconds.');
    await page.waitForTimeout(300);
    await page.screenshot({ path: options.screenshot, fullPage: true, timeout: 10000 }).catch(error => {
        throw options.headless ? error : new Error(`${undrawn} (${error.message.split('\n')[0]})`);
    });
    console.log(`Saved ${options.screenshot}.`);
}
if (options.headless || options.screenshot) {
    await context.close();
} else {
    console.log('Chromium with Tampermonkey is open behind your other windows. Close its window to finish.');
    const closed = new Promise(resolve => context.on('close', resolve));
    // macOS draws no window while the screen is locked, so screenshots and clicks would fail. While a visible session
    // runs, keep the display awake so that the screen does not lock itself. --allow-sleep turns this off.
    if (process.platform === 'darwin' && !options['allow-sleep']) {
        const awake = spawn('caffeinate', ['-d', '-i', '-w', String(process.pid)], { stdio: 'ignore' });
        awake.on('error', () => console.log('Could not keep the display awake; the screen may lock.'));
        closed.then(() => awake.kill());
        console.log('Keeping the display awake while the browser is open (--allow-sleep to turn off).');
    }
    // On macOS the browser keeps running without windows, so the last closed tab ends the session.
    const closeWhenEmpty = () => setTimeout(() => { if (!context.pages().length) context.close().catch(() => {}); }, 500);
    for (const open of context.pages()) open.on('close', closeWhenEmpty);
    context.on('page', added => added.on('close', closeWhenEmpty));
    if (options.watch) watchRequests(closed);
    await closed;
}

// Navigation steps for UI inspection. Game actions (alarm, dispatch, forms, purchases) are refused.
// A request file may contain a JSON array of steps:
//   {"goto": "/missions/123"}  same-origin path, GET only
//   {"click": "css", "frame": true}  tabs, disclosures and navigation links only
//   {"openMission": 0}  opens the nth mission window from the overview; its link is labelled "Alarm" but only opens
//                       the window (a GET link with class lightbox-open, never a dispatch). Allowed by the player.
//   {"colorScheme": "dark"}  OS scheme emulation
//   {"scroll": "css", "y": 600}  {"wait": 500}  {"read": "js expression without side effects"}
async function runSteps(page, steps) {
    const unsafe = /alarm|dispatch|patient|transport|coins?|kaufen|buy|purchase|delete|destroy|logout|sign_out|abmelden|share|freigeb|teilen/iu;
    const results = [];
    const origin = new URL(page.url()).origin;
    const scope = step => step.frame ? page.frameLocator('iframe.lightbox_iframe, iframe[src*="/missions/"], iframe[src*="/buildings/"], iframe[src*="/vehicles/"]').first() : page;
    for (const step of steps) {
        if (step.goto) {
            const url = new URL(step.goto, origin);
            if (url.origin !== origin || unsafe.test(url.pathname)) throw new Error(`Refused navigation to ${url.pathname}`);
            await page.goto(url.href);
            results.push({ goto: url.pathname });
        } else if (step.openMission !== undefined) {
            const links = page.locator('#missions a.lightbox-open.mission-alarm-button[href^="/missions/"]:visible');
            const target = links.nth(Number(step.openMission) || 0);
            const safe = await target.evaluate(node => /^\/missions\/\d+(?:[?#]|$)/u.test(node.getAttribute('href')) &&
                !node.matches('[data-method], [data-remote], [onclick]') && !node.closest('form'));
            if (!safe) throw new Error('Refused: not a mission window link.');
            await target.click();
            await page.waitForTimeout(1500);
            results.push({ openMission: step.openMission });
        } else if (step.click) {
            const target = scope(step).locator(step.click).first();
            const verdict = await target.evaluate(node => {
                const text = `${node.textContent} ${node.id} ${node.className} ${node.getAttribute('href') ?? ''} ${node.getAttribute('value') ?? ''}`;
                const form = node.closest('form');
                if (node.matches('input[type=submit], button[type=submit], [data-method], [data-remote]')) return 'submit or remote control';
                if (form && node.matches('button:not([type=button]), input:not([type=checkbox]):not([type=radio])')) return 'form control';
                if (node.matches('input[type=checkbox], input[type=radio]') && form) return 'selection in a form';
                return text;
            }, undefined, { timeout: 5000 });
            if (verdict !== null && unsafe.test(verdict)) throw new Error(`Refused click on a game action (${step.click}).`);
            if (/^(submit or remote control|form control|selection in a form)$/u.test(verdict)) throw new Error(`Refused click: ${verdict} (${step.click}).`);
            // A link into a new tab or window would bring the browser to the front: follow it in this tab instead.
            const href = await target.evaluate(node => node.closest('a[href][target]:not([target="_self"])')?.href ?? null);
            if (href) {
                const url = new URL(href);
                if (url.origin !== origin || unsafe.test(url.pathname)) throw new Error(`Refused navigation to ${url.pathname}`);
                await page.goto(url.href);
                results.push({ click: step.click, sameTab: url.pathname });
                continue;
            }
            await target.click({ timeout: 5000 });
            await page.waitForTimeout(400);
            results.push({ click: step.click });
        } else if (step.scroll) {
            await scope(step).locator(step.scroll).first().evaluate((node, y) => { node.scrollTop = y; }, step.y ?? 0);
            results.push({ scroll: step.scroll });
        } else if (step.colorScheme) {
            // Emulates the OS scheme only. Game settings stay untouched.
            await page.emulateMedia({ colorScheme: step.colorScheme === 'dark' ? 'dark' : 'light' });
            results.push({ colorScheme: step.colorScheme });
        } else if (step.wait) {
            await page.waitForTimeout(Math.min(step.wait, 10000));
        } else if (step.read) {
            const frame = step.frame ? page.frames().find(other => /\/(?:missions|buildings|vehicles)\/\d+/u.test(other.url())) : page.mainFrame();
            results.push({ read: await (frame ?? page.mainFrame()).evaluate(step.read).catch(error => `error: ${error.message}`) });
        }
    }
    return results;
}

// Observation on request: optional navigation steps, then a screenshot and scripts/inspect-ui.js of the focused tab.
function watchRequests(closed) {
    const dir = fileURLToPath(new URL('../.local/live/', import.meta.url));
    mkdirSync(dir, { recursive: true });
    const request = `${dir}request`;
    const inspect = readFileSync(new URL('./inspect-ui.js', import.meta.url), 'utf8');
    let count = 0;
    let open = true;
    closed.then(() => { open = false; });
    const attention = `${dir}attention`;
    console.log(`Watching for ${request} and ${attention}.`);
    (async () => {
        while (open) {
            if (existsSync(attention)) {
                // The agent asks the player to act in the browser: {"message": "...", "focus": false}.
                // By default the Dock icon bounces and a notification names the task; the focus stays with the player.
                // "focus": true brings the window to the front for a step that cannot wait.
                const text = readFileSync(attention, 'utf8').trim();
                rmSync(attention, { force: true });
                let ask = {};
                try { ask = text ? JSON.parse(text) : {}; } catch { ask = { message: text }; }
                const message = String(ask.message ?? 'Please take a look at the test browser.').slice(0, 200);
                const pages = context.pages().filter(other => !other.url().startsWith('chrome'));
                if (pages.length) await requestAttention(context, pages.at(-1), { focus: ask.focus === true }).catch(() => {});
                execFile('osascript', ['-e', 'on run argv', '-e', 'display notification (item 1 of argv) with title "LSS-Redesign test browser"',
                    '-e', 'end run', message], () => {});
                console.log(`Asked the player: ${message}${ask.focus === true ? ' (window brought to the front)' : ''}`);
            }
            if (existsSync(request)) {
                const steps = readFileSync(request, 'utf8').trim();
                rmSync(request, { force: true });
                try {
                    const pages = context.pages().filter(other => !other.url().startsWith('chrome'));
                    const focus = await Promise.all(pages.map(other => other.evaluate(() => document.hasFocus()).catch(() => false)));
                    const active = pages[focus.lastIndexOf(true)] ?? pages.at(-1);
                    const name = `${dir}shot-${++count}`;
                    const results = steps ? await runSteps(active, JSON.parse(steps)) : [];
                    if (results.length) writeFileSync(`${name}.steps.json`, JSON.stringify(results, null, 2));
                    await active.screenshot({ path: `${name}.png`, timeout: 10000 }).catch(error => {
                        throw new Error(`${undrawn.split('. ')[0]}. (${error.message.split('\n')[0]})`);
                    });
                    const report = await active.evaluate(inspect).catch(error => ({ error: error.message }));
                    writeFileSync(`${name}.json`, JSON.stringify(report, null, 2));
                    console.log(`Saved ${name}.png and ${name}.json.`);
                } catch (error) {
                    console.log(`Capture failed: ${error.message}`);
                }
            }
            await new Promise(resolve => setTimeout(resolve, 500));
        }
    })();
}

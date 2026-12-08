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
//   npm run extension:open -- --session two --detach --url https://www.leitstellenspiel.de/ --watch
//                                                  a second, independent session (own profile and watch directory)
//   npm run extension:open -- --list               lists the open sessions with their PIDs
//   npm run extension:open -- --session two --stop stops exactly that session
//
// Sessions: every run that stays open belongs to a session, `default` unless --session names another. The default
// session keeps `.local/extension-profile/` and `.local/live/`; a named session uses `.local/sessions/<name>/profile/`
// and `.local/sessions/<name>/live/`. `.local/sessions/<name>.json` records the launcher's PID while the session
// runs, so a second start of the same session stops with a message, and --stop ends exactly that process.
// The launcher's process title is `lss-extension-browser <name>`. --detach starts the session in the background with
// its output in `.local/sessions/<name>.log`, so it keeps running after the agent's turn or shell ends.
import { execFile, execFileSync, spawn } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const { values: options } = parseArgs({ options: {
    url: { type: 'string', default: 'https://game.test/missions/1?lang=en&theme=auto' },
    headless: { type: 'boolean', default: false },
    screenshot: { type: 'string' },
    width: { type: 'string', default: '1280' },
    watch: { type: 'boolean', default: false },
    'allow-sleep': { type: 'boolean', default: false },
    session: { type: 'string', default: 'default' },
    detach: { type: 'boolean', default: false },
    stop: { type: 'boolean', default: false },
    list: { type: 'boolean', default: false },
} });

// Expected problems end with a plain message instead of a stack trace.
const fail = message => {
    console.error(message);
    process.exit(1);
};
const local = path => fileURLToPath(new URL(`../.local/${path}`, import.meta.url));
const sessionName = options.session;
if (!/^[a-z0-9][a-z0-9-]{0,31}$/u.test(sessionName)) {
    fail('A session name uses 1 to 32 lowercase letters, digits and hyphens, for example --session review.');
}
const sessionsDir = local('sessions/');
const sessionFile = name => `${sessionsDir}${name}.json`;
const processTitle = name => `lss-extension-browser ${name}`;
// Every visible session gets a colored window frame and tab strip, so the player can tell the browsers apart and an
// agent can name the browser by its color. Frame, inactive frame and toolbar as RGB.
const frameColors = {
    red: [[196, 43, 43], [150, 70, 70], [255, 222, 222]],
    blue: [[33, 97, 196], [70, 100, 150], [220, 232, 255]],
    green: [[30, 135, 60], [70, 120, 85], [220, 245, 225]],
    purple: [[128, 52, 180], [110, 80, 140], [238, 224, 250]],
    orange: [[212, 110, 20], [160, 105, 60], [255, 234, 212]],
    teal: [[10, 128, 128], [60, 115, 115], [215, 242, 242]],
};

// The recorded session, or null when no launcher of that session runs (a stale record is removed).
function runningSession(name) {
    let record;
    try { record = JSON.parse(readFileSync(sessionFile(name), 'utf8')); } catch { return null; }
    let command = '';
    try { command = execFileSync('ps', ['-p', String(record.pid), '-o', 'command='], { encoding: 'utf8' }); } catch {}
    // A reused PID belongs to another program: only a process with this session's title counts.
    if (command.trim() === processTitle(name)) return record;
    rmSync(sessionFile(name), { force: true });
    return null;
}

if (options.list) {
    const names = existsSync(sessionsDir) ? readdirSync(sessionsDir).filter(file => file.endsWith('.json')).map(file => file.slice(0, -5)) : [];
    const open = names.map(name => runningSession(name)).filter(Boolean);
    if (!open.length) console.log('No test browser session is open.');
    for (const record of open) {
        console.log(`${record.name}\tPID ${record.pid}\t${record.color ? `${record.color} frame` : 'no window'}\t${record.origin}${record.watch ? '\twatch' : ''}${record.headless ? '\theadless' : ''}\tsince ${record.started}`);
    }
    process.exit(0);
}

if (options.stop) {
    const record = runningSession(sessionName);
    if (!record) {
        console.log(`Session "${sessionName}" is not open.`);
        process.exit(0);
    }
    process.kill(record.pid, 'SIGTERM');
    const deadline = Date.now() + 15000;
    while (runningSession(sessionName) && Date.now() < deadline) await new Promise(resolve => setTimeout(resolve, 200));
    if (runningSession(sessionName)) fail(`Session "${sessionName}" (PID ${record.pid}) did not stop within 15 seconds.`);
    console.log(`Stopped session "${sessionName}" (PID ${record.pid}).`);
    process.exit(0);
}

const alreadyOpen = record => `Session "${sessionName}" is already open (PID ${record.pid}, ${record.origin}). `
    + `Use it, stop it with \`npm run extension:open -- --session ${sessionName} --stop\`, or start another with --session <name>.`;

if (options.detach) {
    const open = runningSession(sessionName);
    if (open) fail(alreadyOpen(open));
    mkdirSync(sessionsDir, { recursive: true });
    const logPath = `${sessionsDir}${sessionName}.log`;
    const log = openSync(logPath, 'w');
    const args = process.argv.slice(1).filter(arg => arg !== '--detach');
    if (!args.includes('--session') && !args.some(arg => arg.startsWith('--session='))) args.push('--session', sessionName);
    const child = spawn(process.execPath, args, { detached: true, stdio: ['ignore', log, log] });
    closeSync(log);
    let exited = null;
    child.on('exit', code => { exited = code ?? 1; });
    const deadline = Date.now() + 90000;
    while (exited === null && !runningSession(sessionName)?.ready && Date.now() < deadline) {
        await new Promise(resolve => setTimeout(resolve, 250));
    }
    const record = runningSession(sessionName);
    if (exited !== null || !record?.ready) {
        console.error(readFileSync(logPath, 'utf8').trim().split('\n').slice(-15).join('\n'));
        throw new Error(`Session "${sessionName}" did not start${exited !== null ? ` (exit code ${exited})` : ' within 90 seconds'}. Log: ${logPath}`);
    }
    child.unref();
    console.log(`Session "${sessionName}" runs in the background (PID ${record.pid}${record.color ? `, ${record.color} window frame` : ''}). Log: ${logPath}`);
    console.log(`Stop it with \`npm run extension:open -- --session ${sessionName} --stop\`.`);
    process.exit(0);
}

const { developmentScript, installUserScript, launchWithTampermonkey, openPage, requestAttention, routeFixtures, testOrigins }
    = await import('../tests/extension/userscript-manager.js');
const target = new URL(options.url);
const synthetic = testOrigins.includes(target.origin);
if (!synthetic && (options.screenshot || options.headless)) {
    throw new Error('Screenshots and headless runs are limited to the synthetic fixtures. Open the real game visibly instead.');
}
if (options.screenshot && options.watch) throw new Error('Use either --screenshot or --watch.');
if (synthetic) target.searchParams.set('loader', 'extension');

// A run that stays open (visible, or headless with --watch) holds its session until it ends.
const staysOpen = !options.screenshot && (!options.headless || options.watch);
const named = sessionName !== 'default';
const liveDir = named ? local(`sessions/${sessionName}/live/`) : local('live/');
// Real game sessions keep their sign-in in an ignored local profile per session. Fixture sessions use a temporary one.
const profile = named ? local(`sessions/${sessionName}/profile/`) : local('extension-profile/');
const themeDir = local(`sessions/${sessionName}/theme/`);
const record = { name: sessionName, pid: process.pid, origin: target.origin, watch: options.watch,
    headless: options.headless, started: new Date().toISOString(), ready: false };
const saveRecord = flag => writeFileSync(sessionFile(sessionName), JSON.stringify(record, null, 2), { flag });
let stopping = () => process.exit(0);
if (staysOpen) {
    mkdirSync(sessionsDir, { recursive: true });
    process.title = processTitle(sessionName);
    try {
        saveRecord('wx');
    } catch (error) {
        if (error.code !== 'EEXIST') throw error;
        const open = runningSession(sessionName);
        if (open) fail(alreadyOpen(open));
        saveRecord('wx');
    }
    if (!options.headless) {
        // The first color that no other open session uses.
        const taken = new Set(readdirSync(sessionsDir).filter(file => file.endsWith('.json') && file !== `${sessionName}.json`)
            .map(file => runningSession(file.slice(0, -5))?.color));
        const names = Object.keys(frameColors);
        record.color = names.find(color => !taken.has(color)) ?? names[sessionName.length % names.length];
        const [frame, inactive, toolbar] = frameColors[record.color];
        mkdirSync(themeDir, { recursive: true });
        writeFileSync(`${themeDir}manifest.json`, JSON.stringify({ manifest_version: 3, name: `LSS test session ${sessionName}`,
            version: '1', theme: { colors: { frame, frame_inactive: inactive, toolbar, tab_background_text: [255, 255, 255] } } }, null, 2));
        saveRecord('w');
    }
    process.on('exit', () => {
        try { if (JSON.parse(readFileSync(sessionFile(sessionName), 'utf8')).pid === process.pid) rmSync(sessionFile(sessionName)); } catch {}
    });
    // --stop sends SIGTERM: close the browser of this session only, then end.
    for (const signal of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(signal, () => stopping());
}
if (!synthetic) mkdirSync(profile, { recursive: true });
const { context, extensionId } = await launchWithTampermonkey({
    headless: options.headless,
    userDataDir: synthetic ? undefined : profile,
    extensions: record.color ? [themeDir] : [],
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
if (!staysOpen) {
    await context.close();
} else {
    const closed = new Promise(resolve => context.on('close', resolve));
    stopping = () => context.close().catch(() => {}).finally(() => process.exit(0));
    record.ready = true;
    saveRecord('w');
    console.log(options.headless ? `Headless session "${sessionName}" is open (PID ${process.pid}).`
        : `Chromium with Tampermonkey is open behind your other windows (session "${sessionName}", PID ${process.pid}, `
            + `${record.color} window frame). `
            + 'Close its window to finish.');
    // macOS draws no window while the screen is locked, so screenshots and clicks would fail. While a visible session
    // runs, keep the display awake so that the screen does not lock itself. --allow-sleep turns this off.
    if (process.platform === 'darwin' && !options.headless && !options['allow-sleep']) {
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
//   {"select": "css", "value": "sim"}  chooses an option in one of the layout's own selects (class lssw-…), never
//                       a game form
//   {"reinstall": true}  rebuilds the development build, installs it again and reloads the page (a plain GET)
//   {"game": "https://www.meldkamerspel.com/"}  opens the start page of another game edition from the installer's hosts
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
        } else if (step.select) {
            const target = scope(step).locator(step.select).first();
            const own = await target.evaluate(node => node.matches('select') && !node.closest('form')
                && Boolean(node.closest('[class*="lssw-"]')), undefined, { timeout: 5000 });
            if (!own) throw new Error(`Refused: not one of the layout's own selects (${step.select}).`);
            // The setting may sit in a closed menu: set it like the player would and report the change.
            const chosen = await target.evaluate((node, value) => {
                if (![...node.options].some(option => option.value === value)) return false;
                node.value = value;
                node.dispatchEvent(new Event('change', { bubbles: true }));
                return true;
            }, String(step.value), { timeout: 5000 });
            if (!chosen) throw new Error(`No option ${step.value} in ${step.select}.`);
            await page.waitForTimeout(400);
            results.push({ select: step.select, value: String(step.value) });
        } else if (step.reinstall) {
            await installUserScript(context, extensionId, developmentScript());
            await page.reload();
            await page.waitForTimeout(1500);
            results.push({ reinstall: true });
        } else if (step.game) {
            const url = new URL(step.game);
            if (url.pathname !== '/' || url.search || !gameOrigins().has(url.origin)) throw new Error(`Refused: not a game start page (${step.game}).`);
            await page.goto(url.href);
            results.push({ game: url.origin });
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

// The game editions the installer runs on, from its @match lines.
function gameOrigins() {
    return new Set([...readFileSync(new URL('../installer.user.js.in', import.meta.url), 'utf8')
        .matchAll(/^\/\/ @match\s+(https:\/\/[^/\s]+)\//gmu)].map(match => match[1]));
}

// Observation on request: optional navigation steps, then a screenshot and scripts/inspect-ui.js of the focused tab.
function watchRequests(closed) {
    const dir = liveDir;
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
                if (options.headless) {
                    console.log(`No window to show in a headless session: ${message}`);
                    await new Promise(resolve => setTimeout(resolve, 500));
                    continue;
                }
                if (pages.length) await requestAttention(context, pages.at(-1), { focus: ask.focus === true }).catch(() => {});
                execFile('osascript', ['-e', 'on run argv', '-e', 'display notification (item 1 of argv) with title (item 2 of argv)',
                    '-e', 'end run', message, `LSS-Redesign test browser: ${record.color} (${sessionName})`], () => {});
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

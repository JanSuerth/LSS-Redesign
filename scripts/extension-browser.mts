// Opens Chromium with the real Tampermonkey extension and the local development build installed.
//
//   npm run extension:open                         synthetic mission fixture, visible browser
//   npm run extension:open -- --url 'https://game.test/frame?lang=de'
//   npm run extension:open -- --headless --screenshot .local/extension.png --width 390
//   npm run extension:open -- --width 1920 --height 1080   page size in CSS pixels (default 1280 × 900); in a visible
//                                                  browser it is the window's start size and the page follows the window
//   npm run extension:open -- --session review --purpose 'Check the mission list' --url https://www.leitstellenspiel.de/
//                                                  real game in a persistent test profile of that session
//
// Synthetic hosts (game.test, other-game.test) are served from tests/fixtures and every other request
// is blocked. A real game URL uses the real network: the player signs in and performs every game action.
// Screenshots and detailed page errors are limited to synthetic hosts unless the player opts in with --watch.
//
//   ... --watch                                    real game with the player's consent: each `request` file in the
//                                                  session's watch directory runs optional navigation steps (see
//                                                  runSteps) and saves a screenshot and a structural report of the
//                                                  focused tab there. Game actions are refused.
//                                                  `attention` ({"message": "...", "focus": false}) asks the
//                                                  player to act: the Dock icon bounces and a notification appears;
//                                                  "focus": true brings the window to the front.
//   npm run extension:open -- --session two --detach --purpose '...' --url https://www.leitstellenspiel.de/ --watch
//                                                  a second, independent session in the background
//   npm run extension:open -- --v2 ...              installs the v2 development build (src/v2/) instead of v1
//   npm run extension:open -- --list               lists the open sessions of all checkouts
//   npm run extension:open -- --sign-in-unlock <file>  creates (first use) or unlocks the test browser keychain with the
//                                                  password in <file>; real game sessions then share one sign-in per host
//   npm run extension:open -- --forget-sign-in     deletes the stored sign-ins (the keychain stays)
//   npm run extension:open -- --session two --stop stops that session, only from the thread that started it
//
// Sessions: every run that stays open belongs to a session, `default` unless --session names another. All checkouts
// share one session registry outside the repository: `$XDG_STATE_HOME/lss-redesign/test-browsers/` (by default
// `~/.local/state/…`, `LSS_TEST_BROWSER_STATE` overrides it). It holds `<name>.json` (PID, owner thread, checkout,
// purpose, frame color, last player focus), `<name>.log`, `<name>/profile|live|theme/` and `events.log`, which records
// every start and end with its reason. A session name and a frame color are unique across all checkouts. Only the
// thread that started a session (T3CODE_THREAD_ID, CODEX_THREAD_ID or CLAUDE_CODE_SESSION_ID; `player` without one)
// can stop it; the player ends any session by closing its window. The launcher's process title is
// `lss-extension-browser <name>`. --detach starts the session in the background, so it keeps running after the
// agent's turn or shell ends.
import { execFile, execFileSync, spawn } from 'node:child_process';
import { appendFileSync, closeSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, rmSync, statSync, unlinkSync,
    writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import type { Page } from '@playwright/test';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { forgetSignIn, loadSignIn, saveSignIn, signInPaths, signInState, unlockSignIn } from './sign-in-store.mts';

const { values: options } = parseArgs({ options: {
    url: { type: 'string', default: 'https://game.test/missions/1?lang=en&theme=auto' },
    headless: { type: 'boolean', default: false },
    screenshot: { type: 'string' },
    width: { type: 'string', default: '1280' },
    height: { type: 'string', default: '900' },
    watch: { type: 'boolean', default: false },
    'allow-sleep': { type: 'boolean', default: false },
    session: { type: 'string', default: 'default' },
    purpose: { type: 'string', default: '' },
    detach: { type: 'boolean', default: false },
    stop: { type: 'boolean', default: false },
    list: { type: 'boolean', default: false },
    'sign-in-unlock': { type: 'string' },
    'forget-sign-in': { type: 'boolean', default: false },
    v2: { type: 'boolean', default: false },
} });

interface Session {
    name: string;
    pid: number;
    owner: string;
    checkout: string;
    branch?: string;
    purpose?: string;
    origin?: string;
    watch?: boolean;
    headless?: boolean;
    started?: string;
    ready?: boolean;
    older?: boolean;
    color?: keyof typeof frameColors;
    playerFocusAt?: string;
}

// Expected problems end with a plain message instead of a stack trace.
const messageOf = (error: unknown) => error instanceof Error ? error.message : String(error);
function fail(message: string): never {
    console.error(message);
    process.exit(1);
}
const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));
const stamp = () => new Date().toISOString();
// The page size in CSS pixels, so a check can match a player's screen, for example 1920 × 1080.
const pageSize = (width: string | number, height: string | number) => {
    const size = { width: Number(width), height: Number(height) };
    if (![size.width, size.height].every(value => Number.isInteger(value) && value >= 200 && value <= 7680)) {
        throw new Error('Width and height are whole CSS pixels from 200 to 7680, for example --width 1920 --height 1080.');
    }
    return size;
};
let viewport: ReturnType<typeof pageSize>;
try {
    viewport = pageSize(options.width, options.height);
} catch (error) {
    fail(messageOf(error));
}
const sessionName = options.session;
if (!/^[a-z0-9][a-z0-9-]{0,31}$/u.test(sessionName) || sessionName === 'sign-in') {
    fail('A session name uses 1 to 32 lowercase letters, digits and hyphens, for example --session review (`sign-in` is reserved).');
}
const checkout = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/u, '');
const sessionsDir = `${process.env.LSS_TEST_BROWSER_STATE
    || join(process.env.XDG_STATE_HOME || join(homedir(), '.local/state'), 'lss-redesign/test-browsers')}/`;
const sessionFile = (name: string) => `${sessionsDir}${name}.json`;
const stopFile = (name: string) => `${sessionsDir}${name}.stop`;
const processTitle = (name: string) => `lss-extension-browser ${name}`;
// The agent thread that runs this command. A session belongs to the thread that started it.
const owner = process.env.T3CODE_THREAD_ID || process.env.CODEX_THREAD_ID || process.env.CLAUDE_CODE_SESSION_ID || 'player';
const event = (text: string) => {
    try {
        mkdirSync(sessionsDir, { recursive: true });
        appendFileSync(`${sessionsDir}events.log`, `${stamp()} ${text}\n`);
    } catch {}
};
const describe = (record: Session) => `session "${record.name}" (PID ${record.pid}${record.color ? `, ${record.color} frame` : ''}, `
    + `owner ${record.owner}, checkout ${record.checkout})`;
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

// The recorded session, or null when no launcher of that session runs. A record whose launcher ended without
// removing it (SIGKILL, crash, power loss) is removed, and events.log notes that the end has no recorded reason.
function runningSession(name: string) {
    let record: Session;
    try { record = JSON.parse(readFileSync(sessionFile(name), 'utf8')); } catch { return null; }
    let command = '';
    try { command = execFileSync('ps', ['-p', String(record.pid), '-o', 'command='], { encoding: 'utf8' }); } catch {}
    // A reused PID belongs to another program: only a process with this session's title counts.
    if (command.trim() === processTitle(name)) return record;
    try {
        unlinkSync(sessionFile(name));
        event(`ended without a recorded reason (killed with SIGKILL, crashed or the computer stopped): ${describe(record)}`);
    } catch {}
    return null;
}

// Launchers of earlier versions keep their record in their checkout's `.local/sessions/`. They are listed, their
// color counts as taken, and they are never stopped from here.
function olderSessions(known: Session[]): Session[] {
    let lines = '';
    try { lines = execFileSync('ps', ['-axo', 'pid=,command='], { encoding: 'utf8' }); } catch {}
    const found = [];
    for (const line of lines.split('\n')) {
        const match = line.trim().match(/^(\d+)\s+lss-extension-browser ([a-z0-9][a-z0-9-]{0,31})$/u);
        if (!match || known.some(record => record.pid === Number(match[1]))) continue;
        const [, pid, name] = match;
        let cwd = '';
        try {
            cwd = execFileSync('lsof', ['-a', '-p', pid, '-d', 'cwd', '-Fn'], { encoding: 'utf8' })
                .split('\n').find(entry => entry.startsWith('n'))?.slice(1) ?? '';
        } catch {}
        let old: Partial<Session> = {};
        try { old = JSON.parse(readFileSync(join(cwd, '.local/sessions', `${name}.json`), 'utf8')); } catch {}
        // A launcher of this version that has not written its record yet has no older record either.
        if (Number(old.pid) !== Number(pid) && existsSync(sessionFile(name))) continue;
        found.push({ ...old, name, pid: Number(pid), owner: 'unknown', checkout: cwd || 'unknown', older: true });
    }
    return found;
}

const openSessions = () => {
    const names = existsSync(sessionsDir) ? readdirSync(sessionsDir).filter(file => file.endsWith('.json')).map(file => file.slice(0, -5)) : [];
    const records = names.map(name => runningSession(name)).filter(record => record !== null);
    return [...records, ...olderSessions(records)];
};

const signIn = signInPaths(sessionsDir);
if (options['sign-in-unlock'] !== undefined) {
    try {
        console.log(unlockSignIn(signIn, options['sign-in-unlock']));
    } catch (error) {
        fail(messageOf(error));
    }
    process.exit(0);
}
if (options['forget-sign-in']) {
    console.log(`Deleted ${forgetSignIn(signIn)} stored sign-in(s).`);
    process.exit(0);
}

if (options.list) {
    const open = openSessions();
    if (!open.length) console.log('No test browser session is open.');
    for (const record of open) {
        const focused = record.playerFocusAt ? (Date.now() - Date.parse(record.playerFocusAt)) / 1000 : Infinity;
        console.log(`${record.color ?? 'no window'}\t${record.name}\tPID ${record.pid}\t${record.origin ?? ''}`
            + `${record.watch ? '\twatch' : ''}${record.headless ? '\theadless' : ''}${focused < 120 ? '\tPLAYER ACTIVE' : ''}`
            + `${record.started ? `\tsince ${record.started}` : ''}`);
        console.log(`\towner ${record.owner}${record.owner === owner ? ' (this thread)' : ''}`
            + `${record.older ? ' (older launcher: never stop it from a thread)' : ''}`);
        console.log(`\tcheckout ${record.checkout}${record.branch ? ` (${record.branch})` : ''}`);
        if (record.purpose) console.log(`\tpurpose ${record.purpose}`);
        if (Number.isFinite(focused)) console.log(`\tplayer last focused it ${Math.round(focused)} s ago`);
    }
    process.exit(0);
}

const notYours = (record: Session) => `Refused: ${describe(record)} belongs to another thread${record.purpose ? ` (purpose: ${record.purpose})` : ''}. `
    + 'Only the thread that started it stops it, and the player ends it by closing its window. '
    + 'Leave it open and use your own session with --session <name>.';

if (options.stop) {
    const older = olderSessions([]).find(record => record.name === sessionName && !existsSync(sessionFile(sessionName)));
    const record = runningSession(sessionName);
    if (!record) {
        if (older) fail(notYours(older));
        console.log(`Session "${sessionName}" is not open.`);
        process.exit(0);
    }
    if (record.owner !== owner) fail(notYours(record));
    writeFileSync(stopFile(sessionName), JSON.stringify({ target: record.pid, by: owner, pid: process.pid, at: stamp() }));
    process.kill(record.pid, 'SIGTERM');
    const deadline = Date.now() + 15000;
    while (runningSession(sessionName) && Date.now() < deadline) await sleep(200);
    if (runningSession(sessionName)) fail(`Session "${sessionName}" (PID ${record.pid}) did not stop within 15 seconds.`);
    console.log(`Stopped session "${sessionName}" (PID ${record.pid}).`);
    process.exit(0);
}

const alreadyOpen = (record: Session) => `Session "${sessionName}" is already open: ${describe(record)}`
    + `${record.purpose ? `, purpose: ${record.purpose}` : ''}. `
    + (record.owner === owner
        ? `Use it, or stop it with \`npm run extension:open -- --session ${sessionName} --stop\`.`
        : 'It belongs to another thread: start your own with --session <name>.');

const { developmentScript, installUserScript, launchWithTampermonkey, openPage, requestAttention, resizeWindow, routeFixtures, testOrigins,
    windowFocused }
    = await import('../tests/extension/userscript-manager.ts');
const target = new URL(options.url);
const synthetic = testOrigins.includes(target.origin);
if (!synthetic && (options.screenshot || options.headless)) {
    throw new Error('Screenshots and headless runs are limited to the synthetic fixtures. Open the real game visibly instead.');
}
if (options.screenshot && options.watch) throw new Error('Use either --screenshot or --watch.');
if (synthetic) target.searchParams.set('loader', 'extension');
// A run that stays open (visible, or headless with --watch) holds its session until it ends.
const staysOpen = !options.screenshot && (!options.headless || options.watch);
if (staysOpen && !synthetic && !options.purpose.trim()) {
    fail('Name what the player tests in this browser with --purpose, for example --purpose "Check the mission list". '
        + '--list shows it to other threads.');
}

if (options.detach) {
    const open = runningSession(sessionName) ?? olderSessions([]).find(record => record.name === sessionName);
    if (open) fail(alreadyOpen(open));
    mkdirSync(sessionsDir, { recursive: true });
    const logPath = `${sessionsDir}${sessionName}.log`;
    // The log is continued, so an earlier run and its end stay readable.
    appendFileSync(logPath, `\n${stamp()} --- start of session "${sessionName}" by ${owner} from ${checkout}\n`);
    const logSize = statSync(logPath).size;
    const log = openSync(logPath, 'a');
    const args = process.argv.slice(1).filter(arg => arg !== '--detach');
    if (!args.includes('--session') && !args.some(arg => arg.startsWith('--session='))) args.push('--session', sessionName);
    const child = spawn(process.execPath, args, { detached: true, stdio: ['ignore', log, log] });
    closeSync(log);
    let exited: number | null = null;
    child.on('exit', code => { exited = code ?? 1; });
    const deadline = Date.now() + 90000;
    while (exited === null && !runningSession(sessionName)?.ready && Date.now() < deadline) await sleep(250);
    const record = runningSession(sessionName);
    if (exited !== null || !record?.ready) {
        console.error(readFileSync(logPath, 'utf8').slice(logSize).trim().split('\n').slice(-15).join('\n'));
        throw new Error(`Session "${sessionName}" did not start${exited !== null ? ` (exit code ${exited})` : ' within 90 seconds'}. Log: ${logPath}`);
    }
    child.unref();
    console.log(`Session "${sessionName}" runs in the background (PID ${record.pid}${record.color ? `, ${record.color} window frame` : ''}). Log: ${logPath}`);
    console.log(`Stop it with \`npm run extension:open -- --session ${sessionName} --stop\`.`);
    process.exit(0);
}

const sessionDir = `${sessionsDir}${sessionName}/`;
const liveDir = `${sessionDir}live/`;
// Real game sessions keep their sign-in in a profile per session in the registry, so it outlives any checkout.
// Fixture sessions use a temporary one.
const profile = `${sessionDir}profile/`;
const themeDir = `${sessionDir}theme/`;
let branch = '';
try { branch = execFileSync('git', ['-C', checkout, 'rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch {}
const record: Session = { name: sessionName, pid: process.pid, owner, checkout, branch, purpose: options.purpose.trim(), origin: target.origin,
    watch: options.watch, headless: options.headless, started: stamp(), ready: false };
const saveRecord = (flag: string) => writeFileSync(sessionFile(sessionName), JSON.stringify(record, null, 2), { flag });
let stopping: () => void = () => process.exit(0);
// Why the session ends; logged on exit.
let endReason: string | null = null;
const end = (reason: string) => { endReason ??= reason; };
if (staysOpen) {
    // Output carries a time, so the log shows when a session ended.
    for (const method of ['log', 'error'] as const) {
        const write = console[method].bind(console);
        console[method] = (...args: unknown[]) => write(stamp(), ...args);
    }
    mkdirSync(sessionsDir, { recursive: true });
    process.title = processTitle(sessionName);
    // Name and color are chosen under a lock, so two checkouts starting at once never get the same color.
    const lock = `${sessionsDir}lock`;
    let locked = false;
    process.on('exit', () => { if (locked) rmSync(lock, { force: true }); });
    const deadline = Date.now() + 15000;
    while (!locked) {
        try {
            closeSync(openSync(lock, 'wx'));
            locked = true;
        } catch (error) {
            if (!(error instanceof Error && 'code' in error && error.code === 'EEXIST')) throw error;
            try { if (Date.now() - statSync(lock).mtimeMs > 30000) rmSync(lock, { force: true }); } catch {}
            if (Date.now() > deadline) fail(`The session registry is locked (${lock}). Try again in a moment.`);
            await sleep(100);
        }
    }
    const open = openSessions().filter(other => other.pid !== process.pid);
    const same = open.find(other => other.name === sessionName);
    if (same) fail(alreadyOpen(same));
    if (!options.headless) {
        const taken = new Set(open.map(other => other.color));
        record.color = (Object.keys(frameColors) as (keyof typeof frameColors)[]).find(color => !taken.has(color));
        if (!record.color) fail(`All ${Object.keys(frameColors).length} frame colors are in use. Stop one of your own sessions first (--list).`);
        const [frame, inactive, toolbar] = frameColors[record.color];
        mkdirSync(themeDir, { recursive: true });
        writeFileSync(`${themeDir}manifest.json`, JSON.stringify({ manifest_version: 3, name: `LSS test session ${sessionName}`,
            version: '1', theme: { colors: { frame, frame_inactive: inactive, toolbar, tab_background_text: [255, 255, 255] } } }, null, 2));
    }
    rmSync(stopFile(sessionName), { force: true });
    saveRecord('w');
    rmSync(lock, { force: true });
    locked = false;
    event(`started: ${describe(record)}, ${record.origin}${record.purpose ? `, purpose: ${record.purpose}` : ''}`);
    process.on('exit', code => {
        const reason = endReason ?? `the launcher exited (code ${code})`;
        console.log(`Session "${sessionName}" ended: ${reason}.`);
        event(`ended: ${describe(record)}: ${reason}`);
        try { if (JSON.parse(readFileSync(sessionFile(sessionName), 'utf8')).pid === process.pid) rmSync(sessionFile(sessionName)); } catch {}
        rmSync(stopFile(sessionName), { force: true });
    });
    // --stop writes who asked before it sends SIGTERM. Any other signal comes from kill, pkill or a system shutdown.
    for (const signal of ['SIGTERM', 'SIGINT', 'SIGHUP']) {
        process.on(signal, () => {
            let stop = null;
            try { stop = JSON.parse(readFileSync(stopFile(sessionName), 'utf8')); } catch {}
            end(stop?.target === process.pid ? `stopped with --stop by ${stop.by} (PID ${stop.pid})`
                : `${signal} from another process, not --stop (kill, pkill, a closed terminal or a system shutdown)`);
            stopping();
        });
    }
    process.on('uncaughtException', error => {
        end(`uncaught error: ${error.message}`);
        console.error(error);
        process.exit(1);
    });
    process.on('unhandledRejection', error => {
        end(`unhandled error: ${messageOf(error)}`);
        console.error(error);
        process.exit(1);
    });
}
if (!synthetic) mkdirSync(profile, { recursive: true });
const { context, extensionId } = await launchWithTampermonkey({
    headless: options.headless,
    userDataDir: synthetic ? undefined : profile,
    extensions: record.color ? [themeDir] : [],
    // A visible page follows its window, so the player can resize it; a headless page keeps the size for screenshots.
    viewport: options.headless ? viewport : null,
});
if (synthetic) await routeFixtures(context);
await installUserScript(context, extensionId, developmentScript(options.v2 ? 'v2' : 'v1'));

// The visible browser opens behind the active app and never takes the keyboard focus (see openPage).
const page = await openPage(context);
if (!options.headless) {
    const actual = await resizeWindow(context, page, viewport).catch(() => undefined);
    if (actual && (actual.width !== viewport.width || actual.height !== viewport.height)) {
        console.log(`The screen leaves the page ${actual.width} × ${actual.height} instead of ${viewport.width} × ${viewport.height}.`);
    }
}
page.on('pageerror', error => console.error(synthetic ? `Page error: ${error.message}`
    : 'Page error on the game page (details are not printed for live pages).'));
// Real game sessions share one sign-in per host: a new profile gets the stored cookies before the first page loads.
// Only the game hosts of the installer share a sign-in, never another site opened with --url.
const sharesSignIn = !synthetic && gameOrigins().has(target.origin);
if (sharesSignIn) {
    const state = signInState(signIn);
    if (state === 'unlocked') {
        try {
            const stored = loadSignIn(signIn, target.hostname) ?? [];
            const present = new Set((await context.cookies(target.origin)).map(cookie => `${cookie.domain} ${cookie.name}`));
            const now = Date.now() / 1000;
            const missing = stored.filter(cookie => !present.has(`${cookie.domain} ${cookie.name}`)
                && (cookie.expires === -1 || cookie.expires > now));
            if (missing.length) {
                await context.addCookies(missing);
                console.log(`Signed in with the stored sign-in for ${target.hostname}.`);
            }
        } catch {
            console.log('The stored sign-in could not be used. Sign in by hand; the next signed-in session stores it again.');
        }
    } else if (state === 'locked') {
        console.log('The stored sign-in is locked (restart or logout). Sign in by hand, or unlock it with --sign-in-unlock.');
    }
}
await page.goto(target.href);
for (const other of context.pages()) if (other !== page && !other.url().startsWith('chrome://')) await other.close();

// A visible window behind other windows is still drawn, but not while the screen is locked or asleep.
const undrawn = 'The system does not draw the browser window, for example while the screen is locked. Use --headless for fixtures.';
// Whether the layout is active in the page or its mission frame.
const styled = async () => (await Promise.all(page.frames().map(frame => frame
    .evaluate(() => ['overview', 'mission', 'window'].includes(document.documentElement.dataset.lssrV2 ?? '')
        || [...document.body?.classList ?? []].some(name => name.startsWith('lssw-'))).catch(() => false))))
    .some(Boolean);
const waitForLayout = async (timeout: number) => {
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
    const closed = new Promise<void>(resolve => context.on('close', () => resolve()));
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
    const closeWhenEmpty = () => setTimeout(() => {
        if (context.pages().length) return;
        end('the player closed the last tab or window');
        context.close().catch(() => {});
    }, 500);
    for (const open of context.pages()) open.on('close', closeWhenEmpty);
    context.on('page', added => added.on('close', closeWhenEmpty));
    // Whether the player works in this browser: --list shows a window that had the focus in the last two minutes.
    if (!options.headless) watchFocus(closed);
    if (options.watch) watchRequests(closed);
    if (sharesSignIn) keepSignIn(closed);
    await closed;
    end('the browser quit or crashed (Quit in its menu, a crash, or its process was ended)');
}

// While the game shows a signed-in overview, the session stores its cookies for the next new profile. Nothing is stored
// while the keychain is locked, and the cookies never reach the log.
function keepSignIn(closed: Promise<void>) {
    let open = true;
    let last = '';
    let told = false;
    closed.then(() => { open = false; });
    const check = async () => {
        if (!open) return;
        try {
            // Checked each time, so a keychain unlocked while the session runs is used from then on.
            if (signInState(signIn) !== 'unlocked') throw new Error('locked');
            const signedIn = await page.evaluate(() => Boolean(document.getElementById('missions_outer')));
            const cookies = signedIn ? await context.cookies(target.origin) : [];
            const current = JSON.stringify(cookies);
            if (cookies.length && current !== last && saveSignIn(signIn, target.hostname, cookies)) {
                last = current;
                if (!told) console.log(`Stored the sign-in for ${target.hostname} (encrypted).`);
                told = true;
            }
        } catch {}
        if (open) setTimeout(check, 60000);
    };
    setTimeout(check, 5000);
}

function watchFocus(closed: Promise<void>) {
    let open = true;
    closed.then(() => { open = false; });
    (async () => {
        while (open) {
            if (open && await windowFocused(context)) {
                record.playerFocusAt = stamp();
                try { saveRecord('w'); } catch {}
            }
            await sleep(3000);
        }
    })();
}

// Navigation steps for UI inspection. Game actions (alarm, dispatch, forms, purchases) are refused.
// A request file may contain a JSON array of steps:
//   {"goto": "/missions/123"}  same-origin path, GET only
//   {"click": "css", "frame": true}  tabs, disclosures and navigation links only
//   {"openMission": 0}  opens the nth mission window from the overview; its link is labelled "Alarm" but only opens
//                       the window (a GET link with class lightbox-open, never a dispatch). Allowed by the player.
//   {"colorScheme": "dark"}  OS scheme emulation
//   {"size": [1920, 1080]}  resizes the window so the page gets this size in CSS pixels (the screen can limit it)
//   {"scroll": "css", "y": 600}  {"wait": 500}  {"read": "js expression without side effects"}
//   {"select": "css", "value": "sim"}  chooses an option in one of the layout's own selects (v1 or the v2 mission layout), never
//                       a game form
//   {"reinstall": true}  rebuilds the development build, installs it again and reloads the page (a plain GET)
//   {"game": "https://www.meldkamerspel.com/"}  opens the start page of another game edition from the installer's hosts
interface Step {
    goto?: string;
    openMission?: number;
    click?: string;
    frame?: boolean;
    scroll?: string;
    y?: number;
    select?: string;
    value?: string;
    reinstall?: boolean;
    game?: string;
    size?: [number, number];
    colorScheme?: string;
    wait?: number;
    read?: string;
}
async function runSteps(page: Page, steps: Step[]) {
    const unsafe = /alarm|dispatch|patient|transport|coins?|kaufen|buy|purchase|delete|destroy|logout|sign_out|abmelden|share|freigeb|teilen/iu;
    const results = [];
    const origin = new URL(page.url()).origin;
    const scope = (step: Step) => step.frame ? page.frameLocator('iframe.lightbox_iframe, iframe[src*="/missions/"], iframe[src*="/buildings/"], iframe[src*="/vehicles/"]').first() : page;
    for (const step of steps) {
        if (step.goto) {
            const url = new URL(step.goto, origin);
            if (url.origin !== origin || unsafe.test(url.pathname)) throw new Error(`Refused navigation to ${url.pathname}`);
            await page.goto(url.href);
            results.push({ goto: url.pathname });
        } else if (step.openMission !== undefined) {
            const links = page.locator('#missions a.lightbox-open.mission-alarm-button[href^="/missions/"]:visible');
            const target = links.nth(Number(step.openMission) || 0);
            const safe = await target.evaluate(node => /^\/missions\/\d+(?:[?#]|$)/u.test(node.getAttribute('href') ?? '') &&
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
            const href = await target.evaluate(node => node.closest<HTMLAnchorElement>('a[href][target]:not([target="_self"])')?.href ?? null);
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
            const own = await target.evaluate((node, value) => node.matches('select') && !node.closest('form')
                && (Boolean(node.closest('[class*="lssw-"]')) || (node.matches('.mw-tools > select#mw-layout')
                    && ['native', 'compact', 'overview', 'sim'].includes(value))), String(step.value), { timeout: 5000 });
            if (!own) throw new Error(`Refused: not one of the layout's own selects (${step.select}).`);
            // The setting may sit in a closed menu: set it like the player would and report the change.
            const chosen = await target.evaluate((node, value) => {
                if (!(node instanceof HTMLSelectElement) || ![...node.options].some(option => option.value === value)) return false;
                node.value = value;
                node.dispatchEvent(new Event('change', { bubbles: true }));
                return true;
            }, String(step.value), { timeout: 5000 });
            if (!chosen) throw new Error(`No option ${step.value} in ${step.select}.`);
            await page.waitForTimeout(400);
            results.push({ select: step.select, value: String(step.value) });
        } else if (step.reinstall) {
            await installUserScript(context, extensionId, developmentScript(options.v2 ? 'v2' : 'v1'));
            await page.reload();
            await page.waitForTimeout(1500);
            results.push({ reinstall: true });
        } else if (step.game) {
            const url = new URL(step.game);
            if (url.pathname !== '/' || url.search || !gameOrigins().has(url.origin)) throw new Error(`Refused: not a game start page (${step.game}).`);
            await page.goto(url.href);
            results.push({ game: url.origin });
        } else if (step.size) {
            const size = pageSize(...step.size);
            const actual = options.headless ? (await page.setViewportSize(size), size) : await resizeWindow(page.context(), page, size);
            await page.waitForTimeout(500);
            results.push({ size: [actual.width, actual.height] });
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

// Observation on request: optional navigation steps, then a screenshot and scripts/inspect-ui.mts of the focused tab.
function watchRequests(closed: Promise<void>) {
    const dir = liveDir;
    mkdirSync(dir, { recursive: true });
    const request = `${dir}request`;
    // Read on every request, so a changed report needs no restart of the session.
    const inspect = () => stripTypeScriptTypes(readFileSync(new URL('./inspect-ui.mts', import.meta.url), 'utf8'));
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
                let ask: { message?: string; focus?: boolean } = {};
                try { ask = text ? JSON.parse(text) : {}; } catch { ask = { message: text }; }
                const message = String(ask.message ?? 'Please take a look at the test browser.').slice(0, 200);
                const pages = context.pages().filter(other => !other.url().startsWith('chrome'));
                if (options.headless) {
                    console.log(`No window to show in a headless session: ${message}`);
                    await new Promise(resolve => setTimeout(resolve, 500));
                    continue;
                }
                const last = pages.at(-1);
                if (last) await requestAttention(context, last, { focus: ask.focus === true }).catch(() => {});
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
                    if (!active) throw new Error('No open tab to capture.');
                    const name = `${dir}shot-${++count}`;
                    const results = steps ? await runSteps(active, JSON.parse(steps)) : [];
                    if (results.length) writeFileSync(`${name}.steps.json`, JSON.stringify(results, null, 2));
                    await active.screenshot({ path: `${name}.png`, timeout: 10000 }).catch(error => {
                        throw new Error(`${undrawn.split('. ')[0]}. (${error.message.split('\n')[0]})`);
                    });
                    const report = await active.evaluate(inspect()).catch(error => ({ error: error.message }));
                    writeFileSync(`${name}.json`, JSON.stringify(report, null, 2));
                    console.log(`Saved ${name}.png and ${name}.json.`);
                } catch (error) {
                    console.log(`Capture failed: ${messageOf(error)}`);
                }
            }
            await new Promise(resolve => setTimeout(resolve, 500));
        }
    })();
}

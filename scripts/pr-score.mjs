// The non-blocking PR score (#163): measures the v2 userscript of a checkout and compares two measurements.
//   node scripts/pr-score.mjs measure [<root>] --out <file.json> [--shots <dir>]
//   node scripts/pr-score.mjs report <base.json> <head.json>      prints Markdown
// <root> is the checkout whose v2 build is measured (default: this one). It must lie inside this checkout so its
// build finds the installed packages. Both measurements use this checkout's synthetic fixtures, so the same input
// meets both builds. Nothing here decides whether a pull request may merge.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const here = new URL('../', import.meta.url);
const fixture = path => readFileSync(new URL(`tests/fixtures/${path}`, here), 'utf8');
const origin = 'https://game.test';
const denseMissions = 300;
const runs = 5;

/** The overview fixture with many missions: the first mission entry repeated, each with its own ids. */
export function denseOverview(html, count = denseMissions) {
    const entry = html.match(/<article class="missionSideBarEntry">[\s\S]*?<\/article>/u)?.[0];
    if (!entry) return html;
    const copies = Array.from({ length: count - 1 }, (_, index) => entry.replace(/(id="[\w-]+_)1"/gu, `$1${index + 2}"`));
    return html.replace(entry, entry + copies.join(''));
}

const views = [
    { name: 'overview', path: '/?lang=en' },
    { name: 'mission', path: '/missions/1?kind=own&vehicleTable&lang=en' },
];

async function measure(root, shots) {
    const { buildV2 } = await import(pathToFileURL(resolve(root, 'scripts/build-v2.mjs')).href);
    // The bundler names each source file in a comment relative to the working directory; a nested checkout's
    // longer paths would count as size.
    const nested = relative(process.cwd(), root);
    const script = nested ? (await buildV2()).replaceAll(nested.split(sep).join('/') + '/', '') : await buildV2();
    const { chromium } = await import('@playwright/test');
    const { default: AxeBuilder } = await import('@axe-core/playwright');
    const browser = await chromium.launch();
    const files = {
        '/': search => (search.has('dense') ? denseOverview(fixture('overview.html')) : fixture('overview.html')),
        '/missions/1': () => fixture('mission.html'),
        '/fixture/native.js': () => fixture('native.js'),
        '/fixture/native.css': () => fixture('native.css'),
    };
    const types = { js: 'application/javascript', css: 'text/css' };
    const open = async () => {
        const context = await browser.newContext({ viewport: { width: 1440, height: 860 } });
        await context.route(/^https:\/\/game\.test\//u, route => {
            const { pathname, searchParams } = new URL(route.request().url());
            const body = files[pathname]?.(searchParams);
            if (body === undefined) return route.fulfill({ status: 404 });
            return route.fulfill({ body, contentType: types[pathname.split('.').pop()] ?? 'text/html' });
        });
        await context.addInitScript(source => {
            // Time until the SimModus list stands, and main-thread time lost to long tasks until then.
            window.__score = { blocked: 0 };
            new PerformanceObserver(list => {
                for (const task of list.getEntries()) window.__score.blocked += Math.max(0, task.duration - 50);
            }).observe({ type: 'longtask', buffered: true });
            new MutationObserver((records, observer) => {
                if (!document.querySelector('.lssr-list-foot')) return;
                window.__score.ready = performance.now();
                observer.disconnect();
            }).observe(document, { childList: true, subtree: true });
            window.unsafeWindow = window;
            new Function(source)();
        }, script);
        return context;
    };

    const result = { size: Buffer.byteLength(script), gzip: gzipSync(script).length, ready: null, blocked: null, axe: {} };
    const ready = [];
    const blocked = [];
    for (let run = 0; run < runs; run += 1) {
        const context = await open();
        const page = await context.newPage();
        await page.goto(`${origin}/?dense&lang=en`);
        // A build without the SimModus list (an older base) has no ready time; its blocked time counts until then.
        await page.waitForFunction(() => window.__score.ready, null, { timeout: 4000 }).catch(() => {});
        const score = await page.evaluate(() => window.__score);
        if (score.ready) ready.push(score.ready);
        blocked.push(score.blocked);
        await context.close();
    }
    const median = values => (values.length ? values.sort((a, b) => a - b)[Math.floor(values.length / 2)] : null);
    result.ready = median(ready);
    result.blocked = median(blocked);

    const context = await open();
    const page = await context.newPage();
    for (const view of views) {
        await page.goto(origin + view.path);
        await page.waitForFunction(() => document.documentElement.dataset.lssrV2, null, { timeout: 15000 }).catch(() => {});
        await page.waitForTimeout(500);
        const { violations } = await new AxeBuilder({ page }).analyze();
        result.axe[view.name] = Object.fromEntries(violations.map(violation => [violation.id, violation.nodes.length]));
        if (shots) {
            mkdirSync(shots, { recursive: true });
            await page.screenshot({ path: resolve(shots, `${view.name}.png`) });
        }
    }
    await context.close();
    await browser.close();
    return result;
}

const kb = bytes => `${(bytes / 1024).toFixed(1)} KB`;
const ms = value => (value == null ? 'n/a' : `${Math.round(value)} ms`);
const change = (base, head, format) => {
    if (base == null || head == null) return '';
    const delta = head - base;
    if (Math.abs(delta) < 0.5) return '±0';
    return `${delta > 0 ? '+' : '−'}${format(Math.abs(delta))}`;
};
const count = axe => Object.values(axe ?? {}).reduce((sum, nodes) => sum + nodes, 0);

/** The score comment, comparing the head of a pull request with its base. */
export function report(base, head) {
    const rows = [
        ['Script size', kb(base.size), kb(head.size), change(base.size, head.size, kb)],
        ['Script size, gzip', kb(base.gzip), kb(head.gzip), change(base.gzip, head.gzip, kb)],
        [`SimModus list ready, ${denseMissions} missions (median of ${runs})`, ms(base.ready), ms(head.ready), change(base.ready, head.ready, ms)],
        ['Main thread blocked until then', ms(base.blocked), ms(head.blocked), change(base.blocked, head.blocked, ms)],
    ];
    for (const view of views.map(({ name }) => name)) {
        const before = count(base.axe[view]);
        const after = count(head.axe[view]);
        rows.push([`axe violations, ${view}`, String(before), String(after), change(before, after, String)]);
    }
    const lines = ['<!-- lssr-score -->', '### PR score', '',
        'Non-blocking (#163). Measured on synthetic fixtures in Chromium on a shared runner, so times vary by a few ms.', '',
        '| | Base | This PR | Change |', '|---|---:|---:|---:|', ...rows.map(row => `| ${row.join(' | ')} |`)];
    const rules = new Set([...Object.values(head.axe), ...Object.values(base.axe)].flatMap(Object.keys));
    const changed = [...rules].flatMap(rule => views.map(({ name }) => {
        const before = base.axe[name]?.[rule] ?? 0;
        const after = head.axe[name]?.[rule] ?? 0;
        return before === after ? null : `- \`${rule}\` on ${name}: ${before} → ${after}`;
    })).filter(Boolean);
    if (changed.length) lines.push('', '<details><summary>axe rules that changed</summary>', '', ...changed, '', '</details>');
    lines.push('', 'Screenshots of both builds are in the workflow run\'s `pr-score` artifact.');
    return lines.join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const [command, ...rest] = process.argv.slice(2);
    const option = name => {
        const index = rest.indexOf(name);
        return index < 0 ? undefined : rest.splice(index, 2)[1];
    };
    if (command === 'measure') {
        const out = option('--out');
        const shots = option('--shots');
        const root = resolve(rest[0] ?? fileURLToPath(here));
        const result = await measure(root, shots);
        const json = JSON.stringify(result, null, 2);
        if (out) writeFileSync(out, json);
        else console.log(json);
    } else if (command === 'report') {
        const [base, head] = rest.map(file => JSON.parse(readFileSync(file, 'utf8')));
        console.log(report(base, head));
    } else {
        console.error('Usage: node scripts/pr-score.mjs measure [<root>] --out <file.json> [--shots <dir>] | report <base.json> <head.json>');
        process.exit(2);
    }
}

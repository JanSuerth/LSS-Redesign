// The non-blocking PR score (#163) measures the v2 userscript of a checkout and compares two measurements.
// Both measurements use this checkout's synthetic fixtures and Playwright version.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import type { Browser } from '@playwright/test';
import { readFixture as fixture } from '../tests/read-fixture.ts';
import { denseMissions, parseScore, readinessLimit, report, runs, views, type Score } from './pr-score-report.mts';

const here = new URL('../', import.meta.url);
type Task = Pick<PerformanceEntry, 'startTime' | 'duration'>;
type Sample = { ready: number; tasks: Task[] } | null;
type ScoreWindow = typeof window & { __score: Promise<Sample>; unsafeWindow: Window };
const origin = 'https://game.test';

/** Expand and audit the native overview before the timed runs. */
export async function denseOverview(browser: Browser, html: string) {
    const page = await browser.newPage({ serviceWorkers: 'block' });
    try {
        await page.route('**/*', route => route.abort());
        return await page.evaluate(({ html, count }) => {
            const doc = new DOMParser().parseFromString(html, 'text/html');
            const selector = '#missions-panel-body .missionSideBarEntry';
            const entries = [...doc.querySelectorAll(selector)];
            const usedIds = new Set([...doc.querySelectorAll('[id]')].map(element => element.id));
            if (!entries.length || entries.length > count) throw new Error(`Cannot build a fixture with ${count} missions.`);
            let last = entries[entries.length - 1];
            for (let index = entries.length; index < count; index += 1) {
                const copy = entries[index % entries.length].cloneNode(true) as Element;
                for (const element of [copy, ...copy.querySelectorAll('[id]')]) {
                    if (!element.hasAttribute('id')) continue;
                    const prefix = element.id.replace(/_\d+$/u, '');
                    let suffix = index + 1;
                    while (usedIds.has(`${prefix}_${suffix}`)) suffix += 1;
                    element.id = `${prefix}_${suffix}`;
                    usedIds.add(element.id);
                }
                last.after(copy);
                last = copy;
            }
            const ids = [...doc.querySelectorAll('[id]')].map(element => element.id);
            if (doc.querySelectorAll(selector).length !== count || new Set(ids).size !== ids.length) {
                throw new Error(`Expected ${count} synthetic missions with unique IDs.`);
            }
            return `<!doctype html>\n${doc.documentElement.outerHTML}`;
        }, { html, count: denseMissions });
    } finally {
        await page.close();
    }
}

export function blockedUntil(ready: number, tasks: Task[]) {
    return tasks.reduce((total, { startTime, duration }) => total + Math.max(0, Math.min(duration, ready - startTime) - 50), 0);
}

export function median(values: number[]) {
    if (!values.length) return null;
    const sorted = values.toSorted((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

export function summarizeTiming(samples: Sample[]) {
    const completed = samples.filter(sample => sample !== null);
    return {
        completed: completed.length,
        ready: completed.length === runs ? median(completed.map(sample => sample.ready)) : null,
        blocked: completed.length === runs ? median(completed.map(sample => blockedUntil(sample.ready, sample.tasks))) : null,
    };
}

const viewPaths = {
    overview: '/?lang=en',
    mission: '/missions/1?kind=own&vehicleTable&lang=en',
};

async function measure(root: string, shots: string | undefined, allowMissingBuild: boolean) {
    // PRs may compare against a checkout from before the TypeScript migration.
    const build = ['scripts/build-v2.mts', 'scripts/build-v2.mjs'].find(path => existsSync(resolve(root, path)));
    if (!build || !existsSync(resolve(root, 'package-lock.json'))) {
        if (allowMissingBuild && existsSync(root)) return { status: 'unavailable' };
        throw new Error(`Missing the v2 build or dependency lockfile in ${root}.`);
    }
    // esbuild uses the working directory for its source path comments. Build in each checkout's own directory.
    const script = execFileSync(process.execPath, ['--input-type=module', '--eval',
        `import { buildV2 } from './${build}'; process.stdout.write(await buildV2());`],
    { cwd: root, encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 });
    const { chromium } = await import('@playwright/test');
    const { default: AxeBuilder } = await import('@axe-core/playwright');
    const overview = fixture('overview.html');
    const files: Record<string, () => string> = {
        '/missions/1': () => fixture('mission.html'),
        '/fixture/native.js': () => fixture('native.js'),
        '/fixture/native.css': () => fixture('native.css'),
    };
    const types: Record<string, string> = { js: 'application/javascript', css: 'text/css' };
    const browser = await chromium.launch();
    const open = async (dense?: string) => {
        const context = await browser.newContext({ viewport: { width: 1440, height: 860 }, serviceWorkers: 'block' });
        await context.route('**/*', route => {
            const url = new URL(route.request().url());
            if (url.origin !== origin) return route.abort();
            const body = url.pathname === '/' ? dense ?? overview : files[url.pathname]?.();
            if (body === undefined) return route.fulfill({ status: 404 });
            return route.fulfill({ body, contentType: types[url.pathname.slice(url.pathname.lastIndexOf('.') + 1)] ?? 'text/html' });
        });
        await context.addInitScript(({ script, limit }) => {
            if (limit) {
                (window as ScoreWindow).__score = new Promise(resolve => {
                    if (!PerformanceObserver.supportedEntryTypes.includes('longtask')) {
                        resolve(null);
                        return;
                    }
                    const tasks: Task[] = [];
                    const record = (entries: PerformanceEntry[]) => {
                        for (const { startTime, duration } of entries) tasks.push({ startTime, duration });
                    };
                    const observer = new PerformanceObserver(list => record(list.getEntries()));
                    observer.observe({ type: 'longtask', buffered: true });
                    const mutations = new MutationObserver(() => {
                        if (!document.querySelector('.lssr-list-foot')) return;
                        const ready = performance.now();
                        clearTimeout(timeout);
                        mutations.disconnect();
                        // Collect the task containing readiness after it ends. The report clips it to the readiness time.
                        setTimeout(() => finish(ready), 0);
                    });
                    const finish = (ready: number | null) => {
                        mutations.disconnect();
                        record(observer.takeRecords());
                        observer.disconnect();
                        resolve(ready !== null && ready <= limit ? { ready, tasks } : null);
                    };
                    const timeout = setTimeout(() => finish(null), Math.max(0, limit - performance.now()));
                    mutations.observe(document, { childList: true, subtree: true });
                });
            }
            (window as ScoreWindow).unsafeWindow = window;
            new Function(script)();
        }, { script, limit: dense ? readinessLimit : 0 });
        return context;
    };

    try {
        const dense = await denseOverview(browser, overview);
        const samples = [];
        for (let run = 0; run < runs; run += 1) {
            const context = await open(dense);
            const page = await context.newPage();
            await page.goto(`${origin}/?dense&lang=en`, { waitUntil: 'domcontentloaded' });
            samples.push(await page.evaluate(() => (window as ScoreWindow).__score));
            await context.close();
        }
        const axe: Score['axe'] = { overview: {}, mission: {} };
        const context = await open();
        const page = await context.newPage();
        for (const view of views) {
            const path = viewPaths[view];
            await page.goto(origin + path);
            await page.waitForFunction(() => document.documentElement.dataset.lssrV2, null, { timeout: 15000 });
            await page.waitForTimeout(500);
            const { violations } = await new AxeBuilder({ page }).analyze();
            axe[view] = Object.fromEntries(violations.map(violation => [violation.id, violation.nodes.length]));
            if (shots) {
                mkdirSync(shots, { recursive: true });
                await page.screenshot({ path: resolve(shots, `${view}.png`) });
            }
        }
        await context.close();
        return { size: Buffer.byteLength(script), gzip: gzipSync(script).length, ...summarizeTiming(samples), axe };
    } finally {
        await browser.close();
    }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const [command, ...rest] = process.argv.slice(2);
    const option = (name: string) => {
        const index = rest.indexOf(name);
        return index < 0 ? undefined : rest.splice(index, 2)[1];
    };
    if (command === 'measure') {
        const out = option('--out');
        const shots = option('--shots');
        const allowMissingBuild = rest.includes('--allow-missing-build');
        if (allowMissingBuild) rest.splice(rest.indexOf('--allow-missing-build'), 1);
        const root = resolve(rest[0] ?? fileURLToPath(here));
        const result = await measure(root, shots, allowMissingBuild);
        const json = JSON.stringify(result, null, 2);
        if (out) writeFileSync(out, json);
        else console.log(json);
    } else if (command === 'report') {
        const [base, head] = rest;
        console.log(report(parseScore(readFileSync(base), { allowUnavailable: true }), parseScore(readFileSync(head))));
    } else {
        console.error('Usage: node scripts/pr-score.mts measure [<root>] [--allow-missing-build] [--out <file.json>] [--shots <dir>] | report <base.json> <head.json>');
        process.exit(2);
    }
}

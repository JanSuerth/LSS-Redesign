import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, globSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { JSONReport, JSONReportSuite } from '@playwright/test/reporter';
import { parseScore, runs, views, type Score } from './pr-score-report.mts';

type Results = Record<string, { passed: number; total: number }>;
type Snapshot = { time: string; revision: string; results: Results; score?: Score };

export function count(suite: JSONReportSuite): Results[string] {
    const tests = suite.specs.flatMap(spec => spec.tests);
    const passed = tests.filter(t => t.status === 'expected' && t.results.at(-1)?.status === 'passed').length;
    return (suite.suites ?? []).map(count).reduce((sum, child) => ({
        passed: sum.passed + child.passed, total: sum.total + child.total,
    }), { passed, total: tests.length });
}

const probes = [
    'Check keyboard focus and live counters after replacing a mission panel in a frame.',
    'Compare light, dark and automatic themes in a narrow laptop window.',
    'Switch languages across tabs and check long labels and missing translations.',
    'Check the signed release offline in an isolated profile after changing channels.',
    'Compare dense overview readiness and blocked time on the same machine.',
    'Follow the installation guide from the website in each supported language.',
    'Inspect new data flows and fixtures for privacy and native control ownership.',
];

export function summary(current: Snapshot, previous?: Snapshot) {
    const lines = [`## Project quality · ${current.time} · ${current.revision}`,
        '', '| Area | Passed | Rate | Change |', '| --- | ---: | ---: | --- |'];
    const before = previous?.results ?? {};
    for (const name of new Set([...Object.keys(current.results), ...Object.keys(before)])) {
        const { passed, total } = current.results[name] ?? { passed: 0, total: 0 };
        const old = before[name];
        const change = !total ? 'Missing evidence' : !old ? 'New' : [
            total - passed > old.total - old.passed ? 'Regression' : '',
            total < old.total ? 'Fewer checks' : total - passed < old.total - old.passed ? 'Improved' : '',
        ].filter(Boolean).join(', ');
        const rate = total ? Math.floor(100 * passed / total) + '%' : '—';
        lines.push(`| ${name} | ${passed}/${total} | ${rate} | ${change} |`);
    }
    const score = current.score;
    if (score) {
        lines.push('', `Ready ${score.ready ?? 'unknown'} ms · blocked ${score.blocked ?? 'unknown'} ms · gzip ${score.gzip} bytes`);
        for (const view of views) {
            const old = previous?.score?.axe[view];
            const now = score.axe[view];
            lines.push(`- ${view} axe nodes by rule · ${JSON.stringify(now)}`);
            if (!old) continue;
            for (const rule of new Set([...Object.keys(old), ...Object.keys(now)])) {
                const from = old[rule] ?? 0;
                const to = now[rule] ?? 0;
                if (from !== to) lines.push(`  - ${to > from ? 'Regression' : 'Improved'} · ${rule} · ${from} → ${to}`);
            }
        }
    }
    const week = Math.floor(Date.parse(current.time) / (7 * 86400000));
    lines.push('', 'Next exploratory check after investigating gaps and regressions', '', probes[week % probes.length]);
    return lines.join('\n') + '\n';
}

export function incomplete(results: Results) {
    return Object.entries(results).some(([name, row]) =>
        !name.startsWith('axe / ') && (!row.total || row.passed !== row.total));
}

// A filtered or accidentally ignored file never enters Playwright's JSON report.
export function checkInventory(results: Results, paths: string[]) {
    for (const path of paths) {
        const file = path.split(sep).join('/');
        const name = file.startsWith('extension/')
            ? 'Tampermonkey / ' + file.slice('extension/'.length)
            : 'Chromium / ' + file;
        results[name] ??= { passed: 0, total: 0 };
    }
}

function readEvidence<T>(file: string, parse: (text: string) => T): T | undefined {
    try {
        return parse(readFileSync(file, 'utf8'));
    } catch {
        console.warn('Missing or invalid quality evidence:', file);
        return undefined;
    }
}

export function parseBaseline(text: string): Snapshot {
    const data = JSON.parse(text) as Snapshot;
    if (!data?.results || typeof data.results !== 'object' || Array.isArray(data.results)
        || Object.values(data.results).some(row => !Number.isSafeInteger(row?.passed)
            || !Number.isSafeInteger(row.total) || row.passed < 0 || row.passed > row.total)) {
        throw new Error('Invalid quality baseline');
    }
    if (data.score !== undefined) parseScore(JSON.stringify(data.score));
    return data;
}

function assess() {
    const dir = '.local/quality';
    mkdirSync(dir, { recursive: true });
    const temp = mkdtempSync(dir + '/run-');
    const results: Results = {};
    const snapshot: Snapshot = {
        time: new Date().toISOString(), results,
        revision: execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim()
            + (execFileSync('git', ['status', '--porcelain']).length ? ' (working tree)' : ''),
    };
    function run(name: string, args: string[], report?: string) {
        console.log('Checking', name);
        const child = spawnSync(process.execPath, args, {
            stdio: 'inherit', env: { ...process.env, PLAYWRIGHT_JSON_OUTPUT_FILE: report },
        });
        if (child.error) console.error(child.error.message);
        results[name] = { passed: Number(child.status === 0), total: 1 };
        if (child.status !== 0) process.exitCode = 1;
        return child.status === 0;
    }
    try {
        run('Sources and installer', ['scripts/check.mts']);
        run('Types', ['scripts/typecheck.mts']);
        run('Locales', ['scripts/check-locales.mts']);
        run('v2 build', ['scripts/build-v2.mts']);
        for (const [name, config] of [['Chromium', 'playwright.config.ts'], ['Tampermonkey', 'playwright.extension.config.ts']]) {
            const file = `${temp}/${name}.json`;
            run(name, ['node_modules/@playwright/test/cli.js', 'test', '-c', config, '--reporter=dot,json'], file);
            const suites = readEvidence(file, text => (JSON.parse(text) as JSONReport).suites) ?? [];
            if (!suites.length) results[name] = { passed: 0, total: 0 };
            for (const suite of suites) results[`${name} / ${suite.file}`] = count(suite);
        }
        checkInventory(results, globSync('**/*.spec.ts', { cwd: 'tests' }));
        const file = temp + '/score.json';
        if (run('PR measurement', ['scripts/pr-score.mts', 'measure', '--out', file])) {
            snapshot.score = readEvidence(file, text => parseScore(text));
        }
        if (snapshot.score) {
            const score = snapshot.score;
            results['Dense overview starts'] = { passed: score.completed, total: runs };
            for (const view of views) {
                results[`axe / ${view}`] = { passed: Number(!Object.keys(score.axe[view]).length), total: 1 };
            }
        } else results['PR measurement'] = { passed: 0, total: 1 };
        const latest = dir + '/latest.json';
        const baseline = process.env.QUALITY_BASELINE ?? latest;
        const previous = existsSync(baseline) ? readEvidence(baseline, parseBaseline) : undefined;
        if (incomplete(results)) process.exitCode = 1;
        const markdown = summary(snapshot, previous);
        console.log(markdown);
        writeFileSync(latest, JSON.stringify(snapshot, null, 2));
        writeFileSync(dir + '/latest.md', markdown);
        if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown);
        appendFileSync(dir + '/history.jsonl', JSON.stringify(snapshot) + '\n');
    } finally {
        rmSync(temp, { recursive: true, force: true });
    }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) assess();

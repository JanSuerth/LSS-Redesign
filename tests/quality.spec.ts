import { expect, test } from '@playwright/test';
import type { JSONReportSuite } from '@playwright/test/reporter';
import { count, incomplete, parseBaseline, summary } from '../scripts/quality.mts';

const baseline = { time: '2026-01-01T00:00:00Z', revision: 'abc', results: {
    controls: { passed: 1000, total: 1000 }, installer: { passed: 1, total: 1 },
} };

test('a single regression cannot round up to 100% and a disappeared suite stays visible', () => {
    const report = summary({ ...baseline, results: { controls: { passed: 999, total: 1000 } } }, baseline);
    expect(report).toContain('controls | 999/1000 | 99% | Regression');
    expect(report).toContain('installer | 0/0 | — | Missing evidence');
});

test('smaller suites are flagged even when all remaining checks pass', () => {
    const report = summary({ ...baseline, results: { controls: { passed: 1, total: 1 } } }, baseline);
    expect(report).toContain('1/1 | 100% | Fewer checks');
});

test('nested skipped, flaky and expected failures never earn a pass', () => {
    const suite = { specs: [], suites: [{ specs: [{ tests: [
        { status: 'expected', results: [{ status: 'passed' }] },
        { status: 'expected', results: [{ status: 'failed' }] },
        { status: 'skipped', results: [] },
        { status: 'flaky', results: [{ status: 'failed' }, { status: 'passed' }] },
    ] }] }] } as unknown as JSONReportSuite;
    expect(count(suite)).toEqual({ passed: 1, total: 4 });
});

test('a clean run still rotates exploratory checks every week', () => {
    const next = summary({ ...baseline, time: '2026-01-08T00:00:00Z' });
    expect(next.trim().split('\n').at(-1)).not.toBe(summary(baseline).trim().split('\n').at(-1));
});

test('axe regressions stay visible when the view already had findings', () => {
    const score = { size: 200, gzip: 100, ready: 20, blocked: 0, completed: 5, axe: { mission: { contrast: 2 }, overview: {} } };
    const after = structuredClone(score);
    after.axe.mission.contrast++;
    expect(summary({ ...baseline, score: after }, { ...baseline, score })).toContain('Regression · contrast · 2 → 3');
});

test('incomplete evidence fails the run while axe stays advisory', () => {
    expect(incomplete({ 'axe / overview': { passed: 0, total: 1 } })).toBe(false);
    expect(incomplete({ extension: { passed: 0, total: 0 } })).toBe(true);
    expect(incomplete({ startup: { passed: 4, total: 5 } })).toBe(true);
    expect(incomplete(baseline.results)).toBe(false);
});

test('a shrinking suite can also regress', () => {
    const report = summary({ ...baseline, results: { controls: { passed: 5, total: 9 } } }, baseline);
    expect(report).toContain('Regression, Fewer checks');
});

test('invalid saved measurements cannot be compared as valid baselines', () => {
    expect(parseBaseline(JSON.stringify(baseline))).toEqual(baseline);
    expect(() => parseBaseline(JSON.stringify({ ...baseline, score: {} }))).toThrow();
    expect(() => parseBaseline('{"results":{"a":{"passed":2,"total":1}}}')).toThrow();
});

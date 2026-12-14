import { expect, test } from '@playwright/test';
import { publishScore, type ScoreApi } from '../scripts/pr-score-comment.mts';
import { blockedUntil, denseOverview, median, summarizeTiming } from '../scripts/pr-score.mts';
import { parseScore, report } from '../scripts/pr-score-report.mts';

const sampleScore = { size: 1024, gzip: 650, ready: 100, blocked: 0, completed: 5, axe: { overview: {}, mission: {} } };

test('dense score fixture preserves native entries and has 300 unique IDs', async ({ browser, page }) => {
    const source = '<!doctype html><div id="missions-panel-body">'
        + '<article class="missionSideBarEntry active" data-fixture="first"><p id="mission_bar_1">One</p></article>'
        + '<article data-fixture="second" class="missionSideBarEntry"><p id="mission_bar_3">Two</p></article></div>';
    await page.setContent(await denseOverview(browser, source));
    const entries = page.locator('.missionSideBarEntry');
    await expect(entries).toHaveCount(300);
    await expect(entries.nth(0)).toHaveAttribute('data-fixture', 'first');
    await expect(entries.nth(1).locator('#mission_bar_3')).toHaveText('Two');
    const ids = await entries.locator('[id]').evaluateAll(elements => elements.map(element => element.id));
    expect(new Set(ids).size).toBe(300);
});

test('blocking stops at readiness and timing requires all five samples', () => {
    const tasks = [{ startTime: 0, duration: 70 }, { startTime: 75, duration: 90 }, { startTime: 200, duration: 100 }];
    expect(blockedUntil(130, tasks)).toBe(25);
    expect(blockedUntil(110, tasks)).toBe(20);
    expect(median([50, 20, 42, 5])).toBe(31);
    const samples = [140, 110, 150, 100, 130].map(ready => ({ ready, tasks }));
    expect(summarizeTiming(samples)).toEqual({ ready: 130, blocked: 25, completed: 5 });
    expect(summarizeTiming([...samples.slice(0, 4), null])).toEqual({ ready: null, blocked: null, completed: 4 });
});

test('score data validates before rendering exact byte deltas and missing values', () => {
    const changed = { ...sampleScore, size: 1025, gzip: 649 };
    expect(report(sampleScore, changed)).toContain('| Script size | 1.0 KiB | 1.0 KiB | +1 B |');
    expect(report(sampleScore, changed)).toContain('| Script size, gzip | 0.6 KiB | 0.6 KiB | −1 B |');
    const base = parseScore('{"status":"unavailable"}', { allowUnavailable: true });
    const text = report(base, sampleScore);
    expect(text).toContain('| Readiness runs completed | n/a | 5/5 |  |');
    expect(text).toContain('| axe violations, overview (affected nodes) | n/a | 0 |  |');
    expect(() => parseScore('{"status":"unavailable"}')).toThrow('Invalid score data');
    expect(() => parseScore('{ invalid artifact content')).toThrow(/^Invalid score JSON\.$/u);
    expect(() => parseScore(JSON.stringify({ ...sampleScore, completed: 4 }))).toThrow('Invalid readiness measurement');
    const unsafe = { ...sampleScore, axe: { overview: { '`\n@some-team': 1 }, mission: {} } };
    expect(() => parseScore(JSON.stringify(unsafe))).toThrow('Invalid axe results');
});

const repository = { id: 12, full_name: 'example/project' };
const head = { repo: { id: 12 }, sha: 'a'.repeat(40) };
const base = { repo: { id: 12 }, ref: 'main' };
const target = { number: 42, id: 24, head, base };
const event = {
    repository,
    workflow_run: {
        id: 123, run_attempt: 2, event: 'pull_request', conclusion: 'success', path: '.github/workflows/score.yml',
        repository, head_repository: repository, head_sha: head.sha, pull_requests: [target],
    },
};

function fakeApi(comments: () => ReturnType<ScoreApi['pages']>) {
    const writes: Parameters<ScoreApi['write']>[] = [];
    return {
        writes,
        get: endpoint => {
            expect(endpoint).toBe('repos/example/project/pulls/42');
            return { state: 'open', ...target };
        },
        pages: (endpoint, field) => {
            if (field === 'artifacts') {
                expect(endpoint).toBe('repos/example/project/actions/runs/123/artifacts?name=pr-score-2&per_page=100');
                return [{ id: 10, name: 'pr-score-2', expired: false, size_in_bytes: 150 }];
            }
            expect(endpoint).toBe('repos/example/project/issues/42/comments?per_page=100');
            return comments();
        },
        readArtifact: (root, id) => {
            expect([root, id]).toEqual(['repos/example/project', 10]);
            return { 'base.json': '{"status":"unavailable"}', 'head.json': JSON.stringify(sampleScore) };
        },
        write: (...args) => writes.push(args),
    } satisfies ScoreApi & { writes: typeof writes };
}

test('publisher updates only the matching bot comment and stops if lookup fails', () => {
    const api = fakeApi(() => [
        { id: 7, body: '<!-- lssr-score -->', user: { login: 'contributor' } },
        { id: 8, body: 'A different bot comment', user: { login: 'github-actions[bot]' } },
        { id: 9, body: '<!-- lssr-score -->\nOld score', user: { login: 'github-actions[bot]' } },
    ]);
    publishScore(event, api);
    expect(api.writes).toEqual([['PATCH', 'repos/example/project/issues/comments/9', expect.stringContaining('### PR score')]]);

    const failing = fakeApi(() => { throw new Error('Comments lookup failed'); });
    expect(() => publishScore(event, failing)).toThrow('Comments lookup failed');
    expect(failing.writes).toEqual([]);
});

test('publisher skips fork runs and stale head commits', () => {
    const api = fakeApi(() => []);
    const fork = { ...event, workflow_run: { ...event.workflow_run, head_repository: { id: 34 } } };
    const fail = (): never => { throw new Error('Unexpected API lookup'); };
    const forbidden: ScoreApi = { get: fail, pages: fail, readArtifact: fail, write: fail };
    expect(() => publishScore(fork, forbidden)).not.toThrow();
    publishScore(event, { ...api, get: () => ({ ...target, state: 'open', head: { ...head, sha: 'b'.repeat(40) } }) });
    expect(api.writes).toEqual([]);
});

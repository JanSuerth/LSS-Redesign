// Data validation and Markdown rendering shared by the read-only and publishing workflows.
export const denseMissions = 300;
export const runs = 5;
export const readinessLimit = 4000;
export const views = ['overview', 'mission'] as const;
export const marker = '<!-- lssr-score -->';
export const maxScoreBytes = 16 * 1024;

type Violations = Record<string, number>;
export interface Score {
    size: number;
    gzip: number;
    ready: number | null;
    blocked: number | null;
    completed: number;
    axe: Record<typeof views[number], Violations>;
}
type Unavailable = { status: 'unavailable' };
type Reading = number | null | undefined;
type Format = (value: number) => string;

const ownKeys = <K extends string>(value: unknown, keys: readonly K[]): value is Record<K, unknown> =>
    value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const integer = (value: unknown, min: number, max: number): value is number =>
    typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
const duration = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= readinessLimit;

function validRules(violations: unknown): violations is Violations {
    return violations !== null && typeof violations === 'object' && !Array.isArray(violations)
        && Object.keys(violations).length <= 100
        && Object.entries(violations).every(([rule, count]) => /^[a-z][a-z0-9-]{0,63}$/u.test(rule) && integer(count, 1, 100000));
}

/** Validate the entire artifact record before any of its data reaches the bot comment. */
export function parseScore(json: string | Buffer, options?: { allowUnavailable?: false }): Score;
export function parseScore(json: string | Buffer, options: { allowUnavailable: true }): Score | Unavailable;
export function parseScore(json: string | Buffer, { allowUnavailable = false } = {}): Score | Unavailable {
    if (Buffer.byteLength(json) > maxScoreBytes) throw new Error('Score data exceeds the size limit.');
    let score: unknown;
    try {
        score = JSON.parse(json.toString());
    } catch {
        throw new Error('Invalid score JSON.');
    }
    if (allowUnavailable && ownKeys(score, ['status']) && score.status === 'unavailable') return { status: 'unavailable' };
    if (!ownKeys(score, ['size', 'gzip', 'ready', 'blocked', 'completed', 'axe'])
        || !integer(score.size, 1, 50 * 1024 * 1024) || !integer(score.gzip, 1, 50 * 1024 * 1024)
        || !integer(score.completed, 0, runs) || !ownKeys(score.axe, views)) {
        throw new Error('Invalid score data.');
    }
    const { size, gzip, completed, ready, blocked, axe: { overview, mission } } = score;
    if (!(completed === runs && duration(ready) && duration(blocked) && blocked <= ready
        || completed !== runs && ready === null && blocked === null)) {
        throw new Error('Invalid readiness measurement.');
    }
    if (!validRules(overview) || !validRules(mission)) throw new Error('Invalid axe results.');
    return { size, gzip, completed, ready, blocked, axe: { overview, mission } };
}

const kib: Format = bytes => `${(bytes / 1024).toFixed(1)} KiB`;
const bytes: Format = value => `${value} B`;
const ms: Format = value => `${Math.round(value)} ms`;
const display = (value: Reading, format: Format) => value == null ? 'n/a' : format(value);
const change = (base: Reading, head: Reading, format: Format) => {
    if (base == null || head == null) return '';
    const delta = head - base;
    if (Math.abs(delta) < 0.5) return '±0';
    return `${delta > 0 ? '+' : '−'}${format(Math.abs(delta))}`;
};
const count = (axe?: Violations) => axe && Object.values(axe).reduce((sum, nodes) => sum + nodes, 0);

/** Render the same comparison for the job summary and the bot comment. */
export function report(previous: Score | Unavailable, head: Score) {
    const base: Partial<Score> = 'status' in previous ? {} : previous;
    const comparison = (name: string, before: Reading, after: Reading, format: Format, delta = format) =>
        [name, display(before, format), display(after, format), change(before, after, delta)];
    const completed: Format = value => `${value}/${runs}`;
    const rows = [
        comparison('Script size', base.size, head.size, kib, bytes),
        comparison('Script size, gzip', base.gzip, head.gzip, kib, bytes),
        comparison(`SimModus list ready, ${denseMissions} missions (median)`, base.ready, head.ready, ms),
        comparison('Main thread blocked until readiness (median)', base.blocked, head.blocked, ms),
        ['Readiness runs completed', display(base.completed, completed), display(head.completed, completed), ''],
        ...views.map(view => comparison(`axe violations, ${view} (affected nodes)`, count(base.axe?.[view]), count(head.axe?.[view]), String)),
    ];
    const lines = [marker, '### PR score', '',
        'Non-blocking (#163). Measured on synthetic fixtures in Chromium on a shared runner, so times can vary.', '',
        '| | Base | This PR | Change |', '|---|---:|---:|---:|', ...rows.map(row => `| ${row.join(' | ')} |`)];
    const changed = [];
    if (base.axe && head.axe) {
        for (const view of views) {
            const rules = new Set([...Object.keys(base.axe[view]), ...Object.keys(head.axe[view])]);
            for (const rule of [...rules].sort()) {
                const before = Object.hasOwn(base.axe[view], rule) ? base.axe[view][rule] : 0;
                const after = Object.hasOwn(head.axe[view], rule) ? head.axe[view][rule] : 0;
                if (before !== after) changed.push(`- \`${rule}\` on ${view}: ${before} → ${after}`);
            }
        }
    }
    if (changed.length) lines.push('', '<details><summary>axe rules that changed</summary>', '', ...changed, '', '</details>');
    if ('status' in previous) lines.push('', 'The base commit has no v2 build or dependency lockfile.');
    lines.push('', 'Screenshots of the measured builds are in the workflow run\'s `pr-score-*` artifact.');
    return lines.join('\n');
}

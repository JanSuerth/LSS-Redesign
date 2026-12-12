// Data validation and Markdown rendering shared by the read-only and publishing workflows.
export const denseMissions = 300;
export const runs = 5;
export const readinessLimit = 4000;
export const views = ['overview', 'mission'];
export const marker = '<!-- lssr-score -->';
export const maxScoreBytes = 16 * 1024;

const ownKeys = (value, keys) => value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const integer = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
const duration = value => Number.isFinite(value) && value >= 0 && value <= readinessLimit;

/** Validate the entire artifact record before any of its data reaches the bot comment. */
export function parseScore(json, { allowUnavailable = false } = {}) {
    if (Buffer.byteLength(json) > maxScoreBytes) throw new Error('Score data exceeds the size limit.');
    let score;
    try {
        score = JSON.parse(json);
    } catch {
        throw new Error('Invalid score JSON.');
    }
    if (allowUnavailable && ownKeys(score, ['status']) && score.status === 'unavailable') return score;
    if (!ownKeys(score, ['size', 'gzip', 'ready', 'blocked', 'completed', 'axe'])
        || !integer(score.size, 1, 50 * 1024 * 1024) || !integer(score.gzip, 1, 50 * 1024 * 1024)
        || !integer(score.completed, 0, runs) || !ownKeys(score.axe, views)) {
        throw new Error('Invalid score data.');
    }
    const validTiming = score.completed === runs
        ? duration(score.ready) && duration(score.blocked) && score.blocked <= score.ready
        : score.ready === null && score.blocked === null;
    if (!validTiming) throw new Error('Invalid readiness measurement.');
    for (const violations of Object.values(score.axe)) {
        if (violations === null || typeof violations !== 'object' || Array.isArray(violations)
            || Object.keys(violations).length > 100
            || Object.entries(violations).some(([rule, count]) => !/^[a-z][a-z0-9-]{0,63}$/u.test(rule) || !integer(count, 1, 100000))) {
            throw new Error('Invalid axe results.');
        }
    }
    return score;
}

const kib = bytes => `${(bytes / 1024).toFixed(1)} KiB`;
const bytes = value => `${value} B`;
const ms = value => `${Math.round(value)} ms`;
const display = (value, format) => value == null ? 'n/a' : format(value);
const change = (base, head, format) => {
    if (base == null || head == null) return '';
    const delta = head - base;
    if (Math.abs(delta) < 0.5) return '±0';
    return `${delta > 0 ? '+' : '−'}${format(Math.abs(delta))}`;
};
const count = axe => axe && Object.values(axe).reduce((sum, nodes) => sum + nodes, 0);

/** Render the same comparison for the job summary and the bot comment. */
export function report(base, head) {
    const comparison = (name, before, after, format, delta = format) =>
        [name, display(before, format), display(after, format), change(before, after, delta)];
    const completed = value => `${value}/${runs}`;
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
    if (base.status === 'unavailable') lines.push('', 'The base commit has no v2 build or dependency lockfile.');
    lines.push('', 'Screenshots of the measured builds are in the workflow run\'s `pr-score-*` artifact.');
    return lines.join('\n');
}

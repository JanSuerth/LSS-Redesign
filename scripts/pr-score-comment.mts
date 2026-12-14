// Run only from the trusted default-branch workflow. The upstream artifact supplies measurements only.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { marker, maxScoreBytes, parseScore, report } from './pr-score-report.mts';

interface Repository { id: number }
interface PullRequest {
    id: number;
    head: { repo: Repository; sha: string };
    base: { repo: Repository; ref: string };
}
interface WorkflowEvent {
    repository: Repository & { full_name: string };
    workflow_run: {
        id: number;
        run_attempt: number;
        event: string;
        conclusion: string;
        path: string;
        repository: Repository;
        head_repository: Repository | null;
        head_sha: string;
        pull_requests: (PullRequest & { number: number })[];
    };
}
interface ApiItem {
    id: number;
    name?: string;
    expired?: boolean;
    size_in_bytes?: number;
    user?: { login: string } | null;
    body?: string;
}
export interface ScoreApi {
    get(endpoint: string): PullRequest & { state: string };
    pages(endpoint: string, field?: 'artifacts'): ApiItem[];
    readArtifact(root: string, artifactId: number): Record<'base.json' | 'head.json', string>;
    write(method: 'PATCH' | 'POST', endpoint: string, body: string): void;
}

const positiveId = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
const maxArchiveBytes = 20 * 1024 * 1024;

function gh(args: string[], options?: { input: string }) {
    return execFileSync('gh', ['api', ...args], { maxBuffer: maxArchiveBytes, ...options });
}

const get = (endpoint: string, ...args: string[]) => JSON.parse(gh([endpoint, ...args]).toString());
function pages(endpoint: string, field?: 'artifacts'): ApiItem[] {
    const response = get(endpoint, '--paginate', '--slurp');
    const lists = Array.isArray(response) && response.map(page => field ? page[field] : page);
    if (!lists || !lists.length || !lists.every(Array.isArray)) throw new Error('Invalid paginated GitHub API response.');
    return lists.flat();
}

function readArtifact(root: string, artifactId: number): ReturnType<ScoreApi['readArtifact']> {
    const archive = gh([`${root}/actions/artifacts/${artifactId}/zip`]);
    // Read only the two expected entries, without extracting anything into the runner filesystem.
    return JSON.parse(execFileSync('python3', ['-c', `
import io
import json
import sys
import zipfile

limit = int(sys.argv[1])
with zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())) as archive:
    scores = {}
    for name in ('base.json', 'head.json'):
        matches = [entry for entry in archive.infolist() if entry.filename == name]
        if len(matches) != 1 or matches[0].file_size > limit:
            raise ValueError(f'Expected one bounded {name} entry')
        with archive.open(matches[0]) as score:
            data = score.read(limit + 1)
            if len(data) > limit:
                raise ValueError(f'Oversized {name} entry')
            scores[name] = data.decode('utf-8')
    print(json.dumps(scores))
`, String(maxScoreBytes)], { encoding: 'utf8', input: archive, maxBuffer: 8 * maxScoreBytes }));
}

/** Resolve the PR from GitHub metadata and update its existing bot comment if present. */
export function publishScore({ repository, workflow_run: run }: WorkflowEvent, api: ScoreApi) {
    if (run.event !== 'pull_request' || run.conclusion !== 'success' || run.path !== '.github/workflows/score.yml'
        || run.repository.id !== repository.id || run.head_repository?.id !== repository.id
        || run.pull_requests.length !== 1) return;
    const [target] = run.pull_requests;
    if (!positiveId(run.id) || !positiveId(run.run_attempt) || !positiveId(target.number)
        || target.base.repo.id !== repository.id || target.head.repo.id !== repository.id
        || target.head.sha !== run.head_sha) return;

    const root = `repos/${repository.full_name}`;
    const artifacts = api.pages(`${root}/actions/runs/${run.id}/artifacts?name=pr-score-${run.run_attempt}&per_page=100`, 'artifacts');
    if (!artifacts.length) return;
    const [artifact] = artifacts;
    if (artifacts.length !== 1 || artifact.expired || artifact.name !== `pr-score-${run.run_attempt}`
        || !positiveId(artifact.id) || !positiveId(artifact.size_in_bytes) || artifact.size_in_bytes > maxArchiveBytes) {
        throw new Error('Invalid PR score artifact metadata.');
    }
    const scores = api.readArtifact(root, artifact.id);
    const base = parseScore(scores['base.json'], { allowUnavailable: true });
    const head = parseScore(scores['head.json']);
    const body = report(base, head);
    const comments = `${root}/issues/${target.number}/comments`;
    // Fetch all pages successfully before choosing POST. Pagination and the workflow's per-PR concurrency
    // prevent duplicate comments. A failed PATCH is left for the next run to retry.
    const existing = api.pages(`${comments}?per_page=100`).find(comment =>
        comment.user?.login === 'github-actions[bot]' && comment.body?.startsWith(marker));
    const current = api.get(`${root}/pulls/${target.number}`);
    if (current.state !== 'open' || current.id !== target.id || current.head.sha !== run.head_sha
        || current.head.repo?.id !== repository.id || current.base.repo.id !== repository.id
        || current.base.ref !== target.base.ref) return;

    if (existing) {
        if (!positiveId(existing.id)) throw new Error('Invalid score comment ID.');
        api.write('PATCH', `${root}/issues/comments/${existing.id}`, body);
    } else {
        api.write('POST', comments, body);
    }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const path = process.env.GITHUB_EVENT_PATH;
    if (!path) throw new Error('Missing GITHUB_EVENT_PATH.');
    const event: WorkflowEvent = JSON.parse(readFileSync(path, 'utf8'));
    publishScore(event, {
        get,
        pages,
        readArtifact,
        write: (method, endpoint, body) => gh([endpoint, '--method', method, '--input', '-'], {
            input: JSON.stringify({ body }),
        }),
    });
}

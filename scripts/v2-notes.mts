import { execFileSync } from 'node:child_process';
import { readNotes } from './release.mts';

// Include player-facing changes since the last Stable tag, including earlier Nightlies.
export function releaseNotes(previous?: string) {
    const paths = previous ? new Set(execFileSync('git', ['diff', '--name-only', previous, 'HEAD', '--', 'changes/'],
        { encoding: 'utf8' }).split('\n')) : undefined;
    return readNotes()
        .filter(note => !paths || paths.has('changes/' + note.file))
        .flatMap(note => note.changelog);
}

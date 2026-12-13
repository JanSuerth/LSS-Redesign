import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { readNotes } from './release.mjs';

// Include player-facing changes since the last Stable tag, including earlier Nightlies.
const previous = process.argv[2];
const paths = previous ? new Set(execFileSync('git', ['diff', '--name-only', previous, 'HEAD', '--', 'changes/'],
    { encoding: 'utf8' }).split('\n')) : undefined;
const lines = readNotes()
    .filter(note => !paths || paths.has('changes/' + note.file))
    .flatMap(note => note.changelog.map(line => '- ' + line));
writeFileSync('.local/v2-release/changes.md', (lines.join('\n') || 'No new player-facing changes.') + '\n');

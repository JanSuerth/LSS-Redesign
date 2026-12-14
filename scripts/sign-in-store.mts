// Shared sign-in for real game test browsers (macOS only).
//
// The game's cookies of one host are kept in an AES-256-GCM encrypted file in the session registry. Its key lives in a
// separate keychain file made only for the test browsers, never in the player's login keychain. That keychain has its
// own password, does not lock itself on a timer or on sleep, and is locked again by a restart or a logout. The launcher
// unlocks it with a password file (`--sign-in-unlock <file>`), which an agent obtains through a private input field and
// never reads itself. Passwords and keys reach `security` through stdin, never through the command line.
//
// A locked keychain makes `security` open a password dialog that nobody can answer remotely. So the store only asks
// the keychain while a marker says it was unlocked in this boot and login session, and stops waiting after 5 seconds.
//
// Known limit: while the keychain is unlocked, any process of the same macOS user can read the key with `security`,
// as with any unlocked keychain. Agents must never do that (see the extension skill).
import type { BrowserContext } from '@playwright/test';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';

type SignInPaths = ReturnType<typeof signInPaths>;
type Cookies = Awaited<ReturnType<BrowserContext['cookies']>>;

const service = 'lss-redesign-test-browser';
const keyAccount = 'cookie-key';
const security = '/usr/bin/security';

/** @param registry The session registry directory, ending with a slash. */
export function signInPaths(registry: string) {
    const dir = `${registry}sign-in/`;
    return { dir, keychain: `${dir}sign-in.keychain-db`, marker: `${dir}unlocked.json` };
}

// `security` asks for a password through getpass(), which reads the controlling terminal when there is one and
// ignores stdin. Starting it in a new session without a terminal makes it read stdin also when the launcher runs in
// a terminal.
const detached = ['-e', 'use POSIX qw(setsid); setsid(); exec @ARGV or die', security];
const run = (args: string[], input?: string) => spawnSync('/usr/bin/perl', [...detached, ...args], { input, encoding: 'utf8', timeout: 5000 });

// Changes with every restart and every login, so a marker from before means the keychain is locked again.
function loginSession() {
    const boot = /sec = (\d+)/u.exec(spawnSync('/usr/sbin/sysctl', ['-n', 'kern.boottime'], { encoding: 'utf8' }).stdout)?.[1];
    return { boot: boot ?? '', login: String(Math.round(statSync('/dev/console').ctimeMs)) };
}

export function signInState(paths: SignInPaths) {
    if (process.platform !== 'darwin') return 'unsupported';
    if (!existsSync(paths.keychain)) return 'missing';
    try {
        const marker = JSON.parse(readFileSync(paths.marker, 'utf8'));
        const now = loginSession();
        return marker.boot === now.boot && marker.login === now.login ? 'unlocked' : 'locked';
    } catch {
        return 'locked';
    }
}

/**
 * Creates the keychain on first use, then unlocks it. The password file is read here, passed on stdin only, and
 * deleted afterwards, also when unlocking fails.
 */
export function unlockSignIn(paths: SignInPaths, passwordFile: string) {
    if (process.platform !== 'darwin') throw new Error('The stored sign-in needs macOS.');
    let password;
    try {
        password = readFileSync(passwordFile, 'utf8').replace(/\r?\n$/u, '');
    } finally {
        rmSync(passwordFile, { force: true });
    }
    if (!password) throw new Error('The password file is empty.');
    // The keychain path is quoted in a `security -i` command below.
    if (/["\\\n]/u.test(paths.keychain)) throw new Error('The registry path must not contain quotes, backslashes or line breaks.');
    mkdirSync(paths.dir, { recursive: true, mode: 0o700 });
    chmodSync(paths.dir, 0o700);
    const created = !existsSync(paths.keychain);
    if (created) {
        const made = run(['create-keychain', paths.keychain], `${password}\n${password}\n`);
        // No lock timer and no lock on sleep: only a restart or a logout locks it.
        const settled = made.status === 0 && run(['set-keychain-settings', paths.keychain]).status === 0;
        if (!settled) {
            rmSync(paths.keychain, { force: true });
            throw new Error(made.status === null ? 'Creating the test browser keychain timed out.' : 'Could not create the test browser keychain.');
        }
        chmodSync(paths.keychain, 0o600);
    }
    const unlocked = run(['unlock-keychain', paths.keychain], `${password}\n`);
    if (unlocked.status === null) throw new Error('Unlocking the test browser keychain timed out.');
    if (unlocked.status !== 0) throw new Error('Wrong password for the test browser keychain.');
    if (run(['find-generic-password', '-s', service, '-a', keyAccount, paths.keychain]).status !== 0) {
        // `security -i` reads the command from stdin, so the new key never appears in a process list.
        const key = randomBytes(32).toString('hex');
        run(['-i'], `add-generic-password -s ${service} -a ${keyAccount} -T ${security} -w ${key} "${paths.keychain}"\n`);
        // `security -i` may exit with 0 after a failed command, so read the key back.
        const stored = run(['find-generic-password', '-s', service, '-a', keyAccount, '-w', paths.keychain]);
        if (stored.stdout?.trim() !== key) throw new Error('Could not store the key in the test browser keychain.');
    }
    writeFileSync(paths.marker, JSON.stringify(loginSession()), { mode: 0o600 });
    return created ? 'Created and unlocked the test browser keychain.' : 'Unlocked the test browser keychain.';
}

function readKey(paths: SignInPaths) {
    if (signInState(paths) !== 'unlocked') return null;
    const result = run(['find-generic-password', '-s', service, '-a', keyAccount, '-w', paths.keychain]);
    const key = result.status === 0 ? result.stdout.trim() : '';
    if (!/^[0-9a-f]{64}$/u.test(key)) {
        // Locked after all, for example by hand: forget the marker so the next run does not ask again.
        rmSync(paths.marker, { force: true });
        return null;
    }
    return Buffer.from(key, 'hex');
}

const cookieFile = (paths: SignInPaths, host: string) => `${paths.dir}${host.replace(/[^a-z0-9.-]/giu, '_')}.bin`;

/** The stored cookies of a host, or null when there are none or the keychain is locked. */
export function loadSignIn(paths: SignInPaths, host: string): Cookies | null {
    // Only an array of cookies counts; anything else falls back to signing in by hand.
    const file = cookieFile(paths, host);
    if (!existsSync(file)) return null;
    const key = readKey(paths);
    if (!key) return null;
    try {
        const data = readFileSync(file);
        const decipher = createDecipheriv('aes-256-gcm', key, data.subarray(0, 12));
        decipher.setAAD(Buffer.from(host));
        decipher.setAuthTag(data.subarray(12, 28));
        const cookies = JSON.parse(Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString('utf8'));
        return Array.isArray(cookies) ? cookies : null;
    } catch {
        return null;
    }
}

/** Stores the cookies of a host. Returns false when the keychain is locked. */
export function saveSignIn(paths: SignInPaths, host: string, cookies: Cookies) {
    const key = readKey(paths);
    if (!key) return false;
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    cipher.setAAD(Buffer.from(host));
    const body = Buffer.concat([cipher.update(JSON.stringify(cookies), 'utf8'), cipher.final()]);
    // Parallel sessions may save at once: write a temporary file and rename it, so a reader never sees half a file.
    const file = cookieFile(paths, host);
    const temporary = `${file}.${process.pid}.tmp`;
    writeFileSync(temporary, Buffer.concat([iv, cipher.getAuthTag(), body]), { mode: 0o600 });
    renameSync(temporary, file);
    return true;
}

/** Deletes the stored sign-in of every host. The keychain and its key stay. */
export function forgetSignIn(paths: SignInPaths) {
    if (!existsSync(paths.dir)) return 0;
    const files = readdirSync(paths.dir).filter(name => name.endsWith('.bin'));
    for (const name of files) rmSync(`${paths.dir}${name}`, { force: true });
    return files.length;
}

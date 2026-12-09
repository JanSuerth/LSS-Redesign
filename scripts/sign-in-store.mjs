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
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync, readdirSync } from 'node:fs';

const service = 'lss-redesign-test-browser';
const keyAccount = 'cookie-key';
const security = '/usr/bin/security';

/** @param {string} registry The session registry directory, ending with a slash. */
export function signInPaths(registry) {
    const dir = `${registry}sign-in/`;
    return { dir, keychain: `${dir}sign-in.keychain-db`, marker: `${dir}unlocked.json` };
}

const run = (args, input) => spawnSync(security, args, { input, encoding: 'utf8', timeout: 5000 });

// Changes with every restart and every login, so a marker from before means the keychain is locked again.
function loginSession() {
    const boot = /sec = (\d+)/u.exec(spawnSync('/usr/sbin/sysctl', ['-n', 'kern.boottime'], { encoding: 'utf8' }).stdout)?.[1];
    return { boot: boot ?? '', login: String(Math.round(statSync('/dev/console').ctimeMs)) };
}

/** @returns {'unsupported' | 'missing' | 'locked' | 'unlocked'} */
export function signInState(paths) {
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
 * Creates the keychain on first use, then unlocks it. The password file is read here and passed on stdin only.
 * @returns {string} What happened, for the launcher's output.
 */
export function unlockSignIn(paths, passwordFile) {
    if (process.platform !== 'darwin') throw new Error('The stored sign-in needs macOS.');
    const password = readFileSync(passwordFile, 'utf8').replace(/\r?\n$/u, '');
    if (!password) throw new Error('The password file is empty.');
    mkdirSync(paths.dir, { recursive: true, mode: 0o700 });
    chmodSync(paths.dir, 0o700);
    const created = !existsSync(paths.keychain);
    if (created) {
        const made = run(['create-keychain', paths.keychain], `${password}\n${password}\n`);
        if (made.status !== 0) throw new Error('Could not create the test browser keychain.');
        // No lock timer and no lock on sleep: only a restart or a logout locks it.
        run(['set-keychain-settings', paths.keychain]);
        chmodSync(paths.keychain, 0o600);
    }
    const unlocked = run(['unlock-keychain', paths.keychain], `${password}\n`);
    if (unlocked.status !== 0) throw new Error('Wrong password for the test browser keychain.');
    if (run(['find-generic-password', '-s', service, '-a', keyAccount, paths.keychain]).status !== 0) {
        // `security -i` reads the command from stdin, so the new key never appears in a process list.
        const key = randomBytes(32).toString('hex');
        const added = run(['-i'], `add-generic-password -s ${service} -a ${keyAccount} -T ${security} -w ${key} "${paths.keychain}"\n`);
        if (added.status !== 0) throw new Error('Could not store the key in the test browser keychain.');
    }
    writeFileSync(paths.marker, JSON.stringify(loginSession()), { mode: 0o600 });
    return created ? 'Created and unlocked the test browser keychain.' : 'Unlocked the test browser keychain.';
}

function readKey(paths) {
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

const cookieFile = (paths, host) => `${paths.dir}${host.replace(/[^a-z0-9.-]/giu, '_')}.bin`;

/** The stored cookies of a host, or null when there are none or the keychain is locked. */
export function loadSignIn(paths, host) {
    const file = cookieFile(paths, host);
    if (!existsSync(file)) return null;
    const key = readKey(paths);
    if (!key) return null;
    try {
        const data = readFileSync(file);
        const decipher = createDecipheriv('aes-256-gcm', key, data.subarray(0, 12));
        decipher.setAAD(Buffer.from(host));
        decipher.setAuthTag(data.subarray(12, 28));
        return JSON.parse(Buffer.concat([decipher.update(data.subarray(28)), decipher.final()]).toString('utf8'));
    } catch {
        return null;
    }
}

/** Stores the cookies of a host. Returns false when the keychain is locked. */
export function saveSignIn(paths, host, cookies) {
    const key = readKey(paths);
    if (!key) return false;
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);
    cipher.setAAD(Buffer.from(host));
    const body = Buffer.concat([cipher.update(JSON.stringify(cookies), 'utf8'), cipher.final()]);
    writeFileSync(cookieFile(paths, host), Buffer.concat([iv, cipher.getAuthTag(), body]), { mode: 0o600 });
    return true;
}

/** Deletes the stored sign-in of every host. The keychain and its key stay. */
export function forgetSignIn(paths) {
    if (!existsSync(paths.dir)) return 0;
    const files = readdirSync(paths.dir).filter(name => name.endsWith('.bin'));
    for (const name of files) rmSync(`${paths.dir}${name}`, { force: true });
    return files.length;
}

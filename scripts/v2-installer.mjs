// Stable takes over the original v1 update URL only when the first stable v2 is published.
export function installerFile(channel) {
    if (channel === 'stable') return 'leitstellenspiel-kartenlayout.user.js';
    if (channel === 'beta') return 'lss-redesign-beta.user.js';
    throw new Error('Unknown installer channel.');
}

export function installerURL(channel) {
    return 'https://raw.githubusercontent.com/JanSuerth/LSS-Redesign/main/' + installerFile(channel);
}

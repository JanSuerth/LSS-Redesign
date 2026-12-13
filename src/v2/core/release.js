// The running bundle identifies itself. A background download can only change the next page's release.
export const release = Object.freeze({ channel: typeof LSSR_CHANNEL === 'undefined' ? 'nightly' : LSSR_CHANNEL, version: LSSR_VERSION });

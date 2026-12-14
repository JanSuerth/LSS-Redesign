// The locale files (locales/*.yml), parsed at build time by scripts/build-v2.mts: language code → nested texts.
declare module 'lssr:locales' {
    const locales: Record<string, Record<string, unknown>>;
    export default locales;
}

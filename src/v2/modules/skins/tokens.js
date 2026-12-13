// The skin contract (#157). A skin is a set of colour and font tokens, one for the game's light theme and one for its
// dark theme. Every v2 component takes its look only from these tokens, so one component set wears every skin.
//
// To add a skin: add an entry to `skins` with a value for every token in `skinTokens`, in `light` and in `dark`, and
// its name in locales/*.yml under `lssr.skin_<id>`. The tests check that no token is missing.

/** The tokens every skin supplies, as CSS custom properties `--lssr-<token>`. */
export const skinTokens = /** @type {const} */ ([
    'page', // behind the panels
    'surface', // panels, windows, menus
    'surface-2', // headings and secondary areas
    'surface-3', // raised areas, tracks
    'text',
    'muted', // supporting text
    'line', // separators
    'field', // control borders
    'link',
    'primary', 'on-primary', // accent and the text on it; also the focus ring
    'success', 'on-success',
    'error', 'on-error',
    'warning', 'on-warning', 'warning-text', // warning-text: the accent as text on a surface
    'info', 'on-info', 'info-text',
    'font',
    'radius', // corners of controls and boxes
]);

/** @typedef {typeof skinTokens[number]} SkinToken */
/** @typedef {Record<SkinToken, string>} TokenSet */
/**
 * @typedef {object} Skin
 * @property {string} id
 * @property {boolean} restyle Whether it gives the game's overview its own look (and colour scheme), or keeps the game's.
 * @property {TokenSet} light
 * @property {TokenSet} dark
 */

/** The game's own font, from its application stylesheet. */
const gameFont = '"Helvetica Neue", Helvetica, Arial, sans-serif';

/** @type {ReadonlyArray<Skin>} */
export const skins = [
    {
        // The game's own colours (its Bootstrap 3 palette and its dark theme) and font. Nothing of the game changes.
        id: 'game',
        restyle: false,
        light: {
            page: '#fafafa', surface: '#fff', 'surface-2': '#f5f5f5', 'surface-3': '#e8e8e8',
            text: '#333', muted: '#777', line: '#ddd', field: '#ccc', link: '#337ab7',
            primary: '#337ab7', 'on-primary': '#fff',
            success: '#5cb85c', 'on-success': '#fff',
            error: '#d9534f', 'on-error': '#fff',
            warning: '#f0ad4e', 'on-warning': '#fff', 'warning-text': '#8a6d3b',
            info: '#5bc0de', 'on-info': '#fff', 'info-text': '#31708f',
            font: gameFont, radius: '4px',
        },
        dark: {
            page: '#2b2b2b', surface: '#505050', 'surface-2': '#404040', 'surface-3': '#2b2b2b',
            text: '#fff', muted: '#ddd', line: '#3a3a3a', field: '#252525', link: '#5bc0de',
            primary: '#337ab7', 'on-primary': '#fff',
            success: '#5cb85c', 'on-success': '#fff',
            error: '#e74c3c', 'on-error': '#fff',
            warning: '#f0ad4e', 'on-warning': '#fff', 'warning-text': '#f0ad4e',
            info: '#3498db', 'on-info': '#fff', 'info-text': '#5bc0de',
            font: gameFont, radius: '4px',
        },
    },
    {
        // The SimDispatcher palette and font of the approved SimModus mockup (#131), its oklch values as sRGB hex.
        id: 'sim',
        restyle: true,
        light: {
            page: '#e3e8f1', surface: '#f2f5fb', 'surface-2': '#e3e8f1', 'surface-3': '#d1d8e4',
            text: '#172234', muted: 'color-mix(in oklab, #172234 76%, transparent)',
            line: '#0000001a', field: '#00000030', link: '#1c5dc5',
            primary: '#1c5dc5', 'on-primary': '#f3f5f9',
            success: '#107823', 'on-success': '#f3f6f3',
            error: '#bc001c', 'on-error': '#f9f4f3',
            warning: '#c87c00', 'on-warning': '#1e0d00', 'warning-text': '#824800',
            info: '#007aa6', 'on-info': '#f1f6f8', 'info-text': '#005680',
            font: '"Noto Sans", system-ui, sans-serif', radius: '2px',
        },
        dark: {
            page: '#15191e', surface: '#1d232a', 'surface-2': '#191e24',
            'surface-3': '#15191e',
            text: '#ecf9ff', muted: 'color-mix(in oklab, #ecf9ff 64%, transparent)',
            line: '#ffffff12', field: '#ffffff33', link: '#00bafe',
            primary: '#2f73a7', 'on-primary': '#f6f9fd',
            success: '#00d390', 'on-success': '#030903',
            error: '#ff6266', 'on-error': '#000000',
            warning: '#fcb700', 'on-warning': '#0c0601', 'warning-text': '#fcb700',
            info: '#00bafe', 'on-info': '#01090e', 'info-text': '#00bafe',
            font: '"Noto Sans", system-ui, sans-serif', radius: '2px',
        },
    },
];

/** The skin a player has before choosing one (#157: SimModus is the default). */
export const defaultSkin = 'sim';

/**
 * The stored skin id, or the default when it is unknown.
 * @param {unknown} value
 */
export function skinOf(value) {
    return skins.some(skin => skin.id === value) ? /** @type {string} */ (value) : defaultSkin;
}

/** The game's dark theme. The game evaluates its "Automatic" setting itself and marks the body. */
export const darkBody = '.dark:not(.bright)';

/**
 * The shared sizes (#182): the same in every skin, so a head, a button or a field has one height everywhere.
 * `--lssr-size-<name>`.
 */
export const sizes = /** @type {const} */ ({ head: '39px', control: '30px', 'control-sm': '24px', field: '30px' });

/** Every skin's tokens, on the body that names it, with the dark set under the game's dark theme. */
export function tokenCss() {
    const block = (/** @type {TokenSet} */ set) => skinTokens.map(token => `--lssr-${token}: ${set[token]};`).join(' ');
    // A skin that keeps the game's look also keeps the game's colour scheme for its controls and scroll bars.
    const scheme = (/** @type {Skin} */ skin, /** @type {string} */ value) => (skin.restyle ? ` color-scheme: ${value};` : '');
    const shared = `body[data-lssr-skin] { ${Object.entries(sizes).map(([name, value]) => `--lssr-size-${name}: ${value};`).join(' ')} }\n`;
    return shared + skins.map(skin => `body[data-lssr-skin="${skin.id}"] { ${block(skin.light)}${scheme(skin, 'light')} }
body[data-lssr-skin="${skin.id}"]${darkBody} { ${block(skin.dark)}${scheme(skin, 'dark')} }`).join('\n');
}

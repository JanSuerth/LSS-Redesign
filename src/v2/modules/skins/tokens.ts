// The skin contract (#157). A skin is a set of colour and font tokens, one for the game's light theme and one for its
// dark theme. Every v2 component takes its look only from these tokens, so one component set wears every skin.
//
// To add a skin: add an entry to `skins` with a value for every token in `skinTokens`, in `light` and in `dark`, and
// its name in locales/*.yml under `lssr.skin_<id>`. The tests check that no token is missing.

/** The tokens every skin supplies, as CSS custom properties `--lssr-<token>`. */
export const skinTokens = [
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
    'success', 'on-success', 'success-text',
    'error', 'on-error', 'error-text',
    'warning', 'on-warning', 'warning-text', // warning-text: the accent as text on a surface
    'info', 'on-info', 'info-text',
    'responder', 'on-responder', // blue across skins, distinct from alliance sharing
    'font',
    'radius', // corners of controls and boxes
] as const;

type TokenSet = Record<typeof skinTokens[number], string>;

export interface Skin {
    id: string;
    /** Whether the skin gives the overview its own look and colour scheme. */
    restyle: boolean;
    /** Fixed brand colours shared by both game themes. */
    identity?: { band: string; accent: string };
    light: TokenSet;
    dark: TokenSet;
}

/** The game's own font, from its application stylesheet. */
const gameFont = '"Helvetica Neue", Helvetica, Arial, sans-serif';

// #243 — styleguide.drk.de/{deutsches-rotes-kreuz,wasserwacht}/digital/webseite
// and styleguide.drk.de/{bereitschaften,bergwacht}/farben. Use local fonts only.
// Dark surfaces and lighter accents are adaptations for the game's dark theme.
// Keep success, warning and error distinct from the main action in each palette.
const drkFont = '"Helvetica Neue", "Open Sans", Arial, Helvetica, sans-serif';
const drkLight: TokenSet = {
    page: '#efeeea', surface: '#ffffff', 'surface-2': '#ebf5ff', 'surface-3': '#dceafa',
    text: '#554f4a', muted: '#595959', line: '#d9d9d9', field: '#767676', link: '#002d55',
    primary: '#e60005', 'on-primary': '#ffffff',
    responder: '#165ca8', 'on-responder': '#ffffff',
    success: '#00784b', 'on-success': '#ffffff', 'success-text': '#006039',
    error: '#a51e0f', 'on-error': '#ffffff', 'error-text': '#a51e0f',
    warning: '#f59100', 'on-warning': '#000000', 'warning-text': '#804600',
    info: '#002d55', 'on-info': '#ffffff', 'info-text': '#002d55',
    font: drkFont, radius: '2px',
};
const drkDark: TokenSet = {
    page: '#091727', surface: '#102335', 'surface-2': '#002d55', 'surface-3': '#183c5b',
    text: '#ffffff', muted: '#c5d6e5', line: '#42607a', field: '#8faac2', link: '#92d5ff',
    primary: '#ff8177', 'on-primary': '#000000',
    responder: '#92d5ff', 'on-responder': '#000000',
    success: '#65dbab', 'on-success': '#000000', 'success-text': '#65dbab',
    error: '#ff9999', 'on-error': '#000000', 'error-text': '#ff9999',
    warning: '#f59100', 'on-warning': '#000000', 'warning-text': '#ffc266',
    info: '#92d5ff', 'on-info': '#002d55', 'info-text': '#92d5ff',
    font: drkFont, radius: '2px',
};

export const skins: readonly Skin[] = [
    {
        // The game's own colours (its Bootstrap 3 palette and its dark theme) and font. Use dark ink on the bright status fills.
        id: 'game',
        restyle: false,
        light: {
            page: '#fafafa', surface: '#fff', 'surface-2': '#f5f5f5', 'surface-3': '#e8e8e8',
            text: '#333', muted: '#606060', line: '#ddd', field: '#ccc', link: '#337ab7',
            primary: '#337ab7', 'on-primary': '#fff',
            responder: '#337ab7', 'on-responder': '#fff',
            success: '#5cb85c', 'on-success': '#111', 'success-text': '#25682a',
            error: '#d9534f', 'on-error': '#111', 'error-text': '#a52a26',
            warning: '#f0ad4e', 'on-warning': '#111', 'warning-text': '#7b6135',
            info: '#5bc0de', 'on-info': '#111', 'info-text': '#2f6c89',
            font: gameFont, radius: '4px',
        },
        dark: {
            page: '#2b2b2b', surface: '#505050', 'surface-2': '#404040', 'surface-3': '#2b2b2b',
            text: '#fff', muted: '#ddd', line: '#3a3a3a', field: '#252525', link: '#5bc0de',
            primary: '#337ab7', 'on-primary': '#fff',
            responder: '#337ab7', 'on-responder': '#fff',
            success: '#5cb85c', 'on-success': '#111', 'success-text': '#a7f1a7',
            error: '#e74c3c', 'on-error': '#111', 'error-text': '#ffc1b9',
            warning: '#f0ad4e', 'on-warning': '#111', 'warning-text': '#f3bd70',
            info: '#3498db', 'on-info': '#111', 'info-text': '#87d1e7',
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
            responder: '#1c5dc5', 'on-responder': '#f3f5f9',
            success: '#107823', 'on-success': '#f3f6f3', 'success-text': '#0c671f',
            error: '#bc001c', 'on-error': '#f9f4f3', 'error-text': '#bc001c',
            warning: '#c87c00', 'on-warning': '#1e0d00', 'warning-text': '#824800',
            info: '#007aa6', 'on-info': '#fff', 'info-text': '#005680',
            font: '"Noto Sans", system-ui, sans-serif', radius: '2px',
        },
        dark: {
            page: '#15191e', surface: '#1d232a', 'surface-2': '#191e24',
            'surface-3': '#15191e',
            text: '#ecf9ff', muted: 'color-mix(in oklab, #ecf9ff 64%, transparent)',
            line: '#ffffff12', field: '#ffffff33', link: '#00bafe',
            primary: '#2f73a7', 'on-primary': '#f6f9fd',
            responder: '#2f73a7', 'on-responder': '#f6f9fd',
            success: '#00d390', 'on-success': '#030903', 'success-text': '#00d390',
            error: '#ff6266', 'on-error': '#000000', 'error-text': '#ff6266',
            warning: '#fcb700', 'on-warning': '#0c0601', 'warning-text': '#fcb700',
            info: '#00bafe', 'on-info': '#01090e', 'info-text': '#00bafe',
            font: '"Noto Sans", system-ui, sans-serif', radius: '2px',
        },
    },
    { id: 'drk', restyle: true, identity: { band: '#e60005', accent: '#e60005' }, light: drkLight, dark: drkDark },
    {
        id: 'bereitschaften', restyle: true, identity: { band: '#7c7c7c', accent: '#e60005' },
        light: {
            ...drkLight, page: '#f0f0f0', 'surface-2': '#f0f0f0', 'surface-3': '#e3e3e3',
            text: '#000000', field: '#7c7c7c', radius: '0px',
        },
        dark: {
            ...drkDark, page: '#121212', surface: '#202020', 'surface-2': '#303030', 'surface-3': '#393939',
            muted: '#d9d9d9', line: '#505050', field: '#999999', radius: '0px',
        },
    },
    {
        id: 'wasserwacht', restyle: true, identity: { band: '#002d55', accent: '#008ccd' },
        light: {
            ...drkLight, page: '#efeeea', 'surface-2': '#b4d7eb', 'surface-3': '#e0ddd6', text: '#554f4a',
            primary: '#008ccd', 'on-primary': '#000000', field: '#008ccd', error: '#e60005',
        },
        dark: {
            ...drkDark, page: '#001c35', surface: '#002d55', 'surface-2': '#003963', 'surface-3': '#06466f',
            primary: '#73afdc', field: '#73afdc', link: '#b4d7eb',
        },
    },
    {
        id: 'bergwacht', restyle: true, identity: { band: '#00784b', accent: '#f59100' },
        light: {
            ...drkLight, page: '#f0f0f0', 'surface-2': '#f0f0f0', 'surface-3': '#e5e5e5',
            text: '#000000', line: '#b2b2b2', link: '#005c39', primary: '#00784b',
            success: '#305f16', 'success-text': '#305f16', info: '#005c39', 'info-text': '#005c39',
        },
        dark: {
            ...drkDark, page: '#0d1914', surface: '#152720', 'surface-2': '#19382b', 'surface-3': '#244638',
            muted: '#c2d6ca', line: '#486457', field: '#96b5a6', link: '#91e6bf', primary: '#65dbab',
            success: '#b1e286', 'success-text': '#b1e286', info: '#91e6bf', 'on-info': '#000000', 'info-text': '#91e6bf',
        },
    },
];

/** Share the SimModus layout across restyled skins without remounting it on palette changes. */
export const restyledBody = 'body:is(' + skins.filter(skin => skin.restyle)
    .map(skin => `[data-lssr-skin="${skin.id}"]`).join(',') + ')';

/** The skin a player has before choosing one (#157: SimModus is the default). */
export const defaultSkin = 'sim';

/**
 * The stored skin id, or the default when it is unknown.
 */
export function skinOf(value: unknown): string {
    return skins.find(skin => skin.id === value)?.id ?? defaultSkin;
}

/** The game's dark theme. The game evaluates its "Automatic" setting itself and marks the body. */
export const darkBody = '.dark:not(.bright)';

/**
 * The shared sizes (#182): the same in every skin, so a head, a button or a field has one height everywhere.
 * `--lssr-size-<name>`.
 */
export const sizes = { head: '39px', control: '30px', 'control-sm': '24px', field: '30px' } as const;

/** Every skin's tokens, on the body that names it, with the dark set under the game's dark theme. */
export function tokenCss() {
    const block = (set: TokenSet) => skinTokens.map(token => `--lssr-${token}: ${set[token]};`).join(' ');
    // A skin that keeps the game's look also keeps the game's colour scheme for its controls and scroll bars.
    const scheme = (skin: Skin, value: 'light' | 'dark') => (skin.restyle ? ` color-scheme: ${value};` : '');
    const shared = `body[data-lssr-skin] { ${Object.entries(sizes).map(([name, value]) => `--lssr-size-${name}: ${value};`).join(' ')} }\n`;
    return shared + skins.map(skin => `body[data-lssr-skin="${skin.id}"] { ${block(skin.light)}${scheme(skin, 'light')} }
body[data-lssr-skin="${skin.id}"]${darkBody} { ${block(skin.dark)}${scheme(skin, 'dark')} }`).join('\n');
}

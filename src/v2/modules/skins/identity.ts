// #243 — original, local interpretations of the DRK design elements for panel and window headers.
// See styleguide.drk.de/{deutsches-rotes-kreuz,wasserwacht}/basiselemente/gestaltungssprache,
// bereitschaften/farben and bergwacht/basiselemente/gestaltungsprinzip.
import { pictograms } from './pictograms.ts';
import { darkBody, skins } from './tokens.ts';

// The paths meet the opposite edge at the same height so the pattern tiles across wide headers.
const contours = (stroke: string) => {
    const drawing = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="64" viewBox="0 0 420 64">
    <g fill="none" stroke="${stroke}" stroke-opacity="0.15" stroke-width="1.25">
        <path d="M0 9C33 9 23 43 57 42S84 6 120 -4 M0 16C30 16 22 51 59 48S90 12 129 -4
            M0 23C28 23 18 58 61 54S100 17 137 -4 M0 31C24 31 18 67 65 60S108 23 144 -4
            M0 39C20 39 15 69 60 68 M0 48C12 48 16 61 29 68 M0 56Q9 56 15 68
            M0 2C38 2 28 38 56 35S78 3 107 -4 M21 -4C36 3 40 33 56 28S69 7 92 -4
            M31 -4C44 5 44 26 56 20S65 4 78 -4 M41 -4Q53 24 68 -4"/>
        <path d="M75 68C137 48 128 -1 171 6S184 48 238 68 M91 68C139 47 139 8 170 13S193 50 224 68
            M105 68C148 43 145 14 169 20S191 49 213 68 M117 68C153 44 151 22 168 27S187 47 203 68
            M130 68C157 49 156 29 168 34S185 53 193 68 M144 68C160 55 161 39 169 42S179 56 184 68
            M155 68Q168 34 176 68 M179 -3C208 6 207 43 260 48S316 9 339 -4
            M190 -4C216 13 209 36 261 41S307 11 329 -4 M202 -4C224 11 219 30 259 35S299 8 318 -4
            M213 -4C231 8 226 29 262 29S292 6 307 -4 M226 -4C237 2 234 25 262 23S282 2 296 -4
            M244 4C240 10 251 19 263 17S281 7 275 3 265 6 256 4 247 0 244 4Z M253 10Q263 16 269 9Q261 11 253 10Z"/>
        <path d="M171 -1C204 4 194 51 258 55S322 9 351 -4 M209 41C247 79 302 64 325 31S375 2 420 2
            M234 68C288 72 310 65 335 30S386 9 420 9 M292 68C343 49 330 10 385 15Q403 16 420 16
            M310 68C346 50 337 17 385 22Q403 23 420 23 M322 68C356 47 342 27 385 29Q403 31 420 31
            M334 68C366 46 349 30 391 37Q406 39 420 39 M346 68C373 42 356 44 420 48
            M357 68C379 46 391 56 420 56 M372 68Q390 57 414 68"/>
    </g></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(drawing)}")`;
};

const bar = ':is(.lssr-frame-bar, .lssr-window-bar)';
const branded = `body:is(${skins.filter(skin => skin.identity).map(skin => `[data-lssr-skin="${skin.id}"]`).join(',')})`;

const panels = ':is(#building_panel_heading, #chat_panel_heading, #radio_panel_heading)';
const tabs = '#missions_outer #missions-panel-head > #missions-panel-main';
const colours = skins.map(({ id, identity }) => identity ? `body[data-lssr-skin="${id}"] {
    --lssr-band: ${identity.band}; --lssr-accent: ${identity.accent};
    --lssr-heading: var(--lssr-band); --lssr-heading-ink: white; --lssr-title-size: 16px; --lssr-edge: var(--lssr-accent);
}` : '').join('\n');

// Solid controls interrupt the maritime stripes. The other two patterns run
// underneath the entire navigation without changing the opacity of text or icons.
const overview = 'html[data-lssr-v2="overview"] body:is([data-lssr-skin="bereitschaften"], [data-lssr-skin="wasserwacht"], [data-lssr-skin="bergwacht"])';
const nav = `${overview} #col_navbar_holder`;
const gameHeader = `
${nav} {
    --lssr-nav-base: white; --lssr-nav-ink: var(--lssr-band);
    --lssr-nav-control: var(--lssr-nav-base);
    --lssr-nav-stripe: var(--lssr-accent); --lssr-nav-hint: #554f4a; --lssr-nav-hover: #b4d7eb;
    --lssr-nav-pattern: repeating-linear-gradient(var(--lssr-nav-stripe) 0 3px, transparent 3px 6px) center / 100% 27px no-repeat;
    background: var(--lssr-nav-base);
}
${overview}:where(${darkBody}) #col_navbar_holder {
    --lssr-nav-base: var(--lssr-band); --lssr-nav-ink: white;
    --lssr-nav-stripe: white; --lssr-nav-hint: #b4d7eb;
}
${overview}[data-lssr-skin="bereitschaften"] #col_navbar_holder {
    --lssr-nav-base: var(--lssr-surface-2); --lssr-nav-ink: var(--lssr-text);
    --lssr-nav-control: transparent;
    --lssr-nav-hint: var(--lssr-muted); --lssr-nav-hover: rgb(124 124 124 / 16%); --lssr-nav-hover-ink: var(--lssr-text);
    --lssr-pictograms: ${pictograms('#e60005')};
    --lssr-nav-pattern: var(--lssr-pictograms) left center / auto 100% repeat-x;
}
${overview}[data-lssr-skin="bereitschaften"] #main_navbar {
    box-shadow: 0 2px var(--lssr-accent);
}
${overview}[data-lssr-skin="bereitschaften"]${darkBody} #col_navbar_holder {
    --lssr-pictograms: ${pictograms('#ffffff')};
}
${overview}[data-lssr-skin="bergwacht"] #col_navbar_holder {
    --lssr-nav-control: transparent;
    --lssr-nav-hover: rgb(0 120 75 / 10%);
    --lssr-contours: ${contours('#00784b')};
    --lssr-nav-pattern: linear-gradient(var(--lssr-accent), var(--lssr-accent)) bottom / 100% 2px no-repeat,
        var(--lssr-contours) left center / auto 100% repeat-x;
}
${overview}[data-lssr-skin="bergwacht"]${darkBody} #col_navbar_holder {
    --lssr-contours: ${contours('#ffffff')};
    --lssr-nav-hover: rgb(0 0 0 / 16%); --lssr-nav-hint: white;
    --lssr-nav-hover-ink: white;
}
${overview} nav#col_navbar_holder:not(:has(.navbar-brand)) { color: var(--lssr-nav-ink); }
${nav} :is(#main_navbar, .navbar-fixed-top),
${overview} #col_navbar_holder:is(nav:has(.navbar-brand), .navbar-fixed-top):not(:has(#main_navbar)) {
    background: var(--lssr-nav-pattern) var(--lssr-nav-base);
    border-color: var(--lssr-accent);
}
${nav} .navbar-nav > li { background: var(--lssr-nav-control); }
${nav} .navbar-brand,
${nav} .navbar-form,
${nav} .navbar-nav > li > :is(a, button, .tasks_and_events_navbar),
${nav} #lssr-menu-item #lssr-menu-link {
    background: var(--lssr-nav-control); color: var(--lssr-nav-ink); text-shadow: none;
}
${nav} .navbar-nav > li > :is(a, button):is(:hover, :focus-visible, [aria-expanded="true"]),
${nav} #lssr-menu-item #lssr-menu-link:is(:hover, :focus-visible, [aria-expanded="true"]) {
    background: var(--lssr-nav-hover); color: var(--lssr-nav-hover-ink, var(--lssr-band));
}
${nav} .navbar-nav > li > :is(a, button):focus-visible {
    outline: 2px solid currentColor; outline-offset: -3px;
}
${nav} .navbar-form input { background: var(--lssr-nav-control); color: var(--lssr-nav-ink); border-color: var(--lssr-accent); }
${nav} .navbar-form input::placeholder { color: var(--lssr-nav-hint); opacity: 1; }
${nav} .navbar-brand img, ${nav} .navbar-nav > li > a > img { filter: drop-shadow(0 0 1px var(--lssr-band)); }
${nav} .navbar-toggle .icon-bar { background-color: var(--lssr-nav-ink); }
`;

// Paint the same background into the existing heads. No extra label or element takes space from controls.
export const identityCss = colours + gameHeader + `
body[data-lssr-skin="bereitschaften"] {
    --lssr-heading: var(--lssr-surface-2); --lssr-heading-ink: var(--lssr-text); --lssr-title-size: 19px; --lssr-edge: var(--lssr-band);
}
${branded} ${bar}.lssr-bar,
${branded} #lssr-desktop .lssr-bar,
${branded} #lssr-desktop ${panels},
${branded} ${panels}.panel-heading.big_map_window_head,
${branded} ${tabs} {
    background-color: var(--lssr-heading); color: var(--lssr-heading-ink);
    background-image: none;
    border-bottom: 1px solid var(--lssr-edge); box-shadow: inset 0 -2px var(--lssr-edge);
}
${branded} ${bar}.lssr-bar { font-size: var(--lssr-title-size); font-weight: 700; }
${branded} ${bar} .lssr-bar-close { opacity: 1; background: var(--lssr-heading); }
${branded} ${bar} .lssr-bar-close:hover { background: color-mix(in srgb, currentColor 15%, var(--lssr-heading)); }
${branded} ${bar} button:focus-visible { outline-color: currentColor; }
${branded} ${bar} .lssr-bar-grip::before { opacity: .9; }

/* The grip is outside the tab strip, in the first 34px of the mission header. */
${branded} #missions_outer #missions-panel-head.lssr-headed {
    background-image: linear-gradient(var(--lssr-heading) 36px, var(--lssr-edge) 36px);
    background-repeat: no-repeat; background-size: 100% var(--lssr-size-head);
}
/* Only Bootstrap panel bodies have the gutters that the lists extend into. */
${branded} #chat_panel_body:not(.panel-body) #mission_chat_messages,
${branded} #radio_panel_body:not(.panel-body) :is(#radio_messages, #radio_messages_important),
${branded} #building_panel_body:not(.panel-body) :is(#building_list, #btn-group-building-select) { margin-inline: 0; }

${branded} #lssr-desktop ${panels} {
    margin: 0; font: 700 var(--lssr-title-size)/1.2 var(--lssr-font); min-height: var(--lssr-size-head);
}
body[data-lssr-skin="bereitschaften"] #lssr-desktop ${panels},
body[data-lssr-skin="bereitschaften"] ${bar} .lssr-bar-title { color: var(--lssr-primary); }

${branded} #building_panel_heading:not(.big_map_window_head) {
    display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 4px 6px; box-sizing: border-box;
}
${branded} #building_panel_heading > h2 { margin: 0; flex: 1; font: inherit; color: inherit; }
${branded} #building_panel_body > * + #btn-group-building-select { margin-top: 0; }
${branded} #lssr-desktop ${panels} .btn-default:not([style*="background"]) {
    background: var(--lssr-surface); color: var(--lssr-text); border-color: var(--lssr-line);
}
${branded} #lssr-desktop ${panels} .btn-default:not([style*="background"]):hover { background: var(--lssr-surface-3); }
${branded} #lssr-desktop .lssr-stack:not([data-active="map"], [data-loose]) > .lssr-handle,
${branded} #lssr-desktop .lssr-bar .lssr-tab,
${branded} ${tabs} > .mission_selection.btn-danger:not(.btn-success) {
    color: var(--lssr-heading-ink); opacity: 1;
}
${branded} #lssr-desktop .lssr-bar .lssr-tab[aria-selected="true"] {
    background: var(--lssr-surface); color: var(--lssr-text); border-color: var(--lssr-accent);
}
${branded} #lssr-desktop .lssr-bar button:focus-visible,
${branded} #lssr-desktop ${panels} .btn:focus-visible { outline-color: var(--lssr-heading-ink); }
${branded} #lssr-menu-item #lssr-menu-link {
    background: var(--lssr-heading); color: var(--lssr-heading-ink); box-shadow: inset 0 -3px var(--lssr-accent);
}
${branded} #lssr-menu-item #lssr-menu-link:is(:hover, :focus-visible) { outline: 2px solid currentColor; outline-offset: -3px; }

${branded} #lssr-desktop .lssr-handle:hover::before,
${branded} #lssr-desktop .lssr-handle[aria-expanded="true"]::before { color: inherit; }
${branded} #lssr-desktop .lssr-stack:not([data-active="map"], [data-loose]) > .lssr-handle:focus-visible {
    outline-color: var(--lssr-heading-ink);
}

/* Keep the game's semantic colours and inline player choices. Only the surrounding surfaces carry the identity. */
html[data-lssr-frame] ${branded}.dark:not(.bright) { background-color: var(--lssr-surface); }
html[data-lssr-frame] ${branded} :is(#mission_vehicle_driving, #mission_vehicle_at_mission).table-striped > tbody > tr:nth-of-type(odd) {
    background-color: color-mix(in srgb, var(--lssr-surface-2) 60%, var(--lssr-surface));
}
html[data-lssr-frame] ${branded} :is(#mission_vehicle_driving, #mission_vehicle_at_mission).table-striped > tbody > tr:nth-of-type(even) {
    background-color: var(--lssr-surface);
}
html[data-lssr-frame] ${branded} :is(#col_left, #mw-area) h4:has(+ :is(#mission_vehicle_driving, #mission_vehicle_at_mission)) {
    color: var(--lssr-primary);
}
html[data-lssr-frame] body[data-lssr-skin="wasserwacht"].bright :is(#col_left, #mw-area) h4:has(+ :is(#mission_vehicle_driving, #mission_vehicle_at_mission)) { color: var(--lssr-band); }
/* The native black crew glyph needs a light backing even when primary buttons use black text. */
html[data-lssr-frame] ${branded} :is(#col_left, #mw-area) th .tablesorter-header-inner > img:only-child { background-color: white; }
html[data-lssr-frame] ${branded} #container_navbar_alarm {
    background-color: var(--lssr-surface-2); color: var(--lssr-text); box-shadow: inset 0 3px var(--lssr-accent);
}
html[data-lssr-frame] ${branded} :is(#mission_vehicle_driving, #mission_vehicle_at_mission, #vehicle_show_table_all) > thead > tr > th {
    background-color: var(--lssr-surface-2); color: var(--lssr-text); box-shadow: inset 0 -3px var(--lssr-accent);
}
html[data-lssr-frame] ${branded} #vehicle_show_table_all a:not(.btn) { color: var(--lssr-link); }
html[data-lssr-frame] ${branded} #tabs > li.active > a {
    background: var(--lssr-band); color: white; border-bottom-color: var(--lssr-accent);
}
html[data-lssr-frame] body[data-lssr-skin="wasserwacht"].dark:not(.bright) #tabs > li.active > a {
    background: var(--lssr-accent); color: black; border-bottom-color: white;
}
html[data-lssr-frame] body[data-lssr-skin="bereitschaften"] #tabs > li.active > a { background: #002d55; }
`;

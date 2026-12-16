// The form's submit handler belongs to the game. Keep it outside Leaflet's event surface so typing,
// selecting text and scrolling suggestions cannot move the map. Leaflet creates its own controls lazily.
export function placeMapSearch(doc: Document) {
    const outer = doc.getElementById('map_outer');
    const form = doc.getElementById('map_adress_search_form');
    if (!outer?.querySelector('#map') || !form?.querySelector('#map_adress_search')) return;
    outer.prepend(form);
}

const grip = '#lssr-desktop .lssr-stack[data-active="map"]:not([data-stacked])';
const map = '#lssr-tile-map #map_outer';
const search = map + ' > #map_adress_search_form';
const filters = map + ' .leaflet-top.leaflet-right .map-filters-container';

// Both native controls share the tile's coordinate system. The search stays above the map, the dropdown
// stays in its own Leaflet corner with its propagation guards and Bootstrap's open/close behaviour.
export const mapCss = `
/* Without the search form keep the shared, transparent grip with a light edge for contrast. */
${grip} > .lssr-handle { top: 10px; color: #333; }
${grip} > .lssr-handle::before { opacity: .8; filter: drop-shadow(0 0 1px #fff) drop-shadow(0 0 1px #fff); }
${grip} > .lssr-handle.lssr-edit,
${grip}:has(#map_adress_search_form) > .lssr-handle {
    top: 10px; left: 8px; width: 30px; height: 38px; color: var(--lssr-text, CanvasText); background: var(--lssr-surface, Canvas);
    box-shadow: 0 1px 4px #0004; }
${grip} > .lssr-handle.lssr-edit::before,
${grip}:has(#map_adress_search_form) > .lssr-handle::before { top: 7px; left: 7px; opacity: .85; filter: none; }
${map} { --map-left: 44px; --map-width: min(350px, 100cqw - var(--map-left) - 62px); --filter-width: 116px; }
[data-stacked] ${map} { --map-left: 10px; }
@container (width < 460px) { ${map} { --filter-width: 38px; } }
${search} {
    position: absolute; z-index: 1001; left: var(--map-left); top: 10px; width: var(--map-width); height: 38px;
    margin: 0; padding: 0; border: 0; box-shadow: 0 1px 4px #0004; }
${map}:has(.map-filters-container) > #map_adress_search_form { width: calc(var(--map-width) - var(--filter-width)); }
${search} :is(.form-group, .input-group) { width: 100%; margin: 0; }
${search} #map_adress_search {
    box-sizing: border-box; margin: 0; padding: 0 8px 0 32px; width: 100%; min-width: 0; height: 38px;
    border: 1px solid var(--lssr-field, GrayText); border-radius: var(--lssr-radius, 2px);
    background: var(--lssr-surface, Canvas); color: var(--lssr-text, CanvasText); font: 13px var(--lssr-font, system-ui); }
${search}::before { content: ""; position: absolute; z-index: 1; pointer-events: none; top: 11px; left: 9px;
    width: 16px; height: 16px; background: var(--lssr-text, CanvasText);
    mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='none' stroke='black' stroke-width='2'%3E%3Ccircle cx='8' cy='8' r='6'/%3E%3Cpath d='M12 12L18 18'/%3E%3C/svg%3E") center/contain no-repeat; }
@container (width < 300px) {
    ${search}::before { display: none; }
    ${search} #map_adress_search { padding-left: 6px; }
}
${search} #map_adress_search::placeholder { color: var(--lssr-muted, GrayText); }
${map} .leaflet-top.leaflet-right { left: 0; }
${filters} {
    position: absolute; top: 10px; left: var(--map-left); margin: 0; width: var(--map-width);
    pointer-events: none; overflow: visible; border: 0; background: none; box-shadow: none; }
${filters} .map-filters-btn {
    pointer-events: auto; margin-left: auto; padding: 0; width: var(--filter-width); height: 38px; gap: 5px;
    display: flex; justify-content: center; align-items: center; color: var(--lssr-text, CanvasText); background: var(--lssr-surface, Canvas);
    border: 1px solid var(--lssr-field, GrayText); border-radius: var(--lssr-radius, 2px); box-shadow: 0 1px 4px #0004; }
${map}:not(:has(> #map_adress_search_form)) .map-filters-container .map-filters-btn { margin-left: 0; }
${filters} .map-filters-btn img { position: absolute; clip-path: inset(50%); }
${filters} .map-filters-btn::before { content: ""; width: 18px; height: 18px; background: currentColor;
    mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath fill='none' stroke='black' stroke-width='1.7' d='M2 3H18L12 10V16L8 18V10Z'/%3E%3C/svg%3E") center/contain no-repeat; }
@container (width >= 460px) {
    ${filters} .map-filters-btn::after { content: attr(aria-label); font: 12px var(--lssr-font, system-ui); overflow: hidden; text-overflow: ellipsis; }
}
${filters} .open > .map-filters-btn { box-shadow: inset 0 -2px var(--lssr-primary, Highlight); }
${filters} #map_filters {
    pointer-events: auto; position: absolute; top: 100%; left: 0; margin: 0; width: 100%; min-width: 0;
    max-height: min(450px, 100cqh - 104px) !important; overflow: auto; overscroll-behavior: contain;
    padding: 5px; background: var(--lssr-surface-2, Canvas); border: 1px solid var(--lssr-field, GrayText); border-radius: var(--lssr-radius, 2px); }
${filters} .open > #map_filters { display: flex; flex-wrap: wrap; gap: 4px; }
${filters} #map_filters li { max-width: 100%; border: 1px solid var(--lssr-field, GrayText); background: var(--lssr-surface, Canvas) !important; }
${filters} #map_filters .filter_list__element--first { width: 100%; }
${filters} #map_filters label {
    display: flex !important; align-items: center; min-height: 28px; margin: 0; padding: 3px 6px; gap: 5px;
    white-space: normal; overflow-wrap: anywhere; color: var(--lssr-text, CanvasText); font: 12px var(--lssr-font, system-ui); }
${filters} #map_filters input { margin: 0; top: 0; accent-color: var(--lssr-primary, Highlight); }
${map} .leaflet-top.leaflet-left { left: auto; right: 10px; }
${map} .leaflet-top.leaflet-left > .leaflet-control { float: right; margin-left: 0; }
${map} .leaflet-control-zoom { border: 0; }
${map} .leaflet-control-zoom a {
    width: 38px; height: 38px; line-height: 38px; text-decoration: none; background: var(--lssr-surface, Canvas); color: var(--lssr-text, CanvasText);
    border-color: var(--lssr-field, GrayText); border-radius: var(--lssr-radius, 2px); }
${map} .leaflet-control-zoom a.leaflet-disabled { color: var(--lssr-muted, GrayText); }
${map} .map-expand-button { width: 38px !important; height: 38px !important;
    background: var(--lssr-surface, Canvas) !important; color: var(--lssr-text, CanvasText); }
${map} .map-expand-button::before { content: ""; display: block; width: 100%; height: 100%; background: currentColor;
    mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath fill='none' stroke='black' stroke-width='2' d='M2 8V2H8 M12 2H18V8 M18 12V18H12 M8 18H2V12'/%3E%3C/svg%3E") center/18px no-repeat; }
${map} .leaflet-control-scale-line { background: var(--lssr-surface, Canvas); color: var(--lssr-text, CanvasText); border-color: currentColor; text-align: center; }
${map} .leaflet-bottom.leaflet-left .leaflet-control-scale { margin: 0 0 10px 10px; }
${map} :is(.leaflet-control-zoom a, .map-filters-btn, #map_adress_search):focus-visible {
    outline: 2px solid var(--lssr-primary, Highlight); outline-offset: -2px; }
`;

// Shared building blocks (#182). Every v2 surface draws these the same way in every skin: a block takes its colours,
// font and corners from the skin tokens and its height from the shared sizes (tokens.js), never its own values.

/**
 * The window title bar: the grip on the left, the title, the window's own actions, and the close button on the right,
 * at the height of the panel heads. Used by the LSSR window and by every game window (mission, building, vehicle, …).
 * Markup: `.lssr-bar` > `.lssr-bar-grip` (button), `.lssr-bar-title`, optional actions, `.lssr-bar-close` (button).
 */
export const barCss = `
.lssr-bar { display: flex; flex: none; align-items: center; gap: 6px; box-sizing: border-box; height: var(--lssr-size-head, 39px);
    margin: 0; padding: 0 6px 0 4px; border-bottom: 1px solid var(--lssr-line, rgba(127, 127, 127, .35));
    background: var(--lssr-surface-2, #f5f5f5); color: var(--lssr-text, #333); font: 600 14px/1.2 var(--lssr-font, sans-serif);
    cursor: grab; user-select: none; touch-action: none; }
.lssr-bar-title { flex: 1; min-width: 0; margin: 0; overflow: hidden; color: inherit; font: inherit; text-overflow: ellipsis;
    white-space: nowrap; }
.lssr-bar :is(.lssr-bar-grip, .lssr-bar-close) { position: relative; flex: none; width: 28px; height: 28px; margin: 0; padding: 0;
    border: 0; border-radius: var(--lssr-radius, 4px); background: none; color: inherit; }
.lssr-bar .lssr-bar-grip { width: 24px; cursor: grab; touch-action: none; }
.lssr-bar .lssr-bar-grip::before { content: ""; position: absolute; left: 4px; top: 2px; width: 16px; height: 24px; opacity: .55;
    background: radial-gradient(circle, currentColor 2px, transparent 2.4px) 0 0 / 8px 8px; }
.lssr-bar .lssr-bar-close { font: 400 22px/28px var(--lssr-font, sans-serif); opacity: .7; cursor: pointer; }
.lssr-bar :is(.lssr-bar-grip, .lssr-bar-close):hover { background: color-mix(in oklab, currentColor 14%, transparent); opacity: 1; }
.lssr-bar .lssr-bar-grip:hover::before { opacity: 1; }
.lssr-bar :is(.lssr-bar-grip, .lssr-bar-close):focus-visible { outline: 2px solid var(--lssr-primary, #428bca); outline-offset: -2px; }
`;

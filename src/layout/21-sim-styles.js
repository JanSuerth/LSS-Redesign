    // Styles of the SimModus mission window (issue #131), following the approved mockup (design/sim-mode/mockup.html,
    // v7 with the audit fixes). Tokens follow the game's theme: the light set by default, the dark set with the game's
    // dark design. Status tiles keep the game's own building_list_fms_N colours.
    function simWindowStyles() {
        const root = 'body.lssw-sim #lssw-sim';
        return `
            body.lssw-sim { overflow: hidden; }
            body.lssw-sim #iframe-inside-container > :not(#lssw-sim, #lightbox_close_inside, #toast_layer, script, style),
            body.lssw-sim #iframe-bottom-content { display: none !important; }
            body.lssw-sim #lightbox_close_inside { position: fixed; top: 6px; right: 8px; z-index: 1001; }
            ${root} {
                --sm-b100: oklch(97% .008 260); --sm-b200: oklch(93% .013 260); --sm-b300: oklch(88% .018 260);
                --sm-tx: oklch(25% .038 260); --sm-mut: color-mix(in oklab, var(--sm-tx) 76%, transparent);
                --sm-line: #0000001a; --sm-field: #00000030;
                --sm-primary: oklch(50% .175 260); --sm-primary-c: oklch(97% .006 260);
                --sm-warning: oklch(65% .158 73); --sm-warning-c: oklch(18% .05 73); --sm-warning-t: oklch(46% .12 68);
                --sm-success: oklch(50% .15 145); --sm-success-c: oklch(97% .006 145);
                --sm-error: oklch(50% .205 25); --sm-error-c: oklch(97% .006 25);
                --sm-info: oklch(52% .155 220); --sm-info-t: oklch(40% .155 220);
                --sm-badge: #c81e1e;
                position: fixed;
                inset: 0;
                z-index: 1000;
                display: grid;
                grid-template-rows: minmax(39px, auto) minmax(0, 1fr);
                grid-template-columns: minmax(0, 1fr);
                overflow: hidden;
                background: var(--sm-b100);
                color: var(--sm-tx);
                font: 14px/1.4 "Noto Sans", system-ui, sans-serif;
                container: sim-window / inline-size;
                color-scheme: light;
                text-align: start;
            }
            body.lssw-sim${nativeDark} #lssw-sim {
                --sm-b100: oklch(25.33% .016 252.42); --sm-b200: oklch(23.26% .014 253.1); --sm-b300: oklch(21.15% .012 254.09);
                --sm-tx: oklch(97.807% .029 256.847); --sm-mut: color-mix(in oklab, var(--sm-tx) 64%, transparent);
                --sm-line: #ffffff12; --sm-field: #ffffff33;
                --sm-primary: #2f73a7; --sm-primary-c: oklch(98% .006 260);
                --sm-warning: oklch(82% .189 84.429); --sm-warning-c: oklch(13% .022 73); --sm-warning-t: var(--sm-warning);
                --sm-success: oklch(76% .177 163.223); --sm-success-c: oklch(13% .022 145);
                --sm-error: oklch(70% .191 22.216); --sm-error-c: oklch(0% 0 0);
                --sm-info: oklch(74% .16 232.661); --sm-info-t: var(--sm-info);
                color-scheme: dark;
            }
            ${root} *, ${root} *::before, ${root} *::after { box-sizing: border-box; }
            ${root} :is(h2, h3, p, ul, ol, table) { margin: 0; }
            ${root} a { color: inherit; }
            ${root} .lssw-sim-icon { width: 16px; height: 16px; flex: none; fill: currentColor; vertical-align: -3px; }
            ${root} button { font: inherit; color: inherit; }
            ${root} :is(button, a, input, textarea, [tabindex]):focus-visible { outline: 2px solid var(--sm-primary); outline-offset: 1px; }
            ${root} [hidden] { display: none !important; }
            ${root} .sm-vh { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
            ${root} .sm-sp { flex: 1; }
            ${root} .sm-mono { font-family: ui-monospace, Menlo, monospace; }

            /* top bar */
            ${root} .sm-top { position: relative; display: flex; align-items: stretch; min-width: 0; background: var(--sm-b200); border-bottom: 1px solid var(--sm-line); font-size: 12px; }
            body.lssw-sim:has(#lightbox_close_inside) #lssw-sim .sm-top { padding-right: 40px; }
            ${root} .sm-tb { position: relative; display: flex; align-items: center; gap: 6px; padding: 0 10px; border: 0; background: none; color: var(--sm-tx); white-space: nowrap; cursor: pointer; font-size: 12px; }
            ${root} .sm-tb:hover:not(:disabled) { background: color-mix(in oklab, var(--sm-tx) 8%, transparent); }
            ${root} .sm-tb:disabled { opacity: .4; cursor: default; }
            ${root} .sm-tb.sm-split { border-right: 1px solid var(--sm-line); }
            ${root} .sm-coin { display: inline-flex; align-items: center; gap: 3px; padding: 0 5px; background: color-mix(in oklab, var(--sm-warning) 35%, transparent); color: oklch(30% .06 73); font: 600 11px ui-monospace, Menlo, monospace; }
            body.lssw-sim${nativeDark} #lssw-sim .sm-coin { background: color-mix(in oklab, var(--sm-warning) 22%, transparent); color: color-mix(in oklab, var(--sm-warning) 80%, white); }
            ${root} .sm-coin .lssw-sim-icon { width: 11px; height: 11px; }
            ${root} .sm-meta { display: flex; align-items: center; gap: 14px; padding: 0 14px; color: var(--sm-mut); white-space: nowrap; }
            ${root} .sm-meta b { color: var(--sm-tx); font-weight: 600; }
            ${root} .sm-pw { flex: 1; min-width: 0; padding: 0 28px; gap: 10px; overflow: hidden; }
            ${root} .sm-pw > .sm-rz { flex: none; }
            ${root} .sm-plan-meta { flex: 1; justify-content: center; gap: 12px; }
            ${root} .sm-prog { position: relative; flex: 1 1 120px; min-width: 48px; height: 6px; background: var(--sm-line); }
            ${root} .sm-prog > i { display: block; height: 100%; background: var(--sm-warning); }
            ${root} [data-tone="r"] .sm-prog > i { background: var(--sm-error); }
            ${root} [data-tone="g"] .sm-prog > i { background: var(--sm-success); }
            ${root} .sm-pct { position: absolute; left: 50%; top: 50%; translate: -50% -50%; padding: 0 22px; opacity: 0; transition: opacity .15s;
                background: linear-gradient(90deg, transparent, color-mix(in oklab, var(--sm-b200) 88%, transparent) 32%, color-mix(in oklab, var(--sm-b200) 88%, transparent) 68%, transparent);
                color: var(--sm-tx); font: 600 12px/16px ui-monospace, Menlo, monospace; }
            ${root} .sm-pw:hover .sm-pct { opacity: 1; }
            ${root} .sm-rz { margin-left: 18px; }
            /* the game's message after a dispatch: a strip under the top bar, as wide as the window, over the content for a moment */
            ${root} .sm-note { position: absolute; top: 100%; left: 0; right: 0; z-index: 5; display: flex; align-items: center; gap: 4px; min-height: 36px; padding: 4px 6px 4px 10px; overflow: hidden;
                background: var(--sm-b100); color: var(--sm-tx); border-left: 3px solid var(--sm-tone); border-bottom: 1px solid var(--sm-line); box-shadow: 0 3px 8px #0000002e; font-size: 12.5px; animation: sm-note-in .15s ease-out; }
            ${root} .sm-note:not([data-tone]) { width: 1px; height: 1px; min-height: 0; padding: 0; border: 0; clip-path: inset(50%); animation: none; }
            ${root} .sm-note[data-tone="g"] { --sm-tone: var(--sm-success); }
            ${root} .sm-note[data-tone="r"] { --sm-tone: var(--sm-error); }
            ${root} .sm-note[data-tone="b"] { --sm-tone: var(--sm-info); }
            ${root} .sm-note-m { flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; }
            ${root} .sm-note-m > .lssw-sim-icon { color: var(--sm-tone); }
            ${root} .sm-note-t { min-width: 0; overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-height: 15px; overflow-wrap: anywhere; }
            /* Pointer or keyboard on the strip shows a shortened message in full. */
            ${root} .sm-note:is(:hover, :focus-within) .sm-note-t { display: block; }
            ${root} .sm-note-x { flex: none; display: grid; place-items: center; width: 28px; height: 28px; border: 0; border-radius: 3px; background: none; color: var(--sm-mut); cursor: pointer; }
            ${root} .sm-note-x:hover { color: var(--sm-tx); background: color-mix(in oklab, var(--sm-tx) 8%, transparent); }
            ${root} .sm-note-x .lssw-sim-icon { width: 13px; height: 13px; }
            ${root} .sm-note[data-run]::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 2px; background: var(--sm-tone); opacity: .45; transform-origin: left; animation: sm-note-run 5s linear forwards; }
            ${root} .sm-note:is(:hover, :focus-within)::after { animation-play-state: paused; }
            @keyframes sm-note-in { from { opacity: 0; } }
            @keyframes sm-note-run { to { transform: scaleX(0); } }
            ${root} .sm-gen { display: flex; align-items: center; gap: 5px; color: var(--sm-tx); }
            ${root} .sm-ulink { display: inline-block; max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-height: 24px; line-height: 22px;
                padding: 1px 4px; margin-left: -2px; border-radius: 3px; color: var(--sm-mut); text-decoration: none; cursor: pointer; transition: color .15s, background-color .15s; }
            ${root} .sm-ulink:hover { color: var(--sm-tx); background: color-mix(in oklab, var(--sm-tx) 8%, transparent); text-decoration: underline; text-decoration-color: color-mix(in oklab, var(--sm-tx) 35%, transparent); text-underline-offset: 3px; }
            ${root} .sm-state { display: flex; align-items: center; gap: 6px; padding: 0 16px; font-weight: 600; font-size: 14px; white-space: nowrap; }
            ${root} .sm-state[data-tone="y"] { background: var(--sm-warning); color: var(--sm-warning-c); }
            ${root} .sm-state[data-tone="r"] { background: var(--sm-error); color: var(--sm-error-c); }
            ${root} .sm-state[data-tone="g"] { background: var(--sm-success); color: var(--sm-success-c); }
            ${root} .sm-state[data-tone="b"] { background: var(--sm-info); color: oklch(15% .03 230); }
            ${root} .sm-mid { display: flex; align-items: center; padding: 0 12px; font: 600 14px ui-monospace, Menlo, monospace; white-space: nowrap; }
            ${root} .sm-std { display: flex; align-items: center; padding: 0 10px; border: 0; border-left: 1px solid var(--sm-line); background: none; color: var(--sm-mut); cursor: pointer; }
            ${root} .sm-std:hover { color: var(--sm-tx); background: color-mix(in oklab, var(--sm-tx) 8%, transparent); }

            /* body */
            ${root} .sm-bd { display: grid; grid-template-columns: 400px minmax(0, 1fr); min-height: 0; }
            ${root} .sm-left { position: relative; min-height: 0; overflow: auto; scrollbar-width: thin; background: var(--sm-b200); border-right: 4px solid var(--sm-b300); }
            ${root} .sm-sh { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 2px 8px; min-height: 36px; padding: 6px 10px; border-bottom: 1px solid var(--sm-line); font-weight: 700; font-size: 13px; }
            ${root} .sm-sh > h2 { font: inherit; }
            ${root} .sm-sh small { color: var(--sm-mut); font-weight: 400; font-size: 12px; }
            ${root} .sm-sh small .lssw-sim-icon { width: 12px; height: 12px; vertical-align: -1px; }
            ${root} .sm-sh.sm-alert { box-shadow: inset 3px 0 0 var(--sm-error); }
            ${root} .sm-sb { padding: 8px 10px 12px; border-bottom: 1px solid var(--sm-line); }
            ${root} .sm-title { display: flex; gap: 10px; align-items: center; margin-bottom: 8px; }
            ${root} .sm-title .sm-ic { width: 40px; height: 40px; flex: none; display: grid; place-items: center; background: var(--sm-error); color: var(--sm-error-c); }
            ${root} .sm-title .sm-ic[data-tone="y"] { background: var(--sm-warning); }
            ${root} .sm-title .sm-ic[data-tone="g"] { background: var(--sm-success); }
            ${root} .sm-title .sm-ic[data-tone="b"] { background: var(--sm-info); }
            ${root} .sm-title .sm-ic img { max-width: 32px; max-height: 32px; }
            ${root} .sm-title b { display: block; font-size: 15px; line-height: 1.25; overflow-wrap: anywhere; }
            ${root} .sm-title small { color: var(--sm-mut); font-size: 12px; }
            ${root} .sm-tl { font-size: 11px; padding: 0 6px; margin-left: 6px; border: 1px solid var(--sm-field); color: var(--sm-mut); white-space: nowrap; }
            ${root} .sm-help { margin-left: auto; display: grid; place-items: center; width: 28px; height: 28px; flex: none; border: 0; background: none; color: var(--sm-mut); cursor: pointer; }
            ${root} .sm-help:hover { color: var(--sm-tx); background: color-mix(in oklab, var(--sm-tx) 8%, transparent); }
            ${root} .sm-fld { position: relative; min-height: 28px; margin-bottom: 6px; padding: 4px 10px; display: flex; align-items: center; gap: 8px; border: 1px solid var(--sm-field); background: var(--sm-b100); font-size: 12px; overflow-wrap: break-word; }
            ${root} .sm-fld > :not(.sm-l, .sm-lk) { min-width: 0; }
            ${root} .sm-fld .sm-l { flex: none; max-width: 70%; color: var(--sm-mut); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            ${root} .sm-fld .sm-lk { margin-left: auto; flex: none; color: var(--sm-mut); }
            ${root} .sm-fld.sm-fo { flex-wrap: wrap; gap: 0 8px; padding-right: 36px; }
            ${root} .sm-fld.sm-fo .sm-l { width: 100%; font-size: 11px; }
            ${root} .sm-fld.sm-fo .sm-lk { position: absolute; right: 10px; top: 50%; translate: 0 -50%; }
            ${root} .sm-fld a { color: var(--sm-tx); text-decoration: none; font-weight: 600; }
            ${root} .sm-fld a:hover { text-decoration: underline; }
            ${root} .sm-ok-ic { color: var(--sm-success); }
            ${root} .sm-coin-ic { color: var(--sm-warning-t); }
            ${root} .sm-row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
            ${root} .sm-need { width: 100%; border-collapse: collapse; font-size: 13px; }
            ${root} .sm-need td { padding: 5px 0; border-bottom: 1px solid var(--sm-line); vertical-align: top; }
            ${root} .sm-need td:last-child { padding-left: 8px; text-align: right; white-space: nowrap; font: 600 13px ui-monospace, Menlo, monospace; }
            ${root} .sm-need .lssw-sim-icon { width: 13px; height: 13px; vertical-align: -2px; margin-right: 4px; }
            ${root} .sm-miss { color: var(--sm-error); }
            ${root} .sm-pend { color: var(--sm-warning-t); }
            ${root} .sm-ok { color: var(--sm-success); }
            ${root} .sm-need .sm-mut { color: var(--sm-mut); }
            ${root} .sm-seg { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
            ${root} .sm-sg { min-height: 32px; display: flex; align-items: center; gap: 8px; padding: 0 10px; border: 1px solid var(--sm-field); background: var(--sm-b100); font-size: 13px; font-weight: 600; cursor: pointer; text-align: start; }
            ${root} .sm-sg .sm-k { width: 18px; height: 18px; flex: none; display: grid; place-items: center; border: 1.5px solid currentColor; font: 700 11px system-ui; }
            ${root} .sm-sg.sm-sig { color: var(--sm-error); }
            ${root} .sm-sg.sm-sig[aria-pressed="true"] { background: var(--sm-error); color: var(--sm-error-c); border-color: var(--sm-error); }
            ${root} .sm-sg.sm-nos[aria-pressed="true"] { background: var(--sm-warning); color: var(--sm-warning-c); border-color: var(--sm-warning); }
            ${root} .sm-tlink { display: inline-flex; align-items: center; gap: 4px; min-height: 24px; padding: 4px 6px; margin-right: -6px; border: 0; border-radius: 3px; background: none; color: var(--sm-mut); font-size: 12px; font-weight: 500; cursor: pointer; }
            ${root} .sm-tlink:hover { color: var(--sm-tx); background: color-mix(in oklab, var(--sm-tx) 8%, transparent); }
            ${root} .sm-tlink .lssw-sim-icon { width: 12px; height: 12px; }
            ${root} .sm-psum { display: flex; gap: 8px; flex-wrap: wrap; font-size: 12px; }
            ${root} .sm-psum span { padding: 2px 8px; border: 1px solid var(--sm-field); }
            ${root} .sm-psum .sm-r { border-color: var(--sm-error); color: var(--sm-error); }
            ${root} .sm-care { display: flex; gap: 8px; align-items: flex-start; margin-bottom: 4px; color: var(--sm-mut); font-size: 12.5px; }
            ${root} .sm-care b { color: var(--sm-tx); }
            ${root} .sm-care .lssw-sim-icon { width: 17px; height: 17px; margin-top: 1px; color: var(--sm-info); }
            ${root} .sm-wl { display: flex; align-items: center; gap: 6px; margin-bottom: 5px; font-size: 12.5px; }
            ${root} .sm-wl .lssw-sim-icon { color: var(--sm-info); }
            ${root} .sm-wl b { font: 600 12.5px ui-monospace, Menlo, monospace; }
            ${root} .sm-wl .sm-miss { margin-left: auto; font: 600 12px ui-monospace, Menlo, monospace; }
            ${root} .sm-wbar { height: 8px; margin-bottom: 10px; display: flex; background: var(--sm-b300); }
            ${root} .sm-wbar i { display: block; height: 100%; background: var(--sm-info); }
            ${root} .sm-wbar i.sm-p { opacity: .8; background: repeating-linear-gradient(135deg, var(--sm-info) 0 4px, transparent 4px 8px); }
            ${root} .sm-kv { display: grid; grid-template-columns: 86px 1fr; gap: 4px 8px; align-items: center; font-size: 12px; }
            ${root} .sm-kv > span { color: var(--sm-mut); }
            ${root} .sm-mini { display: flex; gap: 4px; flex-wrap: wrap; }
            ${root} .sm-mini span { padding: 1px 6px; background: var(--sm-b100); border: 1px solid var(--sm-line); font: 600 11px ui-monospace, Menlo, monospace; }
            ${root} .sm-mini span.sm-ok { color: var(--sm-success); }
            ${root} .sm-mini span.sm-miss { color: var(--sm-error); border-color: color-mix(in oklab, var(--sm-error) 50%, transparent); }
            ${root} .sm-facts { margin-top: 6px; }
            ${root} .sm-lrail { display: none; }

            /* right: tabs and panes */
            ${root} .sm-right { display: grid; grid-template-rows: minmax(35px, auto) minmax(0, 1fr); grid-template-columns: minmax(0, 1fr); min-width: 0; min-height: 0; }
            ${root} .sm-tabs { display: flex; min-width: 0; overflow: hidden; background: var(--sm-b300); }
            ${root} .sm-tab { position: relative; display: flex; align-items: center; gap: 8px; padding: 0 14px; border: 0; background: none; color: var(--sm-mut); white-space: nowrap; cursor: pointer; font-size: 14px; }
            ${root} .sm-tab:hover { color: var(--sm-tx); }
            ${root} .sm-tab[aria-selected="true"] { background: var(--sm-b100); color: var(--sm-tx); }
            ${root} .sm-cnt { padding: 0 5px; background: var(--sm-b200); color: var(--sm-tx); font: 700 11px/16px system-ui; }
            ${root} .sm-cnt.sm-w { background: var(--sm-warning); color: var(--sm-warning-c); }
            ${root} .sm-cnt.sm-e { background: var(--sm-badge); color: #fff; font-size: 12px; }
            ${root} .sm-cnt:empty { display: none; }
            @keyframes sm-tab-alarm { 50% { color: var(--sm-tx); } }
            ${root} .sm-tab[data-alarm] { color: var(--sm-error); }
            ${root} .sm-tab[data-alarm] > :is(.lssw-sim-icon, .sm-lb) { animation: sm-tab-alarm 1s steps(2, jump-none) infinite; }
            ${root} .sm-pane { display: grid; grid-template-rows: auto minmax(0, 1fr); grid-template-columns: minmax(0, 1fr); min-width: 0; min-height: 0; overflow: hidden; }
            ${root} .sm-pane > * { min-width: 0; }
            ${root} .sm-scroll { min-height: 0; overflow: auto; }
            ${root} .sm-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; min-height: 44px; padding: 6px 10px; border-bottom: 1px solid var(--sm-line); }
            ${root} .sm-bar .sm-t { font-weight: 700; line-height: 20px; }
            ${root} .sm-bar .sm-m { color: var(--sm-mut); font-size: 12px; line-height: 20px; }
            ${root} .sm-vg { display: inline-flex; align-items: center; gap: 8px; margin-left: 12px; color: var(--sm-mut); font-size: 12px; white-space: nowrap; }
            ${root} .sm-vg { min-width: 0; flex: 0 1 auto; overflow: hidden; }
            ${root} .sm-vg > span:last-child { overflow: hidden; text-overflow: ellipsis; }
            ${root} .sm-vg .sm-miss { font-weight: 600; }
            ${root} .sm-bar > .sm-sp { flex: 1 0 0; }
            ${root} .sm-actbar { flex-wrap: nowrap; }
            ${root} .sm-actbar > :not(.sm-vg) { flex: none; }
            ${root} .sm-btn { height: 28px; padding: 0 12px; border: 0; border-radius: 0; display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; cursor: pointer;
                background: color-mix(in oklab, var(--sm-tx) 10%, transparent); color: var(--sm-tx); font: 600 12px "Noto Sans", system-ui, sans-serif; text-decoration: none; }
            ${root} .sm-btn:hover:not(:disabled) { background: color-mix(in oklab, var(--sm-tx) 16%, transparent); }
            ${root} .sm-btn:disabled { cursor: default; color: color-mix(in oklab, var(--sm-tx) 30%, transparent); }
            ${root} .sm-btn.sm-y { background: var(--sm-warning); color: var(--sm-warning-c); }
            ${root} .sm-btn.sm-b { background: var(--sm-primary); color: var(--sm-primary-c); }
            ${root} .sm-btn.sm-g { background: var(--sm-success); color: var(--sm-success-c); }
            ${root} .sm-btn.sm-r { background: var(--sm-error); color: var(--sm-error-c); }
            ${root} .sm-btn:is(.sm-y, .sm-b, .sm-g, .sm-r):hover:not(:disabled) { filter: brightness(1.08); }
            ${root} .sm-btn:is(.sm-y, .sm-b, .sm-g, .sm-r):disabled { filter: saturate(.3); opacity: .6; }
            ${root} .sm-btn.sm-sq { width: 28px; padding: 0; justify-content: center; }
            ${root} .sm-btn.sm-vs { box-shadow: inset 0 0 0 1px var(--sm-primary); }
            ${root} .sm-btn.sm-on2 { background: color-mix(in oklab, var(--sm-primary) 30%, transparent); }
            ${root} .sm-btn.sm-fr { background: color-mix(in oklab, var(--sm-warning) 25%, transparent); color: var(--sm-warning-c); box-shadow: inset 0 0 0 1px color-mix(in oklab, var(--sm-warning) 55%, transparent); }
            body.lssw-sim${nativeDark} #lssw-sim .sm-btn.sm-fr { background: color-mix(in oklab, var(--sm-warning) 16%, transparent); color: var(--sm-warning); }
            ${root} .sm-btn.sm-fr.sm-sq { width: auto; min-width: 36px; padding: 0 6px; gap: 0; }
            ${root} .sm-btn.sm-fr[data-shared]::after { content: "✓"; margin-left: 2px; font-size: 11px; }
            ${root} .sm-frg { display: inline-flex; gap: 1px; }
            ${root} .sm-vsep { width: 1px; height: 22px; margin: 0 2px; background: var(--sm-line); }
            @property --sm-aura { syntax: "<angle>"; inherits: false; initial-value: 0deg; }
            @keyframes sm-aura-spin { to { --sm-aura: 360deg; } }
            ${root} .sm-aura { position: relative; display: inline-block; padding: 1px; color: var(--sm-warning); }
            ${root} .sm-aura[data-live] { background: conic-gradient(from var(--sm-aura), transparent 225deg, currentColor); animation: sm-aura-spin 6s linear infinite; }
            ${root} .sm-aura[data-live]::before, ${root} .sm-aura[data-live]::after { content: ""; position: absolute; inset: 0; z-index: 0; background: inherit; animation: inherit; opacity: .7; filter: blur(4px); }
            ${root} .sm-aura[data-live]::after { opacity: .3; filter: blur(16px); }
            ${root} .sm-aura > * { position: relative; z-index: 1; }

            /* AAO */
            ${root} .sm-aaop { border-bottom: 1px solid var(--sm-line); background: var(--sm-b200); }
            ${root} .sm-ah { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 2px; min-height: 34px; padding: 5px 10px; border-bottom: 1px solid var(--sm-line); }
            ${root} .sm-ah .sm-l { display: flex; align-items: center; gap: 4px; margin-right: 8px; color: var(--sm-mut); font-size: 12px; font-weight: 700; }
            ${root} .sm-ah .sm-l .lssw-sim-icon { width: 14px; height: 14px; }
            ${root} .sm-at { height: 24px; display: inline-flex; align-items: center; gap: 5px; padding: 0 9px; border: 0; background: none; color: var(--sm-mut); font-size: 12px; cursor: pointer; }
            ${root} .sm-at small { font: 600 10.5px ui-monospace, Menlo, monospace; }
            ${root} .sm-at[aria-pressed="true"] { color: var(--sm-tx); box-shadow: inset 0 -2px 0 var(--sm-primary); font-weight: 600; }
            ${root} .sm-as { flex: 0 1 150px; min-width: 90px; height: 24px; margin-left: 10px; display: flex; align-items: center; gap: 6px; padding: 0 8px; border: 1px solid var(--sm-field); background: var(--sm-b100); color: var(--sm-mut); font-size: 12px; }
            ${root} :is(.sm-as, .sm-search) input { flex: 1; min-width: 0; height: 100%; border: 0; background: none; color: var(--sm-tx); font: inherit; outline: none; }
            ${root} :is(.sm-as, .sm-search):focus-within { outline: 2px solid var(--sm-primary); outline-offset: -1px; }
            ${root} .sm-aao-collapse { margin-left: auto; }
            /* One row of rules until the player shows more, so the list below never moves when the rules arrive. */
            ${root} .sm-abx { position: relative; display: flex; flex-wrap: wrap; align-items: center; gap: 5px; min-height: 40px; padding: 7px 10px; }
            /* Rules past the row stay rendered so their hotkeys keep working, but out of sight and out of the tab order. */
            ${root} .sm-abx > .sm-off { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); pointer-events: none; }
            ${root} .sm-aem { color: var(--sm-mut); font-size: 12px; }
            ${root} .sm-spin { display: inline-block; width: 11px; height: 11px; flex: none; border: 2px solid color-mix(in oklab, var(--sm-tx) 15%, transparent); border-top-color: var(--sm-primary); border-radius: 50%; animation: sm-spin .8s linear infinite; }
            @keyframes sm-spin { to { transform: rotate(1turn); } }
            ${root} .sm-sk { display: block; height: 10px; border-radius: 5px; --sm-sk: color-mix(in oklab, var(--sm-tx) 9%, transparent); background: linear-gradient(90deg, var(--sm-sk) 0 30%, color-mix(in oklab, var(--sm-tx) 18%, transparent) 50%, var(--sm-sk) 70% 100%) 0 0 / 300% 100%; animation: sm-sk 1.4s linear infinite; }
            @keyframes sm-sk { from { background-position: 100% 0; } to { background-position: 0 0; } }
            ${root} .sm-skr { flex: 1; display: flex; align-items: center; height: 26px; }
            ${root} .sm-skr .sm-sk { width: 100%; }
            ${root} .sm-ab1 { height: 26px; max-width: 250px; display: inline-flex; align-items: center; gap: 6px; padding: 0 4px 0 8px; border: 0; white-space: nowrap; cursor: pointer;
                background: color-mix(in oklab, var(--sm-tx) 10%, transparent); color: var(--sm-tx); font: 500 12px "Noto Sans", system-ui, sans-serif; }
            ${root} .sm-ab1 .sm-nm { overflow: hidden; text-overflow: ellipsis; }
            ${root} .sm-ab1 .sm-dot { width: 7px; height: 7px; flex: none; border-radius: 50%; background: var(--sm-success); box-shadow: 0 0 0 1px #0004; }
            ${root} .sm-ab1 .sm-dot[data-a="part"] { background: var(--sm-warning); }
            ${root} .sm-ab1 .sm-dot[data-a="no"] { background: var(--sm-error); }
            ${root} .sm-ab1 .sm-dot[data-a="unknown"] { display: none; }
            ${root} .sm-ab1 kbd { padding: 0 4px; border: 1px solid currentColor; border-radius: 3px; background: none; color: inherit; box-shadow: none; font: 700 10px ui-monospace, Menlo, monospace; }
            ${root} .sm-ab1[data-na] { background: transparent !important; color: var(--sm-mut) !important; box-shadow: inset 0 0 0 1px var(--sm-field); }
            ${root} .sm-ab1.sm-more { padding: 0 8px; background: transparent; color: oklch(42% .17 260); font-weight: 600; }
            body.lssw-sim${nativeDark} #lssw-sim .sm-ab1.sm-more { color: var(--sm-info); }

            /* grids */
            ${root} .sm-grid { font-family: "IBM Plex Sans", system-ui, sans-serif; }
            ${root} .sm-gh, ${root} .sm-u { display: grid; grid-template-columns: 50px minmax(150px, 360px) minmax(130px, 300px) minmax(130px, 1fr) 44px; align-items: center; border-bottom: 1px solid var(--sm-line); }
            ${root} .sm-gh { height: 34px; background: var(--sm-b100); font-size: 12.5px; font-weight: 500; }
            ${root} .sm-gh > span:nth-child(2) { padding-left: 10px; }
            ${root} .sm-u { min-height: 42px; font-size: 14px; }
            ${root} .sm-u > * { min-width: 0; }
            ${root} .sm-s { position: relative; align-self: stretch; display: grid; place-items: center; margin: 0; border-radius: 0; font: 700 20px "IBM Plex Sans", system-ui, sans-serif; }
            /* The tile keeps the game's status colours (building_list_fms_N) but fills its cell. */
            ${root} .sm-s.building_list_fms { display: grid !important; width: auto; height: auto; min-height: 42px; margin: 0; padding: 0; border-radius: 0; font-size: 20px; line-height: 1; }
            ${root} .sm-n { padding: 0 10px; line-height: 1.15; }
            ${root} .sm-u > .sm-st { padding-right: 10px; }
            ${root} .sm-n b, ${root} .sm-n small, ${root} .sm-u > .sm-st { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
            ${root} .sm-n b { font-weight: 600; }
            ${root} .sm-n small { color: var(--sm-mut); font-size: 12px; }
            ${root} .sm-e { color: var(--sm-mut); font-size: 12px; }
            ${root} .sm-e b { color: var(--sm-tx); font: 600 13px ui-monospace, Menlo, monospace; }
            ${root} .sm-x { align-self: stretch; display: grid; place-items: center; border: 0; background: none; cursor: pointer; }
            ${root} .sm-x .lssw-sim-icon { width: 18px; height: 18px; }
            ${root} .sm-x:hover { background: color-mix(in oklab, var(--sm-tx) 8%, transparent); }
            ${root} .sm-x.sm-rm { color: var(--sm-warning-t); }
            ${root} .sm-x.sm-add { color: var(--sm-success); }
            ${root} .sm-u.sm-fit { box-shadow: inset 3px 0 0 var(--sm-success); }
            ${root} .sm-u.sm-fit .sm-n small::before { content: var(--sm-fit-label); color: var(--sm-success); font-weight: 600; }
            ${root} .sm-u.sm-sugg { box-shadow: inset 3px 0 0 var(--sm-primary); }
            ${root} .sm-u.sm-gap { background: color-mix(in oklab, var(--sm-error) 10%, transparent); }
            ${root} .sm-u.sm-gap .sm-n b { color: var(--sm-error); }
            ${root} .sm-u.sm-gap .sm-s { background: var(--sm-b300); color: var(--sm-mut); }
            ${root} .sm-vtag { margin-left: 6px; padding: 0 5px; background: color-mix(in oklab, var(--sm-primary) 25%, transparent); color: var(--sm-tx); font: 600 10.5px system-ui; vertical-align: 1px; }
            ${root} .sm-cell { display: contents; }
            ${root} .sm-e .sm-chp + .sm-chp { margin-left: 4px; }
            ${root} .sm-chp.sm-intime { color: var(--sm-success); background: color-mix(in oklab, var(--sm-success) 16%, transparent); }
            ${root} .sm-chp.sm-late { color: var(--sm-error); background: color-mix(in oklab, var(--sm-error) 16%, transparent); }
            /* The game's dark theme colours every table; ours take their colours from the tokens. */
            ${root} :is(table, tbody, tr, td, th) { background: transparent; color: inherit; }
            ${root} .sm-grp { min-height: 26px; display: flex; align-items: center; padding: 0 10px; background: var(--sm-b200); border-bottom: 1px solid var(--sm-line); color: var(--sm-mut); font-size: 11.5px; letter-spacing: .05em; text-transform: uppercase; }
            ${root} .sm-filt { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-height: 44px; padding: 6px 10px; border-top: 4px solid var(--sm-b300); border-bottom: 1px solid var(--sm-line); background: var(--sm-b200); }
            ${root} .sm-chip { min-height: 24px; display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border: 0; background: none; color: var(--sm-mut); font-size: 12px; cursor: pointer; }
            ${root} .sm-chip[aria-pressed="true"] { background: var(--sm-primary); color: var(--sm-primary-c); font-weight: 600; }
            ${root} .sm-search { flex: 1 1 180px; height: 28px; display: flex; align-items: center; gap: 6px; padding: 0 10px; border: 1px solid var(--sm-field); background: var(--sm-b100); color: var(--sm-mut); font-size: 12px; }
            ${root} .sm-more-v { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding: 10px 12px; border-bottom: 1px solid var(--sm-line); background: color-mix(in oklab, var(--sm-info) 8%, transparent); color: var(--sm-mut); font-size: 12.5px; }
            ${root} .sm-more-v > .lssw-sim-icon { color: var(--sm-info); }
            ${root} .sm-more-v b { color: var(--sm-tx); }
            ${root} .sm-more-v .sm-btn { margin-left: auto; }
            ${root} .sm-empty { padding: 16px 12px; color: var(--sm-mut); font-size: 13px; }

            /* assigned */
            ${root} .sm-wc .sm-gh, ${root} .sm-wc .sm-u { grid-template-columns: 50px 34px minmax(150px, 340px) minmax(130px, 280px) 90px minmax(200px, 1fr) 44px; }
            ${root} .sm-cc { display: grid; place-items: center; }
            ${root} .sm-own { display: inline-flex; align-items: center; gap: 4px; margin: -5px 0 -5px 6px; padding: 5px; border-radius: 3px; color: var(--sm-mut); font-size: 12px; font-weight: 400; vertical-align: 1px; cursor: help; }
            ${root} .sm-own .lssw-sim-icon { width: 12px; height: 12px; }
            ${root} .sm-own em { display: none; font-style: normal; }
            ${root} .sm-own:is(:hover, :focus-visible) { color: var(--sm-tx); background: color-mix(in oklab, var(--sm-tx) 8%, transparent); }
            ${root} .sm-own:is(:hover, :focus-visible) em { display: inline; }
            ${root} .sm-fst { color: var(--sm-mut); }
            ${root} .sm-wc .sm-u .sm-ulink { max-width: 100%; margin-left: -4px; padding: 4px 6px; color: var(--sm-tx); }
            ${root} .sm-crew { display: flex; align-items: center; gap: 5px; font: 600 13px ui-monospace, Menlo, monospace; }
            ${root} .sm-crew .lssw-sim-icon { width: 14px; height: 14px; color: var(--sm-mut); }
            ${root} .sm-crew small { margin-left: -5px; color: var(--sm-mut); font-weight: 400; }
            ${root} .sm-crew.sm-low { color: var(--sm-warning-t); }
            ${root} .sm-chp { display: inline-flex; align-items: center; gap: 5px; margin-right: 6px; padding: 1px 6px; white-space: nowrap; font: 600 12px ui-monospace, Menlo, monospace; }
            ${root} .sm-chp small { font: 500 11px "Noto Sans", system-ui, sans-serif; }
            ${root} .sm-chp.sm-an { background: color-mix(in oklab, #f3d470 35%, transparent); color: var(--sm-tx); }
            ${root} .sm-chp.sm-ok2 { background: color-mix(in oklab, var(--sm-success) 22%, transparent); color: var(--sm-success); }
            @keyframes sm-s5 { 50% { background-color: color-mix(in oklab, #ff0000 38%, transparent); } }
            ${root} .sm-u.sm-s5row { background: color-mix(in oklab, #ff0000 18%, transparent); animation: sm-s5 1.5s ease-in-out 5; }
            ${root} .sm-plan { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-bottom: 1px solid var(--sm-line); background: color-mix(in oklab, var(--sm-info) 14%, transparent); font-size: 12.5px; }
            ${root} .sm-plan b { color: var(--sm-info-t); }
            ${root} .sm-plan .lssw-sim-icon { color: var(--sm-info); }

            /* patients */
            ${root} .sm-mgrp { min-height: 30px; display: flex; align-items: center; gap: 8px; padding: 0 10px; background: var(--sm-b200); border-bottom: 1px solid var(--sm-line); color: var(--sm-mut); font-size: 11.5px; letter-spacing: .05em; text-transform: uppercase; }
            ${root} .sm-manv { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; padding: 8px 10px; border-bottom: 1px solid var(--sm-line); background: color-mix(in oklab, var(--sm-error) 14%, transparent); font-size: 13px; }
            ${root} .sm-manv b { color: color-mix(in oklab, var(--sm-error) 80%, var(--sm-tx)); }
            ${root} .sm-manv .lssw-sim-icon { color: var(--sm-error); }
            ${root} .sm-ph2, ${root} .sm-pr { display: grid; grid-template-columns: 8px minmax(120px, 1.1fr) minmax(140px, 1.3fr) minmax(120px, 1.4fr); align-items: center; border-bottom: 1px solid var(--sm-line); font-family: "IBM Plex Sans", system-ui, sans-serif; }
            ${root} .sm-ph2 { height: 34px; background: var(--sm-b100); font-size: 12.5px; font-weight: 500; }
            ${root} .sm-ph2 > span:nth-child(2) { padding-left: 10px; }
            ${root} .sm-pr { min-height: 46px; font-size: 14px; }
            ${root} .sm-pr > .sm-pst { align-self: stretch; }
            ${root} .sm-pr .sm-nm { padding: 0 10px; font-weight: 600; overflow-wrap: anywhere; }
            ${root} .sm-pr .sm-nm small { display: block; color: var(--sm-mut); font-size: 12px; font-weight: 400; }
            ${root} .sm-pb { position: relative; height: 8px; margin-right: 16px; background: var(--sm-b300); }
            ${root} .sm-pb i { display: block; height: 100%; }
            ${root} .sm-pbl { margin-top: 3px; color: var(--sm-mut); font: 600 11px ui-monospace, Menlo, monospace; }
            ${root} .sm-nd { display: flex; flex-wrap: wrap; gap: 4px; }
            ${root} .sm-nd span { padding: 1px 6px; border: 1px solid var(--sm-error); color: var(--sm-error); font: 600 11px ui-monospace, Menlo, monospace; }
            ${root} .sm-nd span.sm-none { border-color: transparent; color: var(--sm-mut); }
            ${root} .sm-nd span.sm-ok { border-color: transparent; color: var(--sm-success); font: 500 12px "Noto Sans", system-ui, sans-serif; }
            ${root} .sm-pstat { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; padding: 10px 12px 8px; }
            ${root} .sm-ps { display: flex; align-items: baseline; gap: 8px; padding: 6px 10px; background: var(--sm-b200); color: var(--sm-mut); font-size: 12px; }
            ${root} .sm-ps b { color: var(--sm-tx); font: 700 20px ui-monospace, Menlo, monospace; }
            ${root} .sm-ps.sm-r b { color: var(--sm-error); }
            ${root} .sm-ps.sm-y b { color: var(--sm-warning-t); }
            ${root} .sm-ps.sm-g b { color: var(--sm-success); }
            ${root} .sm-psbar { grid-column: 1 / -1; display: flex; height: 6px; background: var(--sm-b300); }
            ${root} .sm-psbar i { display: block; height: 100%; }
            ${root} .sm-pg { width: 100%; display: grid; grid-template-columns: 28px 6px 54px minmax(0, 1fr) minmax(0, 190px); align-items: center; min-height: 38px; border: 0; border-bottom: 1px solid var(--sm-line); background: var(--sm-b200); color: var(--sm-tx); font-size: 13.5px; text-align: start; cursor: pointer; }
            ${root} .sm-pgr { display: flex; align-items: center; gap: 8px; padding-right: 10px; border-bottom: 1px solid var(--sm-line); background: var(--sm-b200); }
            ${root} .sm-pgr > .sm-pg { flex: 1; min-width: 0; border-bottom: 0; }
            ${root} .sm-pgv { flex: none; width: 190px; justify-content: center; }
            ${root} .sm-pgv.sm-off { visibility: hidden; }
            ${root} .sm-pg[aria-expanded="true"] { background: var(--sm-b100); }
            ${root} .sm-pg > .lssw-sim-icon { justify-self: center; color: var(--sm-mut); }
            ${root} .sm-pg .sm-pgs { height: 22px; }
            ${root} .sm-pg b { padding-right: 10px; text-align: right; font: 700 14px ui-monospace, Menlo, monospace; }
            ${root} .sm-pmore { min-height: 28px; display: flex; align-items: center; padding-left: 50px; border-bottom: 1px solid var(--sm-line); color: var(--sm-info-t); font-size: 12px; }
            ${root} .sm-bt { display: grid; gap: 6px; align-content: start; padding: 8px 14px 12px; font-family: "IBM Plex Sans", system-ui, sans-serif; }
            ${root} .sm-btk { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 4px; }
            ${root} .sm-kpi { flex: 1 1 160px; display: flex; align-items: center; gap: 10px; padding: 8px 12px; background: var(--sm-b200); }
            ${root} .sm-kpi b { font: 700 22px ui-monospace, Menlo, monospace; }
            ${root} .sm-kpi span { font-size: 12.5px; line-height: 1.2; }
            ${root} .sm-btr { display: grid; grid-template-columns: minmax(120px, 190px) minmax(80px, 1fr) 80px; align-items: center; gap: 10px; min-height: 28px; font-size: 13.5px; }
            ${root} .sm-btr .sm-pb { margin: 0; }
            ${root} .sm-btr b { text-align: right; font: 600 13px ui-monospace, Menlo, monospace; }

            /* actions */
            ${root} .sm-mx { display: grid; grid-template-columns: 190px minmax(0, 1fr); min-height: 0; }
            ${root} .sm-rail { padding: 8px 0; background: var(--sm-b200); border-right: 1px solid var(--sm-line); overflow: auto; }
            ${root} .sm-rail button { width: 100%; height: 32px; display: flex; align-items: center; justify-content: space-between; padding: 0 12px; border: 0; background: none; color: var(--sm-mut); font-size: 13px; cursor: pointer; text-align: start; }
            ${root} .sm-rail button[aria-pressed="true"] { background: var(--sm-b100); color: var(--sm-tx); box-shadow: inset 3px 0 0 var(--sm-primary); font-weight: 600; }
            ${root} .sm-rail .sm-cnt { background: var(--sm-b300); }
            ${root} .sm-rail .sm-cnt.sm-e { background: var(--sm-badge); color: #fff; }
            ${root} .sm-ml { min-height: 0; overflow: auto; }
            ${root} .sm-mtool { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 8px 10px; border-bottom: 1px solid var(--sm-line); }
            ${root} .sm-mg { min-height: 28px; display: flex; align-items: center; gap: 8px; padding: 0 10px; background: var(--sm-b200); border-bottom: 1px solid var(--sm-line); color: var(--sm-mut); font-size: 11.5px; letter-spacing: .05em; text-transform: uppercase; }
            ${root} .sm-mg .lssw-sim-icon { width: 12px; height: 12px; }
            ${root} .sm-mi { display: grid; grid-template-columns: 34px minmax(0, 1fr) 110px minmax(0, 250px); align-items: center; min-height: 44px; border-bottom: 1px solid var(--sm-line); font-family: "IBM Plex Sans", system-ui, sans-serif; font-size: 13.5px; }
            ${root} .sm-mi > .lssw-sim-icon { justify-self: center; width: 17px; height: 17px; color: var(--sm-mut); }
            ${root} .sm-mi b { font-weight: 600; }
            ${root} .sm-mi small { display: block; color: var(--sm-mut); font-size: 12px; }
            ${root} .sm-mi .sm-st2 { color: var(--sm-mut); font-size: 12px; }
            ${root} .sm-mi .sm-act { padding: 4px 10px 4px 0; text-align: right; }
            ${root} .sm-mi .sm-act .sm-btn { height: auto; min-height: 28px; padding: 4px 10px; white-space: normal; text-align: left; line-height: 1.2; }
            ${root} .sm-mi .sm-act :is(select, .btn-group) { max-width: 100%; }
            ${root} .sm-mi.sm-must { box-shadow: inset 3px 0 0 var(--sm-error); }
            ${root} .sm-mi.sm-must > .lssw-sim-icon { color: var(--sm-error); }
            ${root} .sm-mi.sm-done :is(b, small, .sm-st2) { color: var(--sm-mut); }
            ${root} .sm-mi.sm-done > .lssw-sim-icon { color: var(--sm-success); }
            ${root} .sm-dist { display: inline-flex; flex-wrap: wrap; justify-content: flex-end; gap: 2px; }
            ${root} .sm-dist .sm-btn { height: 24px; padding: 0 8px; font-weight: 500; }
            ${root} .sm-dist .sm-btn[aria-current] { background: var(--sm-primary); color: var(--sm-primary-c); }
            ${root} .sm-ftg.sm-btn[aria-pressed="true"] { background: var(--sm-primary); color: var(--sm-primary-c); }
            ${root} .sm-ftg.sm-tlink[aria-pressed="true"] { color: var(--sm-tx); }
            ${root} .sm-mtool .sm-search { flex: 1 1 220px; }

            /* log */
            ${root} .sm-docpane { grid-row: 1 / -1; display: grid; grid-template-rows: minmax(0, 1fr) auto; min-height: 0; }
            ${root} .sm-doc { display: grid; gap: 10px; align-content: start; padding: 16px 40px; min-height: 0; overflow: auto; }
            ${root} .sm-msg { padding: 10px 14px; background: var(--sm-b200); border-left: 3px solid var(--sm-info); overflow-wrap: anywhere; }
            ${root} .sm-msg.sm-me { border-left-color: var(--sm-warning); }
            ${root} .sm-msg .sm-h { display: flex; justify-content: space-between; gap: 10px; margin-bottom: 3px; color: var(--sm-mut); font-size: 12px; }
            ${root} .sm-msg .sm-h a.sm-ulink { max-width: 260px; margin-left: -4px; color: var(--sm-tx); font-weight: 700; }
            ${root} .sm-mr2 { display: inline-flex; align-items: center; gap: 10px; }
            ${root} .sm-btn.sm-rep { height: 22px; padding: 0 8px; font-size: 11.5px; font-weight: 500; opacity: 0; }
            ${root} .sm-msg:is(:hover, :focus-within) .sm-rep { opacity: 1; }
            ${root} .sm-msg:hover { box-shadow: inset 0 0 0 1px var(--sm-line); }
            ${root} .sm-compose { display: grid; gap: 6px; margin: 8px 40px 16px; }
            ${root} .sm-ta { width: 100%; min-height: 70px; padding: 8px 10px; border: 1px solid var(--sm-field); border-radius: 0; background: var(--sm-b100); color: var(--sm-tx); font: 13px/1.4 "Noto Sans", system-ui, sans-serif; resize: vertical; }
            ${root} .sm-ta.sm-ally { border-color: var(--sm-success); box-shadow: inset 3px 0 0 var(--sm-success); }
            ${root} .sm-cr { display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; gap: 10px; color: var(--sm-mut); font-size: 12px; }
            ${root} .sm-tgl { display: inline-flex; align-items: center; gap: 8px; min-height: 24px; margin-right: auto; padding: 3px 0; border: 0; background: none; color: var(--sm-tx); font-size: 13px; cursor: pointer; }
            ${root} .sm-sw2 { position: relative; width: 34px; height: 18px; flex: none; border-radius: 9px; background: var(--sm-b300); box-shadow: inset 0 0 0 1px var(--sm-field); }
            ${root} .sm-sw2::after { content: ""; position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%; background: var(--sm-mut); }
            ${root} .sm-tgl[aria-checked="true"] .sm-sw2 { background: var(--sm-success); box-shadow: none; }
            ${root} .sm-tgl[aria-checked="true"] .sm-sw2::after { left: 18px; background: var(--sm-success-c); }
            ${root} .sm-tgl[aria-checked="true"] > .lssw-sim-icon { color: var(--sm-success); }
            ${root} .sm-tplm { margin-bottom: 6px; border: 1px solid var(--sm-field); background: var(--sm-b200); box-shadow: 0 8px 24px #0005; }
            ${root} .sm-tplh { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; padding: 8px 12px; border-bottom: 1px solid var(--sm-line); color: var(--sm-mut); font-size: 12px; }
            ${root} .sm-tplh b { color: var(--sm-tx); font-size: 13px; }
            ${root} .sm-tpli { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; border-bottom: 1px solid var(--sm-line); }
            ${root} .sm-tpli > button:first-child { display: grid; grid-template-columns: 130px minmax(0, 1fr); gap: 2px 12px; padding: 7px 12px; border: 0; background: none; color: var(--sm-tx); font-size: 13px; text-align: start; cursor: pointer; }
            ${root} .sm-tpli > button:first-child:is(:hover, :focus-visible) { background: color-mix(in oklab, var(--sm-primary) 16%, transparent); }
            ${root} .sm-tpli b { overflow-wrap: anywhere; }
            ${root} .sm-tpli code { color: var(--sm-mut); background: none; padding: 0; font: 12px ui-monospace, Menlo, monospace; overflow-wrap: anywhere; white-space: normal; }
            ${root} .sm-tpli small { grid-column: 2; display: none; color: var(--sm-tx); font-size: 12px; overflow-wrap: anywhere; }
            /* As in the mockup, the filled-in preview shows for the template under the pointer or the keyboard. */
            ${root} .sm-tpli > button:first-child:is(:hover, :focus-visible) small { display: block; }
            ${root} .sm-tpli .sm-x { width: 36px; color: var(--sm-mut); }
            ${root} .sm-tpln { display: grid; grid-template-columns: 130px minmax(0, 1fr) auto; gap: 6px; padding: 8px 12px; }
            ${root} .sm-tpln input { min-width: 0; height: 28px; padding: 0 8px; border: 1px solid var(--sm-field); background: var(--sm-b100); color: var(--sm-tx); font: 12px "Noto Sans", system-ui, sans-serif; }
            ${root} .sm-tplv { padding: 0 12px 8px; color: var(--sm-mut); font-size: 11.5px; }
            ${root} .sm-tplv code { color: var(--sm-tx); background: none; padding: 0; font: 11.5px ui-monospace, Menlo, monospace; }

            @media (prefers-reduced-motion: reduce) {
                ${root} .sm-aura[data-live], ${root} .sm-aura[data-live]::before, ${root} .sm-aura[data-live]::after,
                ${root} .sm-tab[data-alarm] > :is(.lssw-sim-icon, .sm-lb), ${root} .sm-u.sm-s5row,
                ${root} .sm-note, ${root} .sm-sk { animation: none; }
                ${root} .sm-note[data-run]::after { display: none; }
                ${root} .sm-spin { animation: none; border-top-color: color-mix(in oklab, var(--sm-tx) 15%, transparent); }
            }
            /* Under 1200 px: a narrower column, icon-only navigation and tabs. */
            @container sim-window (max-width: 1199px) {
                ${root} .sm-bd { grid-template-columns: 320px minmax(0, 1fr); }
                ${root} :is(.sm-top .sm-tb, .sm-rz, .sm-tab) .sm-lb { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
                ${root} .sm-tab { gap: 6px; padding: 0 12px; }
                ${root} .sm-pw { padding: 0 12px; }
                ${root} .sm-doc { padding: 12px 16px; }
                ${root} .sm-compose { margin: 8px 16px 12px; }
                ${root} .sm-fld .sm-l { width: auto; }
                ${root} .sm-actbar { flex-wrap: wrap; }
                /* The missing list shrinks first, so the label, the list and the main buttons share the first row. */
                ${root} .sm-actbar .sm-vg { flex: 1 1 120px; }
                ${root} .sm-mi { grid-template-columns: 34px minmax(0, 1fr) 90px minmax(0, 200px); }
                ${root} .sm-mx { grid-template-columns: 150px minmax(0, 1fr); }
            }
            /* Under 1000 px: the column becomes an icon rail that opens as a drawer. */
            @container sim-window (max-width: 999px) {
                ${root} .sm-bd { grid-template-columns: 48px minmax(0, 1fr); }
                ${root} .sm-left { overflow: visible; }
                ${root} .sm-left > :not(.sm-lrail) { display: none; }
                ${root} .sm-left[data-open] > :not(.sm-lrail) { display: block; }
                ${root} .sm-left[data-open] > .sm-drawer { position: absolute; inset: 0 auto 0 48px; z-index: 5; width: min(360px, 80vw); overflow: auto; background: var(--sm-b200); border-right: 4px solid var(--sm-b300); box-shadow: 8px 0 24px #0005; }
                ${root} .sm-lrail { display: flex; flex-direction: column; align-items: center; gap: 4px; height: 100%; padding: 8px 0; }
                ${root} .sm-lrail button { position: relative; width: 36px; height: 36px; display: grid; place-items: center; border: 0; background: transparent; color: var(--sm-mut); cursor: pointer; }
                ${root} .sm-lrail button .lssw-sim-icon { width: 18px; height: 18px; }
                ${root} .sm-lrail button:hover { background: var(--sm-b100); color: var(--sm-tx); }
                ${root} .sm-lrail button[data-r] { color: var(--sm-error); }
                ${root} .sm-lrail b { width: 20px; height: 20px; display: grid; place-items: center; border: 1.5px solid currentColor; font: 700 12px system-ui; }
                ${root} .sm-lrail em { position: absolute; right: 1px; top: 1px; padding: 0 3px; background: var(--sm-badge); color: #fff; font: 700 10px/14px system-ui; font-style: normal; }
                ${root} .sm-lrail em:empty { display: none; }
                ${root} .sm-gen .sm-ulink { display: none; }
                ${root} .sm-wc .sm-gh, ${root} .sm-wc .sm-u { grid-template-columns: 50px 34px minmax(120px, 1fr) minmax(100px, 1fr) 70px minmax(150px, 1fr) 44px; }
                ${root} .sm-mx { grid-template-columns: minmax(0, 1fr); }
                ${root} .sm-rail { display: flex; flex-wrap: wrap; padding: 4px; border-right: 0; border-bottom: 1px solid var(--sm-line); }
                ${root} .sm-rail button { width: auto; gap: 6px; }
            }
            /* Under 600 px (a desktop at high zoom): the top bar and the tabs wrap instead of cutting off the state. */
            @container sim-window (max-width: 599px) {
                ${root} .sm-top { flex-wrap: wrap; }
                ${root} .sm-top > :is(.sm-pw, .sm-plan-meta, .sm-meta) { order: 1; flex: 1 1 100%; min-height: 28px; justify-content: flex-start; padding: 0 10px; border-top: 1px solid var(--sm-line); }
                ${root} .sm-state { flex: 1 1 0; min-width: 0; justify-content: center; padding: 0 8px; }
                ${root} .sm-state > :last-child { overflow: hidden; text-overflow: ellipsis; }
                ${root} .sm-top .sm-tb, ${root} .sm-mid { padding: 0 8px; }
                ${root} .sm-tabs { flex-wrap: wrap; }
                ${root} .sm-tab { padding: 0 8px; }
            }
        `;
    }

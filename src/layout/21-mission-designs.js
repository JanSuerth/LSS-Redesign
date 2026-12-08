    // Mission window designs ("skins", issue #132). A design only colours: every window layout reads the same skin
    // tokens, so each layout can wear each design. The player picks the design under Redesign and the layout under
    // Layout; syncStyle names the design in `data-lssw-design` on the body while a styled window shows.
    //
    // Skin tokens (light by default, with a dark set for the game's dark design where it differs):
    //   --sm-b100, --sm-b200, --sm-b300           base, secondary and raised surfaces
    //   --sm-tx, --sm-mut                         text and supporting text
    //   --sm-line, --sm-field                     separators and control borders
    //   --sm-primary, --sm-success, --sm-error, --sm-warning, --sm-info   accents, with
    //   --sm-*-c (text on the accent) and --sm-warning-t, --sm-info-t (accent as text on a surface)
    //   --sm-font                                 the font family; gameFont is the game's own
    //
    // To add a design: add its id to `missionDesigns` (01-core.js), its name under `strings.choices.missionDesign` in
    // every language, and a block below that sets every skin token for body[data-lssw-design="<id>"]. A layout uses
    // only these tokens for colour, so a new design needs no change in any layout, and a new layout none in any design.
    //
    // Layouts (issue #143) are `missionWindows` in 01-core.js: the game's own arrangement (Standard), LSS-Redesign's
    // (Custom, body.lssw-mission) and the SimModus window (body.lssw-sim). A new layout reads its colours from the skin
    // tokens, either directly like the SimModus window, or through the shared --lssw-* tokens they are handed to below.
    /**
     * The skin tokens of every design, for the elements that `design(id)` selects. The mission window and the mission
     * list (issue #146) share them, so a design looks the same in both.
     * @param {(id: string) => string} design
     */
    function missionSkinTokens(design) {
        // The game's own font, from its application stylesheet.
        const gameFont = '"Helvetica Neue", Helvetica, Arial, sans-serif';
        return `
            /* Standard: the game's own colours (its Bootstrap 3 palette and its dark theme, read from the game's
               application stylesheet) and the game's font. Contrast is the game's. */
            ${design('standard')} {
                --sm-b100: #fff; --sm-b200: #f5f5f5; --sm-b300: #e8e8e8;
                --sm-tx: #333; --sm-mut: #777;
                --sm-line: #ddd; --sm-field: #ccc;
                --sm-primary: #337ab7; --sm-primary-c: #fff;
                --sm-warning: #f0ad4e; --sm-warning-c: #fff; --sm-warning-t: #8a6d3b;
                --sm-success: #5cb85c; --sm-success-c: #fff;
                --sm-error: #d9534f; --sm-error-c: #fff;
                --sm-info: #5bc0de; --sm-info-t: #31708f;
                --sm-font: ${gameFont};
            }
            ${design('standard')}${nativeDark} {
                --sm-b100: #505050; --sm-b200: #404040; --sm-b300: #2b2b2b;
                --sm-tx: #fff; --sm-mut: #ddd;
                --sm-line: #3a3a3a; --sm-field: #252525;
                --sm-warning-t: #f0ad4e;
                --sm-error: #e74c3c;
                --sm-info: #3498db; --sm-info-t: #5bc0de;
            }
            /* Custom: LSS-Redesign's own palette (the shared --lssw-* tokens of 02-ui.js) and the game's font. */
            ${design('custom')} {
                --sm-b100: var(--lssw-surface); --sm-b200: var(--lssw-soft); --sm-b300: var(--lssw-raised);
                --sm-tx: var(--lssw-text); --sm-mut: var(--lssw-muted);
                --sm-line: var(--lssw-line); --sm-field: var(--lssw-control-line);
                --sm-primary: var(--lssw-focus); --sm-primary-c: var(--lssw-surface);
                --sm-warning: #f0ad4e; --sm-warning-c: #2b1d00; --sm-warning-t: var(--lssw-pause-text);
                --sm-success: var(--lssw-green); --sm-success-c: var(--lssw-surface);
                --sm-error: var(--lssw-red); --sm-error-c: var(--lssw-surface);
                --sm-info: #5bc0de; --sm-info-t: var(--lssw-link);
                --sm-font: ${gameFont};
            }
            /* SimModus: the SimDispatcher palette and font of the approved mockup (issue #131). */
            ${design('sim')} {
                --sm-b100: oklch(97% .008 260); --sm-b200: oklch(93% .013 260); --sm-b300: oklch(88% .018 260);
                --sm-tx: oklch(25% .038 260); --sm-mut: color-mix(in oklab, var(--sm-tx) 76%, transparent);
                --sm-line: #0000001a; --sm-field: #00000030;
                --sm-primary: oklch(50% .175 260); --sm-primary-c: oklch(97% .006 260);
                --sm-warning: oklch(65% .158 73); --sm-warning-c: oklch(18% .05 73); --sm-warning-t: oklch(46% .12 68);
                --sm-success: oklch(50% .15 145); --sm-success-c: oklch(97% .006 145);
                --sm-error: oklch(50% .205 25); --sm-error-c: oklch(97% .006 25);
                --sm-info: oklch(52% .155 220); --sm-info-t: oklch(40% .155 220);
                --sm-font: "Noto Sans", system-ui, sans-serif;
            }
            ${design('sim')}${nativeDark} {
                --sm-b100: oklch(25.33% .016 252.42); --sm-b200: oklch(23.26% .014 253.1); --sm-b300: oklch(21.15% .012 254.09);
                --sm-tx: oklch(97.807% .029 256.847); --sm-mut: color-mix(in oklab, var(--sm-tx) 64%, transparent);
                --sm-line: #ffffff12; --sm-field: #ffffff33;
                --sm-primary: #2f73a7; --sm-primary-c: oklch(98% .006 260);
                --sm-warning: oklch(82% .189 84.429); --sm-warning-c: oklch(13% .022 73); --sm-warning-t: var(--sm-warning);
                --sm-success: oklch(76% .177 163.223); --sm-success-c: oklch(13% .022 145);
                --sm-error: oklch(70% .191 22.216); --sm-error-c: oklch(0% 0 0);
                --sm-info: oklch(74% .16 232.661); --sm-info-t: var(--sm-info);
            }
        `;
    }

    function missionDesignStyles() {
        const design = id => `body[data-lssw-design="${id}"]`;
        // The game's own arrangement in another design: only colours change, nothing moves.
        const skin = 'body.lssw-mission-skin';
        // Under the container's id, so the skin outranks the game's id and dark theme rules.
        const inside = `${skin} #iframe-inside-container`;
        const accents = { primary: 'primary', success: 'success', danger: 'error', warning: 'warning', info: 'info' };
        return `
            ${missionSkinTokens(design)}
            /* The Custom layout and our own elements are drawn with the shared --lssw-* tokens. Every design but Custom,
               whose skin tokens come from them, hands its skin tokens down to them. */
            body[data-lssw-design]:not([data-lssw-design="custom"]),
            body[data-lssw-design]:not([data-lssw-design="custom"])${nativeDark} {
                --lssw-surface: var(--sm-b100); --lssw-soft: var(--sm-b200); --lssw-raised: var(--sm-b300);
                --lssw-text: var(--sm-tx); --lssw-muted: var(--sm-mut); --lssw-line: var(--sm-field);
                --lssw-focus: var(--sm-primary);
                --lssw-red: var(--sm-error); --lssw-green: var(--sm-success); --lssw-yellow: var(--sm-warning-t);
            }
            body.lssw-mission[data-lssw-design]:not([data-lssw-design="custom"]) {
                background: var(--sm-b200);
                font-family: var(--sm-font);
            }

            /* The game's own arrangement in a design: page, panels, tables, fields, buttons, labels, tabs and alerts take
               the skin tokens. Player colours (AAO buttons) and vehicle status colours stay the game's. */
            ${skin}, ${skin}${nativeDark} {
                background: var(--sm-b200);
                color: var(--sm-tx);
                font-family: var(--sm-font);
            }
            ${inside} :is(.mission_header_info, .panel, .panel-body, .panel-default, .well, .modal-content, .dropdown-menu,
                .list-group-item, .navbar, #mission_general_info, #mission_progress_info),
            ${skin} :is(#container_navbar_alarm, .navbar-fixed-bottom) {
                background: var(--sm-b100);
                border-color: var(--sm-line);
                color: var(--sm-tx);
            }
            ${inside} :is(.panel-heading, .panel-footer, .table > thead > tr > th, .table > thead > tr > td) {
                background: var(--sm-b300);
                background-image: none;
                border-color: var(--sm-line);
                color: var(--sm-tx);
            }
            ${inside} .table > :is(thead, tbody, tfoot) > tr > :is(th, td) { border-color: var(--sm-line); }
            ${inside} .table-striped > tbody > tr:nth-of-type(odd) { background: var(--sm-b200); }
            ${inside} .table-striped > tbody > tr:nth-of-type(even) { background: var(--sm-b100); }
            ${inside} :is(.text-muted, .help-block, small) { color: var(--sm-mut); }
            ${inside} a:not(.btn, .aao_btn, .label, .badge) { color: var(--sm-info-t); }
            ${inside} :is(.form-control, .input-group-addon, select, textarea, input:not([type="checkbox"], [type="radio"])) {
                background: var(--sm-b100);
                border-color: var(--sm-field);
                color: var(--sm-tx);
            }
            ${inside} .form-control::placeholder { color: var(--sm-mut); }
            ${inside} .btn.btn-default:not(.aao_btn) {
                background: var(--sm-b100);
                border-color: var(--sm-field);
                color: var(--sm-tx);
                text-shadow: none;
            }
            ${inside} .btn.btn-default:not(.aao_btn):is(:hover, :focus-visible, .active) { background: var(--sm-b300); }
            ${Object.entries(accents).map(([variant, token]) => `
                ${inside} .btn.btn-${variant}:not(.aao_btn) {
                    background: var(--sm-${token});
                    border-color: var(--sm-${token});
                    color: var(--sm-${token}-c) !important;
                    text-shadow: none;
                }
                ${inside} .btn.btn-${variant}:not(.aao_btn):is(:hover, :focus-visible, .active) {
                    background: color-mix(in oklab, var(--sm-${token}) 85%, #000);
                }
                ${inside} .label-${variant}, ${inside} .progress-bar-${variant} {
                    background-color: var(--sm-${token});
                    color: var(--sm-${token}-c);
                }
                ${inside} .alert-${variant} {
                    background: color-mix(in oklab, var(--sm-${token}) 16%, var(--sm-b100));
                    background-image: none;
                    border-color: var(--sm-${token});
                    color: var(--sm-tx);
                }
            `).join('')}
            ${inside} .btn .badge { background: var(--sm-b100); color: var(--sm-tx); }
            ${inside} .progress { background: var(--sm-b300); }
            ${inside} .nav-tabs { border-color: var(--sm-line); }
            ${inside} :is(.nav-tabs, .nav-pills) > li > a:not(.btn) { border-color: transparent; color: var(--sm-tx); }
            ${inside} :is(.nav-tabs, .nav-pills) > li > a:not(.btn):is(:hover, :focus-visible) { background: var(--sm-b300); }
            ${inside} :is(.nav-tabs, .nav-pills) > li.active > a:not(.btn) {
                background: var(--sm-primary);
                border-color: var(--sm-primary);
                color: var(--sm-primary-c);
            }
            ${inside} :focus-visible { outline: 2px solid var(--sm-primary); outline-offset: 1px; }
        `;
    }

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
    //   --sm-font                                 optional; without it the window keeps the game's font
    //
    // To add a design: add its id to `missionDesigns` (01-core.js), its name under `strings.choices.missionDesign` in
    // every language, and a block below that sets every skin token for body[data-lssw-design="<id>"]. A layout uses
    // only these tokens for colour, so a new design needs no change in any layout, and a new layout none in any design.
    function missionDesignStyles() {
        const design = id => `body[data-lssw-design="${id}"]`;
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
            /* The restyled standard window is drawn with the shared --lssw-* tokens. Every design but Custom, whose
               skin tokens come from them, hands its skin tokens down to them. */
            body.lssw-mission[data-lssw-design]:not([data-lssw-design="custom"]),
            body.lssw-mission[data-lssw-design]:not([data-lssw-design="custom"])${nativeDark} {
                --lssw-surface: var(--sm-b100); --lssw-soft: var(--sm-b200); --lssw-raised: var(--sm-b300);
                --lssw-text: var(--sm-tx); --lssw-muted: var(--sm-mut); --lssw-line: var(--sm-field);
                --lssw-focus: var(--sm-primary);
                --lssw-red: var(--sm-error); --lssw-green: var(--sm-success); --lssw-yellow: var(--sm-warning-t);
                background: var(--sm-b200);
                font-family: var(--sm-font, inherit);
            }
        `;
    }

    // Shared palette: only the game decides the effective theme, including Automatic. `lssw-ui` carries only the
    // tokens, for our own elements (the sidebar, First Responder) while the game's elements keep their look.
    const themeStyles = `
        body.lssw-ui, body.lssw-tone, body.lssw-mission, body.lssw-sim, body.lssw-window, .lssw-settings-dock, .lssw-changelog {
            --lssw-surface: #fff;
            --lssw-soft: #f1f5f9;
            --lssw-raised: #eaf0f6;
            --lssw-control-line: #8494a7;
            --lssw-link: #245782;
            --lssw-success-surface: #e5f2eb;
            --lssw-shadow-color: #182b4414;
            --lssw-text: #202c3c;
            --lssw-muted: #526277;
            --lssw-line: #cdd7e3;
            --lssw-selected: #fff;
            --lssw-focus: #2563a6;
            --lssw-shadow: 0 2px 8px var(--lssw-shadow-color);
            --lssw-red: #b6383f;
            --lssw-yellow: #a56a16;
            --lssw-green: #287358;
            /* Soft tinted toggles: text on each surface meets 4.5:1. */
            --lssw-on-surface: #e3f3ea;
            --lssw-on-text: #1b5e40;
            --lssw-on-line: #b9dfc9;
            --lssw-off-surface: #fbe9ec;
            --lssw-off-text: #9b2c3d;
            --lssw-off-line: #f0c3cb;
            --lssw-pause-surface: #fdf0e1;
            --lssw-pause-text: #8c4d15;
            --lssw-pause-line: #efcfa6;
            --lssw-toggle-icon: brightness(0) opacity(0.85);
            /* The game's bright status colours get a dark rim on light surfaces. */
            --lssw-status-icon: drop-shadow(0 0 0.6px #000d) drop-shadow(0 0 0.6px #000d) drop-shadow(0 0 0.3px #000);
        }
        body.lssw-ui${nativeDark}, body.lssw-tone${nativeDark}, body.lssw-mission${nativeDark}, body.lssw-sim${nativeDark}, body.lssw-window${nativeDark},
        body${nativeDark} :is(.lssw-settings-dock, .lssw-changelog) {
            --lssw-surface: #242c37;
            --lssw-soft: #1c222b;
            --lssw-text: #e9edf3;
            --lssw-muted: #bec9d8;
            --lssw-line: #465365;
            --lssw-selected: #39475a;
            --lssw-focus: #93c5fd;
            --lssw-shadow-color: #0005;
            --lssw-success-surface: #294239;
            --lssw-shadow: 0 2px 8px var(--lssw-shadow-color);
            --lssw-raised: #2e3846;
            --lssw-control-line: #748196;
            --lssw-link: #c4ddff;
            --lssw-red: #f88389;
            --lssw-yellow: #f4c469;
            --lssw-green: #79cba8;
            --lssw-on-surface: #183427;
            --lssw-on-text: #8fdcb4;
            --lssw-on-line: #285a43;
            --lssw-off-surface: #3a1d24;
            --lssw-off-text: #f2a3b0;
            --lssw-off-line: #6a3441;
            --lssw-pause-surface: #3a2a17;
            --lssw-pause-text: #f4c469;
            --lssw-pause-line: #6e5126;
            --lssw-toggle-icon: opacity(0.9);
            --lssw-status-icon: none;
        }
    `;

    // Shared components. Modules create them with the helpers below and add only their placement and sizing.
    const componentStyles = `
        .lssw-button {
            min-block-size: 24px;
            padding: 2px 8px;
            border: 1px solid var(--lssw-control-line);
            border-radius: 6px;
            background: var(--lssw-surface);
            color: var(--lssw-link);
            font: inherit;
            font-weight: 600;
            cursor: pointer;
        }
        .lssw-button:hover { background: var(--lssw-raised); }
        .lssw-disclosure {
            cursor: pointer;
            list-style: none;
        }
        .lssw-disclosure::-webkit-details-marker { display: none; }
        .lssw-disclosure::after {
            content: "";
            flex: 0 0 8px;
            width: 8px;
            height: 8px;
            margin-inline-start: auto;
            border: solid currentColor;
            border-width: 0 2px 2px 0;
            transform: rotate(-45deg);
        }
        :is(details[open] > .lssw-disclosure, .lssw-disclosure[aria-expanded="true"])::after {
            transform: translateY(-2px) rotate(45deg);
        }
        .lssw-disclosure:has(> .lssw-summary-badge)::after { margin-inline-start: 2px; }
        :is(.lssw-button, .lssw-disclosure):focus-visible {
            outline: 2px solid var(--lssw-focus);
            outline-offset: -2px;
        }
        .lssw-summary-badge {
            margin-inline-start: auto;
            padding: 2px 7px;
            border-radius: 999px;
            background: var(--lssw-raised);
            color: var(--lssw-text);
            font: 600 11px/1.35 system-ui, sans-serif;
            font-variant-numeric: tabular-nums;
            white-space: nowrap;
        }
    `;
    const uiStyles = themeStyles + componentStyles;

    /**
     * A secondary action button.
     * @param {string} text
     * @param {string} [className] the module's own class for placement
     */
    function createButton(text, className) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = className ? `lssw-button ${className}` : 'lssw-button';
        button.textContent = text;
        return button;
    }

    /** A count or state next to a heading. */
    function createBadge() {
        const badge = document.createElement('span');
        badge.className = 'lssw-summary-badge';
        return badge;
    }

    /**
     * A details element whose summary carries the shared chevron.
     * @param {string} className
     * @param {boolean} [open]
     */
    function createDisclosure(className, open = true) {
        const details = document.createElement('details');
        details.className = className;
        details.open = open;
        const summary = document.createElement('summary');
        summary.className = 'lssw-disclosure';
        details.append(summary);
        return { details, summary };
    }

    // Spielnavigation und Kartensteuerung verwenden ihre eigenen Button-Stile.
    const gameButton = `:is(
        body.lssw-tone.lssw-game-buttons :where(#missions_outer, #buildings_outer, #chat_outer, #radio_outer),
        body.lssw-mission.lssw-game-buttons :where(#iframe-inside-container, .mission_header_info, #col_left, #col_right, #container_navbar_alarm),
        body.lssw-window.lssw-game-buttons :where(#iframe-inside-container)
    ) .btn`;
    const filledButton = `${gameButton}:is(.btn-default, .btn-primary, .btn-success, .btn-info, .btn-warning, .btn-danger)`;
    // White text on the game's grey status label is below 4.5:1; this grey keeps it readable.
    const labelDefault = '#5b6472';
    const buttonColors = {
        primary: ['#245782', '#1b456b'],
        success: ['#236b50', '#19543e'],
        info: ['#1b6075', '#144c5d'],
        warning: ['#8c4d15', '#6e3c11'],
        danger: ['#a33346', '#832638'],
    };
    const buttonStyles = `
        ${gameButton}:not(.btn-group .btn, .btn-group-vertical .btn, .input-group .btn) {
            border-radius: 7px;
        }
        ${gameButton}.btn-default {
            --lssw-btn-bg: var(--lssw-surface);
            --lssw-btn-hover: var(--lssw-raised);
            --lssw-btn-fg: var(--lssw-text);
            --lssw-btn-line: var(--lssw-control-line);
        }
        ${Object.entries(buttonColors).map(([variant, [base, hover]]) => `
            ${gameButton}.btn-${variant} {
                --lssw-btn-bg: ${base};
                --lssw-btn-hover: ${hover};
                --lssw-btn-fg: #fff;
                --lssw-btn-line: ${hover};
            }
        `).join('')}
        ${filledButton} {
            background: var(--lssw-btn-bg);
            border-color: var(--lssw-btn-line);
            color: var(--lssw-btn-fg);
            text-shadow: none;
        }
        ${filledButton}:not(:disabled, .disabled, [aria-disabled="true"]):is(:hover, :focus-visible, :active, .active, [aria-pressed="true"], .open > .dropdown-toggle) {
            background: var(--lssw-btn-hover);
            border-color: var(--lssw-btn-line);
            color: var(--lssw-btn-fg);
        }
        ${gameButton}.btn-link { color: var(--lssw-link); }
        ${gameButton}:focus-visible {
            outline: 2px solid currentColor;
            outline-offset: -3px;
        }
    `;

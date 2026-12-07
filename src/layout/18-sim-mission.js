
    // SimModus mission window (issue #131). It runs instead of the restyled window, never next to it, so the two
    // layouts never move the same native nodes. Step 1 only provides the switch: the game's original window stays
    // in place, with a notice and a way back. styleMissionWindow() runs before the translations part, so this part
    // uses function declarations and its own texts, never `strings`. The notice belongs to our interface and
    // follows the player's interface language.
    function simMissionTexts() {
        const english = {
            notice: 'Sim mode preview: the new mission window is still being built. Until then, this is the game’s original window.',
            back: 'Back to the standard mission window',
        };
        return {
            de: {
                notice: 'SimModus-Vorschau: Das neue Einsatzfenster entsteht gerade. Bis dahin siehst du hier das Originalfenster des Spiels.',
                back: 'Zurück zum Standard-Einsatzfenster',
            },
            en: english,
            nl: {
                notice: 'Voorbeeld SimModus: het nieuwe inzetvenster wordt nog gebouwd. Tot die tijd zie je hier het originele venster van het spel.',
                back: 'Terug naar het standaard inzetvenster',
            },
        }[language] ?? english;
    }

    /** Styles of the SimModus window, added once with the mission styles and scoped to body.lssw-sim. */
    function simMissionStyles() {
        return `
            body.lssw-sim { color-scheme: light; }
            body.lssw-sim${nativeDark} { color-scheme: dark; }
            body.lssw-sim .lssw-sim-notice {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 8px 12px;
                margin: 8px;
                padding: 8px 12px;
                border: 1px solid var(--lssw-line);
                border-inline-start: 4px solid var(--lssw-focus);
                border-radius: 6px;
                background: var(--lssw-surface);
                color: var(--lssw-text);
                font: 13px/1.4 system-ui, sans-serif;
            }
            body.lssw-sim .lssw-sim-notice > p { flex: 1 1 280px; margin: 0; }
        `;
    }

    /**
     * Mounts the SimModus window and returns its teardown.
     * @param {() => void} leave switches the player back to the standard window
     */
    function mountSimMission(leave) {
        const texts = simMissionTexts();
        const notice = document.createElement('div');
        notice.className = 'lssw-sim-notice';
        notice.lang = language;
        const text = document.createElement('p');
        text.textContent = texts.notice;
        const back = createButton(texts.back);
        back.addEventListener('click', () => {
            const title = document.getElementById('missionH1');
            leave();
            // The notice is gone now. Keep the keyboard in the mission instead of at the page start.
            if (title && !title.hasAttribute('tabindex')) {
                title.tabIndex = -1;
                title.addEventListener('blur', () => title.removeAttribute('tabindex'), { once: true });
            }
            title?.focus({ preventScroll: true });
        });
        notice.append(text, back);
        (document.getElementById('iframe-inside-container') ?? documentBody).prepend(notice);
        return () => notice.remove();
    }

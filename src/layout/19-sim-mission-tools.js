    // Tools of the SimModus mission window (issue #131): the head's mission state, the vehicle suggestion and the
    // reply helpers. Like the window itself they are function declarations with their own texts, because the mission
    // window starts before the later parts run. None of them dispatches: a suggestion only ticks the game's own vehicle
    // checkboxes, and a reply helper only writes into the reply field.
    function simToolTexts() {
        const english = {
            state: { rot: 'Unattended', gelb: 'Needs open', gruen: 'Needs met' },
            number: 'Mission number',
            actions: 'Actions',
            more: 'More game content',
            suggest: 'Suggest',
            suggestTitle: 'Selects free vehicles of the open requirements. Does not dispatch.',
            clear: 'Clear selection',
            picked: (picked, unknown) => [`${picked} ${picked === 1 ? 'vehicle' : 'vehicles'} selected`,
                unknown ? `${unknown} ${unknown === 1 ? 'requirement' : 'requirements'} without a known vehicle type` : ''],
            nothing: 'No open vehicle requirement found.',
            reply: name => `Reply to ${name}`,
            templates: 'Templates',
            save: 'Save as template',
            remove: text => `Delete template “${text}”`,
            empty: 'No templates yet. Type a message and save it as a template.',
        };
        return {
            de: {
                state: { rot: 'Unbearbeitet', gelb: 'Bedarf offen', gruen: 'Bedarf gedeckt' },
                number: 'Einsatznummer',
                actions: 'Maßnahmen',
                more: 'Weitere Inhalte des Spiels',
                suggest: 'Vorschlag',
                suggestTitle: 'Wählt freie Fahrzeuge für den offenen Bedarf aus. Alarmiert nicht.',
                clear: 'Auswahl aufheben',
                picked: (picked, unknown) => [`${picked} ${picked === 1 ? 'Fahrzeug' : 'Fahrzeuge'} ausgewählt`,
                    unknown ? `${unknown} ${unknown === 1 ? 'Anforderung' : 'Anforderungen'} ohne bekannten Fahrzeugtyp` : ''],
                nothing: 'Kein offener Fahrzeugbedarf gefunden.',
                reply: name => `Antwort an ${name}`,
                templates: 'Vorlagen',
                save: 'Als Vorlage speichern',
                remove: text => `Vorlage „${text}“ löschen`,
                empty: 'Noch keine Vorlagen. Schreib eine Nachricht und speichere sie als Vorlage.',
            },
            en: english,
            nl: {
                state: { rot: 'Onverwerkt', gelb: 'Nog niet compleet', gruen: 'Compleet' },
                number: 'Inzetnummer',
                actions: 'Maatregelen',
                more: 'Meer inhoud van het spel',
                suggest: 'Voorstel',
                suggestTitle: 'Selecteert vrije voertuigen voor wat nog nodig is. Alarmeert niet.',
                clear: 'Selectie wissen',
                picked: (picked, unknown) => [`${picked} ${picked === 1 ? 'voertuig' : 'voertuigen'} geselecteerd`,
                    unknown ? `${unknown} ${unknown === 1 ? 'vereiste' : 'vereisten'} zonder bekend voertuigtype` : ''],
                nothing: 'Geen openstaande voertuigbehoefte gevonden.',
                reply: name => `Antwoord aan ${name}`,
                templates: 'Sjablonen',
                save: 'Opslaan als sjabloon',
                remove: text => `Sjabloon „${text}” verwijderen`,
                empty: 'Nog geen sjablonen. Typ een bericht en sla het op als sjabloon.',
            },
        }[language] ?? english;
    }

    /** Valid saved reply templates: up to 20 distinct texts of 1 to 200 characters. */
    function validSimTemplates(value) {
        return Array.isArray(value) && value.length <= 20 && new Set(value).size === value.length
            && value.every(text => typeof text === 'string' && text.trim() === text && text.length > 0 && text.length <= 200);
    }

    function simMissionToolStyles() {
        return `
            body.lssw-sim .lssw-sim-meta {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 4px 10px;
                color: var(--lssw-muted);
            }
            body.lssw-sim .lssw-sim-state {
                padding: 1px 8px;
                border: 1px solid var(--lssw-line);
                border-radius: 999px;
                color: var(--lssw-text);
                font-weight: 600;
            }
            body.lssw-sim .lssw-sim-state[data-state="rot"] { border-color: var(--lssw-off-line); background: var(--lssw-off-surface); color: var(--lssw-off-text); }
            body.lssw-sim .lssw-sim-state[data-state="gelb"] { border-color: var(--lssw-pause-line); background: var(--lssw-pause-surface); color: var(--lssw-pause-text); }
            body.lssw-sim .lssw-sim-state[data-state="gruen"] { border-color: var(--lssw-on-line); background: var(--lssw-on-surface); color: var(--lssw-on-text); }
            body.lssw-sim .lssw-sim-number { font-variant-numeric: tabular-nums; font-weight: 600; color: var(--lssw-text); }
            body.lssw-sim :is(.lssw-sim-state, .lssw-sim-created, .lssw-sim-number):empty { display: none; }
            body.lssw-sim .lssw-sim-tool-row {
                display: flex;
                flex-wrap: wrap;
                align-items: center;
                gap: 6px 8px;
                margin: 0 0 8px;
            }
            body.lssw-sim .lssw-sim-tool-row > [role="status"] { color: var(--lssw-muted); }
            body.lssw-sim .lssw-sim-templates {
                margin: 8px 0;
                padding: 6px 8px;
                border: 1px solid var(--lssw-line);
                border-radius: 6px;
            }
            body.lssw-sim .lssw-sim-templates > h3 {
                margin: 0 0 6px;
                color: var(--lssw-muted);
                font: 600 12px/1.3 system-ui, sans-serif;
            }
            body.lssw-sim .lssw-sim-template-list {
                display: flex;
                flex-wrap: wrap;
                gap: 4px 6px;
                margin: 0 0 6px;
                padding: 0;
                list-style: none;
            }
            body.lssw-sim .lssw-sim-template-list > li { display: inline-flex; }
            body.lssw-sim .lssw-sim-template-list .lssw-button {
                max-width: 32ch;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            body.lssw-sim .lssw-sim-template-list .lssw-button:first-child { border-start-end-radius: 0; border-end-end-radius: 0; }
            body.lssw-sim .lssw-sim-template-list .lssw-button + .lssw-button {
                border-inline-start: 0;
                border-start-start-radius: 0;
                border-end-start-radius: 0;
            }
            body.lssw-sim .lssw-sim-template-empty { margin: 0 0 6px; color: var(--lssw-muted); }
            body.lssw-sim .lssw-sim-reply-to {
                min-block-size: 24px;
                margin-inline-end: 4px;
                padding: 0 6px;
            }
            body.lssw-sim .lssw-sim-more > summary {
                display: flex;
                align-items: center;
                gap: 8px;
                min-height: 30px;
                color: var(--lssw-text);
                font-weight: 600;
            }
        `;
    }

    /** The head's creation time, mission state and number, read from the game's markup. */
    function readSimMissionMeta() {
        const title = document.getElementById('missionH1');
        const created = title?.getAttribute('data-original-title') || title?.getAttribute('title') || '';
        const picture = [...document.querySelectorAll('#mission_general_info img')]
            .find(image => /_(rot|gelb|gruen)\.(?:png|svg|gif)(?:\?.*)?$/u.test(image.getAttribute('src') ?? ''));
        // Graphic sets of their own do not name the state. Then it follows the game's rule: no vehicle yet is red,
        // vehicles with needs still open are yellow, all needs met is green.
        const assigned = [...document.querySelectorAll('#mission_vehicle_driving tbody tr, #mission_vehicle_at_mission tbody tr')]
            .some(row => row.querySelector('td'));
        const missing = document.getElementById('missing_text');
        const open = Boolean(missing && getComputedStyle(missing).display !== 'none' && missing.textContent.trim());
        const state = /_(rot|gelb|gruen)\./u.exec(picture?.getAttribute('src') ?? '')?.[1]
            ?? (document.getElementById('missionH1') ? !assigned ? 'rot' : open ? 'gelb' : 'gruen' : '');
        const number = /^\/missions\/(\d+)/u.exec(location.pathname)?.[1] ?? '';
        return { created: created.trim(), state, stateName: state ? missionStateName(`_${state}.png`, gameTextLanguage()) : '', number };
    }

    /**
     * Ticks the game's checkboxes of free vehicles for the open vehicle requirements, nearest first as the game lists
     * them. Vehicles the player already picked count towards their requirement. Returns what happened.
     * @param {ParentNode} root
     */
    function suggestSimVehicles(root) {
        const source = document.querySelector('#missing_text [data-requirement-type="vehicles"]');
        const entries = source ? parseNativeNeeds(source).filter(Boolean) : [];
        if (!entries.length) return undefined;
        const { typesByLabel, normalize } = missionVehicleTypes();
        // Exact vehicle types that a requirement names one to one, read from the game's vehicle pages. They only
        // propose vehicles; the needs table keeps its own, complete list, as other types may also count there.
        const exact = {
            'www.missionchief.com': [
                [['Patrol car', 'Patrol cars'], [10]],
                [['Police Supervisor / Sheriff', 'Police Supervisors / Sheriffs'], [47]],
            ],
        }[editionHost] ?? [];
        for (const [labels, types] of exact) {
            for (const label of labels) if (!typesByLabel.has(normalize(label))) typesByLabel.set(normalize(label), types);
        }
        const boxes = [...root.querySelectorAll('#mission-form input.vehicle_checkbox[vehicle_type_id]:enabled')]
            .filter(box => box instanceof HTMLInputElement);
        const typeOf = box => Number(box.getAttribute('vehicle_type_id'));
        const counted = new Set();
        let picked = 0;
        let unknown = 0;
        // Requirements with fewer vehicle types first, so a flexible one does not take a vehicle a strict one needs.
        const known = entries.map(entry => ({ ...entry, types: typesByLabel.get(normalize(entry.label)) }));
        unknown = known.filter(entry => !entry.types).length;
        for (const entry of known.filter(entry => entry.types).sort((a, b) => a.types.length - b.types.length)) {
            const fits = box => !counted.has(box) && entry.types.includes(typeOf(box));
            let open = entry.amount;
            for (const box of boxes) {
                if (open <= 0) break;
                if (box.checked && fits(box)) {
                    counted.add(box);
                    open--;
                }
            }
            for (const box of boxes) {
                if (open <= 0) break;
                if (box.checked || !fits(box)) continue;
                counted.add(box);
                // The game's own checkbox handler updates its counters and dispatch buttons.
                box.click();
                if (box.checked) {
                    picked++;
                    open--;
                }
            }
        }
        return { picked, unknown };
    }

    /**
     * Adds the suggestion row to the Vehicles tab and returns its teardown.
     * @param {HTMLElement} panel
     */
    function mountSimSuggestion(panel) {
        const texts = simToolTexts();
        const row = document.createElement('div');
        row.className = 'lssw-sim-tool-row lssw-sim-vehicle-tools';
        const suggest = createButton(texts.suggest, 'lssw-sim-suggest');
        suggest.title = texts.suggestTitle;
        const clear = createButton(texts.clear, 'lssw-sim-clear');
        const status = document.createElement('span');
        status.setAttribute('role', 'status');
        suggest.addEventListener('click', event => {
            // Only the player's own press selects vehicles.
            if (!event.isTrusted) return;
            const result = suggestSimVehicles(panel);
            status.textContent = result ? texts.picked(result.picked, result.unknown).filter(Boolean).join(' · ') : texts.nothing;
        });
        clear.addEventListener('click', event => {
            if (!event.isTrusted) return;
            for (const box of panel.querySelectorAll('#mission-form input.vehicle_checkbox:checked:enabled')) {
                if (box instanceof HTMLInputElement) box.click();
            }
            status.textContent = '';
        });
        row.append(suggest, clear, status);
        panel.prepend(row);
        return () => row.remove();
    }

    /**
     * Adds "@" reply buttons to the game's replies and saved templates to the reply form. Returns the teardown.
     * @param {HTMLElement} panel
     * @param {boolean} storable whether the installer can keep templates
     */
    function mountSimReplyTools(panel, storable) {
        const texts = simToolTexts();
        const field = /** @type {HTMLInputElement | null} */ (document.getElementById('mission_reply_content'));
        if (!field) return () => {};
        const insert = text => {
            const value = field.value.trim();
            field.value = value ? `${value} ${text}` : text;
            field.focus();
            field.setSelectionRange(field.value.length, field.value.length);
            field.dispatchEvent(new Event('input', { bubbles: true }));
        };

        // "@" before each author: starts the reply with the author's name.
        const replies = document.getElementById('mission_replies');
        const addReplyButtons = () => {
            for (const author of replies?.querySelectorAll(':scope > li a[href*="/profile/"]') ?? []) {
                if (author.previousElementSibling?.classList.contains('lssw-sim-reply-to')) continue;
                const name = author.textContent.trim().replace(/:$/u, '');
                if (!name) continue;
                const button = createButton('@', 'lssw-sim-reply-to');
                button.setAttribute('aria-label', texts.reply(name));
                button.title = texts.reply(name);
                button.addEventListener('click', () => {
                    const mention = `@${name}`;
                    if (!field.value.includes(mention)) {
                        field.value = field.value.trim() ? `${mention} ${field.value.trim()}` : `${mention} `;
                    }
                    field.focus();
                    field.setSelectionRange(field.value.length, field.value.length);
                });
                author.before(button);
            }
        };
        addReplyButtons();
        const watcher = replies ? new MutationObserver(addReplyButtons) : undefined;
        watcher?.observe(replies, { childList: true });

        // Templates: one press writes a saved text into the field; sending stays the game's button.
        let box;
        if (storable) {
            box = document.createElement('section');
            box.className = 'lssw-sim-templates';
            const heading = document.createElement('h3');
            heading.textContent = texts.templates;
            const list = document.createElement('ul');
            list.className = 'lssw-sim-template-list';
            const empty = document.createElement('p');
            empty.className = 'lssw-sim-template-empty';
            empty.textContent = texts.empty;
            const save = createButton(texts.save, 'lssw-sim-template-save');
            const read = () => {
                const saved = getSetting(simTemplatesKey, []);
                return validSimTemplates(saved) ? saved : [];
            };
            const render = () => {
                const templates = read();
                list.replaceChildren(...templates.map(text => {
                    const item = document.createElement('li');
                    const use = createButton(text);
                    use.title = text;
                    use.addEventListener('click', () => insert(text));
                    const remove = createButton('×');
                    remove.setAttribute('aria-label', texts.remove(text));
                    remove.title = texts.remove(text);
                    remove.addEventListener('click', () => {
                        setSetting(simTemplatesKey, read().filter(other => other !== text));
                        render();
                        save.focus();
                    });
                    item.append(use, remove);
                    return item;
                }));
                list.hidden = !templates.length;
                empty.hidden = templates.length > 0;
                save.disabled = templates.length >= 20;
            };
            save.addEventListener('click', () => {
                const text = field.value.trim().slice(0, 200);
                const templates = read();
                if (!text || templates.includes(text) || templates.length >= 20) return;
                setSetting(simTemplatesKey, [...templates, text]);
                render();
            });
            render();
            box.append(heading, list, empty, save);
            const form = document.getElementById('new_mission_reply');
            if (form?.parentElement === panel) form.after(box);
            else panel.prepend(box);
            // Another tab may change the templates. A listener cannot be removed, so it stops once the box is gone.
            addValueChangeListener(settingKey(simTemplatesKey), () => { if (box?.isConnected) render(); });
        }
        return () => {
            watcher?.disconnect();
            for (const button of replies?.querySelectorAll('.lssw-sim-reply-to') ?? []) button.remove();
            box?.remove();
        };
    }

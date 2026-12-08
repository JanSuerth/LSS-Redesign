    // Views of the SimModus mission window (issue #131): the mission column and the five tabs. Each view builds its
    // nodes once and updates them from the model on every change, so focus and hover stay where they are while the
    // game's counters tick. Buttons that act hand the press to the game's own control (context.act).

    /** Counts the vehicles en route of the types a requirement can mean. */
    function simPendingFor(model, label) {
        return simAssignedFor(model, label)?.driving ?? 0;
    }

    /** Counts the assigned vehicles of the types a requirement can mean, or undefined for an unknown label. */
    function simAssignedFor(model, label) {
        const { typesByLabel, normalize } = simVehicleTypes();
        const types = typesByLabel.get(normalize(label));
        // Without a known type, the game's own type caption of a vehicle may still name the requirement.
        const matching = types ? model.assigned.filter(vehicle => types.includes(Number(vehicle.typeId)))
            : model.assigned.filter(vehicle => vehicle.type && normalize(vehicle.type) === normalize(label));
        if (!types && !matching.length) return undefined;
        return { driving: matching.filter(vehicle => vehicle.driving).length, present: matching.filter(vehicle => !vehicle.driving).length };
    }

    /**
     * The care needs with what is there: the game names each need with its total and, among the missing
     * requirements, what is still missing. Labels match as words, so "Betreuungshelfer" never takes the missing
     * "Betreuungs- und Verpflegungsausstattung".
     */
    function simCareRows(model) {
        const words = text => text.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
        return model.care.needs.map(need => {
            const key = words(need.label);
            const missing = model.needs.find(entry => {
                const other = words(entry.label);
                return other === key || other.startsWith(key) || key.startsWith(other);
            });
            return { ...need, have: missing ? Math.max(0, need.amount - missing.amount) : need.amount, missing: Boolean(missing) };
        });
    }

    /** A table cell around a button, so the button keeps its role; it takes no box of its own in the grid. */
    function simCell(h, button) {
        return h('div', 'sm-cell', button);
    }

    /** The mission column: mission card, requirements, response, patients, care and the situation on scene. */
    function simMissionColumn(context) {
        const { texts, h, icon, act } = context;
        const node = h('div', 'sm-left');
        node.id = 'lssw-sim-column';
        const drawer = h('div', 'sm-drawer');
        const rail = h('div', 'sm-lrail');
        node.append(rail, drawer);
        const section = (title, extra) => {
            const head = h('div', 'sm-sh', h('h2', '', title), extra);
            const box = h('div', 'sm-sb');
            drawer.append(head, box);
            return { head, box };
        };

        // Mission card.
        const mission = section(texts.mission);
        const pictureBox = h('div', 'sm-ic');
        const picture = h('img');
        picture.alt = '';
        pictureBox.append(picture);
        const title = h('b');
        const subtitle = h('small');
        const expansion = h('span', 'sm-tl');
        const help = h('button', 'sm-help', icon('question'));
        help.title = texts.help;
        help.setAttribute('aria-label', texts.help);
        help.addEventListener('click', act(() => readSimModel().controls.help));
        mission.box.append(h('div', 'sm-title', pictureBox, h('div', '', title, subtitle), help));
        const field = (label, wide) => {
            const value = h('span');
            const box = h('div', `sm-fld${wide ? ' sm-fo' : ''}`, h('span', 'sm-l', label), value);
            return { box, value };
        };
        const place = field(texts.location);
        mission.box.append(place.box);
        const factGrid = h('div', 'sm-row2');
        const alliance = field(texts.alliance);
        const allianceIcon = h('span', 'sm-lk sm-ok-ic', icon('check'));
        alliance.box.append(allianceIcon);
        const patientsField = field(texts.patients);
        const credits = field(texts.credits);
        const missionType = field(texts.missionType);
        const typeLink = h('a');
        missionType.value.append(typeLink);
        mission.box.append(factGrid);
        const origin = field(texts.origin, true);
        const originLink = h('a');
        origin.value.append(originLink);
        origin.box.append(h('span', 'sm-lk', icon('buildings')));
        mission.box.append(origin.box);
        // What the game's mission type list adds: possible patients, optional vehicles, expansions and follow-ups.
        const typePatients = field(texts.possiblePatients, true);
        const typeChances = field(texts.chances, true);
        const typeExpansions = field(texts.expansions, true);
        const typeFollowups = field(texts.followups, true);
        // They are secondary, so they stay folded until the player opens them; the choice holds for the session.
        // The header bar follows SimDispatcher's folding form sections (daisyUI collapse-arrow).
        const typeRows = [typePatients, typeChances, typeExpansions, typeFollowups];
        const typeMore = h('div', 'sm-tmore');
        typeMore.id = 'lssw-sim-type-more';
        const typeToggle = h('button', 'sm-ttoggle', h('span', '', texts.typeMore), h('span', 'sm-ic2'));
        typeToggle.type = 'button';
        typeToggle.setAttribute('aria-controls', typeMore.id);
        let typeOpen = context.session.get('type-more', '0') === '1';
        const showTypeMore = () => {
            typeToggle.setAttribute('aria-expanded', String(typeOpen));
            // As SimDispatcher's folding sections: the arrow on the right points down while closed, up while open.
            typeToggle.lastElementChild.replaceChildren(icon(typeOpen ? 'caret-up' : 'caret-down'));
            typeMore.hidden = !typeOpen;
        };
        typeToggle.addEventListener('click', () => {
            typeOpen = !typeOpen;
            context.session.set('type-more', typeOpen ? '1' : '0');
            showTypeMore();
        });
        showTypeMore();
        for (const row of typeRows) {
            row.box.hidden = true;
            typeMore.append(row.box);
        }
        typeToggle.hidden = true;
        mission.box.append(typeToggle, typeMore);
        const missionLinks = (row, ids, types) => {
            const known = ids.filter(id => types[id]?.name);
            row.box.hidden = !known.length;
            const key = known.join();
            if (row.value.dataset.key === key) return;
            row.value.dataset.key = key;
            row.value.replaceChildren(...known.flatMap((id, index) => {
                const link = h('a', '', types[id].name);
                link.href = `/einsaetze/${id}`;
                return index ? [' · ', link] : [link];
            }));
            row.box.title = known.map(id => types[id].name).join(' · ');
        };

        // Requirements.
        const legend = h('small', '', h('span', 'sm-miss', icon('x-circle'), ` ${texts.missing}`), ' · ',
            h('span', 'sm-pend', icon('clock'), ` ${texts.pending}`), ' · ', h('span', 'sm-ok', icon('check-circle'), ` ${texts.met}`));
        const needs = section(texts.needs, legend);
        const needsTitle = needs.head.firstElementChild;
        needs.head.classList.add('sm-alert');
        const needTable = h('table', 'sm-need');
        const needBody = h('tbody');
        needTable.append(needBody);
        needs.box.append(needTable);

        // Response: with or without lights and siren for the next dispatch.
        const response = section(texts.response, h('small', '', texts.responseHint));
        const siren = h('button', 'sm-sg sm-sig', h('span', 'sm-k', 'S'), h('span', '', texts.siren));
        const noSiren = h('button', 'sm-sg sm-nos', h('span', 'sm-k', '–'), h('span', '', texts.noSiren));
        response.box.append(h('div', 'sm-seg', siren, noSiren));
        // In editions without the game's switch the hidden field is added; the game's server reads it.
        let ownInput;
        const setSiren = wanted => event => {
            if (!event.isTrusted) return;
            const { controls } = readSimModel();
            if (controls.siren) {
                const current = controls.sirenInput?.value !== '0';
                if (current !== wanted) controls.siren.click();
            } else {
                const form = document.getElementById('mission-form');
                if (!wanted && form && !ownInput) {
                    ownInput = h('input');
                    ownInput.type = 'hidden';
                    ownInput.name = 'sonderrechte';
                    ownInput.value = '0';
                    ownInput.dataset.lsswSim = '';
                    form.append(ownInput);
                } else if (wanted) {
                    ownInput?.remove();
                    ownInput = undefined;
                }
            }
            context.refresh();
        };
        // The standard window has no switch for it: leaving SimModus drops the field again.
        context.cleanup.push(() => {
            ownInput?.remove();
            ownInput = undefined;
        });
        siren.addEventListener('click', setSiren(true));
        noSiren.addEventListener('click', setSiren(false));
        context.cleanup.push(() => ownInput?.remove());

        // Patients.
        const toPatients = h('button', 'sm-tlink', texts.toPatients, icon('arrow-right'));
        toPatients.addEventListener('click', () => context.select('patients', true));
        const patients = section(texts.patients, toPatients);
        const patientSummary = h('div', 'sm-psum');
        patients.box.append(patientSummary);

        // Care.
        const careInfo = h('small', '', icon('info'));
        careInfo.title = texts.careInfo;
        const care = section(texts.care, careInfo);
        const careLine = h('div', 'sm-care', icon('hand-heart'));
        const careText = h('span');
        careLine.append(careText);
        const careTable = h('table', 'sm-need');
        const careBody = h('tbody');
        careTable.append(careBody);
        care.box.append(careLine, careTable);

        // Situation on scene.
        const scene = section(texts.scene, h('small', '', texts.sceneHint));
        const supplies = h('div');
        const peopleRow = h('div', 'sm-kv');
        const peopleChips = h('div', 'sm-mini');
        peopleRow.append(h('span', '', texts.personnel), peopleChips);
        scene.box.append(supplies, peopleRow);

        // Under 1000 px the column is a rail of icons with counts; a press opens it as a drawer.
        const railButton = (iconName, label, open) => {
            const count = h('em');
            const button = h('button', '', typeof iconName === 'string' ? icon(iconName) : iconName, count);
            button.title = label;
            button.setAttribute('aria-label', label);
            // The name carries the visible count (WCAG 2.5.3).
            new MutationObserver(() => button.setAttribute('aria-label', button.title.includes(count.textContent ?? '') ? button.title : `${button.title} ${count.textContent}`))
                .observe(count, { childList: true, characterData: true, subtree: true });
            button.addEventListener('click', open ?? (() => toggleDrawer(true)));
            rail.append(button);
            return button;
        };
        const toggleDrawer = open => {
            node.toggleAttribute('data-open', open);
            railToggle.setAttribute('aria-expanded', String(open));
            if (open) drawer.querySelector('button, a[href]')?.focus();
        };
        const railMission = railButton('fire-fill', texts.mission);
        const railNeeds = railButton('list-checks', texts.needs);
        const railSiren = railButton(h('b', '', 'S'), texts.response);
        const railPatients = railButton('users', texts.patients);
        const railCare = railButton('hand-heart', texts.care);
        railButton('drop-fill', texts.scene);
        rail.append(h('span', 'sm-sp'));
        const railToggle = railButton('sidebar-simple', texts.expand, () => toggleDrawer(!node.hasAttribute('data-open')));
        railToggle.setAttribute('aria-controls', node.id);
        railToggle.setAttribute('aria-expanded', 'false');
        node.addEventListener('keydown', event => {
            if (event.key === 'Escape' && node.hasAttribute('data-open')) {
                toggleDrawer(false);
                railToggle.focus();
            }
        });

        const needRow = (row, iconName, tone, label, value, title) => {
            row.className = '';
            const [first, second] = row.cells.length ? row.cells : [row.insertCell(), row.insertCell()];
            first.replaceChildren(h('span', `sm-${tone}`, icon(iconName)), label);
            second.className = `sm-${tone}`;
            simSetText(second, value);
            if (title) row.title = title;
            else row.removeAttribute('title');
        };

        return {
            node,
            update(model) {
                // Mission card.
                if (picture.getAttribute('src') !== model.picture) picture.src = model.picture;
                pictureBox.hidden = !model.picture;
                // As in the mockup, the tile takes the colour of the mission's state.
                pictureBox.dataset.tone = model.state;
                simSetText(title, model.title);
                simSetText(subtitle, model.createdLabel ? `${model.createdLabel}: ${model.created}` : model.created);
                expansion.hidden = !model.overlays;
                simSetText(expansion, model.overlays ? `+ ${texts.expansion}: ${model.overlays.toUpperCase()}` : '');
                if (model.overlays && !expansion.isConnected) subtitle.append(expansion);
                help.hidden = !model.controls.help;
                simSetText(place.value, model.address);
                place.box.hidden = !model.address;
                const facts = model.facts.filter(fact => fact.label && !/^(?:benötigte?|benodigde?|required|vereist)/iu.test(fact.label)
                    && !/start|beginn|begint/iu.test(fact.label) && fact.value !== model.countdown);
                // The mission type and its data in the game's mission type list, which loads after the window.
                const typeKey = simMissionTypeKey(model);
                const types = typeKey ? simMissionTypes(context.refresh) : null;
                const type = types?.[typeKey] ?? types?.[model.typeId] ?? null;
                missionType.box.hidden = !typeKey;
                const variant = typeKey.slice(model.typeId.length);
                simSetText(typeLink, `#${model.typeId}${variant.startsWith('/') ? ` + ${variant.slice(1).toUpperCase()}` : variant}`);
                const helpHref = model.controls.help?.getAttribute('href');
                typeLink.href = helpHref && /^\/einsaetze\/\d+/u.test(helpHref) ? helpHref : `/einsaetze/${model.typeId}`
                    + (model.overlays ? `?additive_overlays=${model.overlays}` : model.overlayIndex ? `?overlay_index=${model.overlayIndex}` : '');
                typeLink.title = texts.openHelp;
                // The game shows no credits in the mission window, except a planned mission's reward among its facts.
                const factor = simCreditFactor();
                credits.box.hidden = !typeKey || facts.some(fact => /credit/iu.test(fact.label)) || (types !== undefined && !Number.isFinite(type?.credits));
                simSetText(credits.value, Number.isFinite(type?.credits) ? `${type.credits.toLocaleString(gameTextLanguage())}${factor ? ` ${factor}` : ''}` : '…');
                credits.box.title = Number.isFinite(type?.credits) ? [texts.creditsTitle, factor && texts.creditsEvent(factor)].filter(Boolean).join(' · ') : texts.loadingType;
                const names = simChanceNames();
                const patientChances = ['nef', 'helicopter', 'patient_other_treatment', 'patient_critical_care']
                    .filter(name => type?.chances[name] && names[name]).map(name => `${names[name]} ${type.chances[name]} %`);
                if (type?.chances.patient_transport) patientChances.push(`${texts.transport} ${type.chances.patient_transport} %`);
                const patientRange = !type?.patients ? '' : type.patientsMin && type.patientsMin < type.patients
                    ? `${type.patientsMin}–${type.patients}` : type.patientsMin ? String(type.patients) : texts.upTo(type.patients);
                const patientText = [patientRange, ...patientChances].filter(Boolean).join(' · ');
                typePatients.box.hidden = !patientText;
                simSetText(typePatients.value, patientText);
                typePatients.box.title = patientText;
                const vehicleText = Object.entries(type?.chances ?? {})
                    .filter(([name]) => !/^(?:nef|helicopter|patient_)/u.test(name) && names[name])
                    .map(([name, chance]) => `${names[name]} ${chance} %`).join(' · ');
                typeChances.box.hidden = !vehicleText;
                simSetText(typeChances.value, vehicleText);
                typeChances.box.title = vehicleText;
                missionLinks(typeExpansions, type?.expansions ?? [], types ?? {});
                missionLinks(typeFollowups, type?.followups ?? [], types ?? {});
                const typeShown = typeRows.filter(row => !row.box.hidden).map(row => row.box.firstElementChild.textContent);
                typeToggle.hidden = !typeShown.length;
                typeToggle.title = typeShown.join(' · ');
                simSync(factGrid, [...facts.map(fact => ({ key: fact.label, ...fact })),
                    { key: 'alliance', box: alliance.box }, { key: 'patients', box: patientsField.box },
                    { key: 'type', box: missionType.box }, { key: 'credits', box: credits.box }],
                item => item.key,
                (item) => item.box ?? h('div', 'sm-fld', h('span', 'sm-l'), h('span')),
                (box, item) => {
                    if (item.box) return;
                    simSetText(box.firstElementChild, item.label);
                    simSetText(box.lastElementChild, item.value);
                    box.title = `${item.label}: ${item.value}`;
                },
                );
                simSetText(alliance.value, model.shared ? texts.sharedValue : texts.notShared);
                allianceIcon.hidden = !model.shared;
                patientsField.box.hidden = !model.patients.length;
                simSetText(patientsField.value, String(model.patients.length));
                const station = model.vehicles.find(vehicle => vehicle.stationId === model.generatingBuilding)?.station;
                origin.box.hidden = !model.generatingBuilding;
                originLink.href = `/buildings/${model.generatingBuilding}`;
                originLink.title = texts.openStation;
                simSetText(originLink, station || `#${model.generatingBuilding}`);

                // Requirements: what the game still lists as missing, and matching vehicles en route.
                const required = model.facts.filter(fact => /^(?:benötigte?|benodigde?|required|vereist)/iu.test(fact.label))
                    .map(fact => ({ label: fact.label.replace(/^(?:benötigte?|benodigde?|required|vereiste?)\s*/iu, ''), amount: readCount(fact.value.split(/\s/u)[0] ?? '') }))
                    .filter(fact => Number.isFinite(fact.amount) && fact.amount > 0);
                // A planned mission lists what it needs, not what is missing: the assigned vehicles count against it.
                const rows = model.needs.length ? model.needs.map(need => ({ ...need, pending: simPendingFor(model, need.label) }))
                    : model.planned ? required.map(need => {
                        const assigned = simAssignedFor(model, need.label);
                        if (!assigned) return { ...need, countText: String(need.amount), pending: 0, unknown: true };
                        const left = Math.max(0, need.amount - assigned.present);
                        return left ? { ...need, amount: left, countText: String(left), pending: assigned.driving }
                            : { label: need.label, ok: true, total: need.amount };
                    }) : [];
                const openNeeds = rows.filter(row => !row.ok);
                // A planned mission needs its vehicles on scene by the start.
                simSetText(needsTitle, model.planned ? `${texts.needs} · ${texts.byStart}` : texts.needs);
                const showNeeds = rows.length > 0 || model.state !== 'r';
                needs.head.hidden = !showNeeds;
                needs.box.hidden = !showNeeds;
                needs.head.classList.toggle('sm-alert', openNeeds.length > 0);
                legend.hidden = !rows.length;
                simSync(needBody, rows.length ? rows : [{ label: texts.allMet, ok: true }], row => row.label, () => h('tr'), (row, need) => {
                    const label = need.label.charAt(0).toLocaleUpperCase() + need.label.slice(1);
                    // Large amounts (water, foam) read better with the game language's grouping.
                    if (/^\d{4,}$/u.test(need.countText ?? '')) need = { ...need, countText: Number(need.countText).toLocaleString(gameTextLanguage()) };
                    if (need.ok) return needRow(row, 'check-circle', 'ok', label, need.total ? `${need.total}/${need.total}` : '✓');
                    if (need.unknown) return needRow(row, 'question', 'mut', label, `${need.countText} ${texts.needed}`);
                    const pending = Math.min(need.pending, need.amount);
                    const tone = pending >= need.amount ? 'pend' : 'miss';
                    // The game lists what is still missing; vehicles en route of a matching type come on top.
                    needRow(row, tone === 'pend' ? 'clock' : 'x-circle', tone, label,
                        pending ? `+${pending} · ${need.countText} ${texts.missing}` : `${need.countText} ${texts.missing}`,
                        `${need.countText} ${texts.missing}${pending ? ` · ${pending} ${texts.pending}` : ''}`);
                });

                // Response.
                const sirenOn = model.controls.sirenInput ? model.controls.sirenInput.value !== '0' : !ownInput;
                siren.setAttribute('aria-pressed', String(sirenOn));
                noSiren.setAttribute('aria-pressed', String(!sirenOn));
                const nativeLabel = simText(document.getElementById('sonderrechte_text'));
                siren.title = nativeLabel || texts.siren;
                railSiren.toggleAttribute('data-r', sirenOn);
                const hasForm = Boolean(document.getElementById('mission-form'));
                response.head.hidden = !hasForm;
                response.box.hidden = !hasForm;
                railSiren.hidden = !hasForm;

                // Patients.
                const total = model.patients.length;
                const running = model.patients.filter(patient => patient.running).length;
                const open = model.patients.filter(patient => patient.needs.length || (!patient.running && patient.tone === 'r')).length;
                patients.head.hidden = !total;
                patients.box.hidden = !total;
                railPatients.hidden = !total;
                simSync(patientSummary, total ? [
                    { key: 'total', text: `${total} ${texts.total}` },
                    { key: 'running', text: `${running} ${texts.inTreatment}` },
                    { key: 'open', text: `${open} ${texts.openNeeds}`, tone: open ? 'sm-r' : '' },
                ] : [], item => item.key, () => h('span'), (chip, item) => {
                    simSetText(chip, item.text);
                    chip.className = item.tone ?? '';
                });
                simSetText(railPatients.querySelector('em'), open ? String(open) : '');
                railPatients.toggleAttribute('data-r', open > 0);

                // Care.
                care.head.hidden = !model.care.shown;
                care.box.hidden = !model.care.shown;
                railCare.hidden = !model.care.shown;
                const firstSentence = model.care.text.split(/\.(?!\d)/u)[0] ?? '';
                const parts = firstSentence.split(/(\d+(?:[.,]\d{3})*)/u);
                const careKey = parts.join('|');
                if (careText.dataset.key !== careKey) {
                    careText.dataset.key = careKey;
                    careText.replaceChildren(...parts.map((part, index) => (index % 2 ? h('b', '', part) : part)));
                }
                const careRows = simCareRows(model);
                const careMissing = careRows.filter(need => need.missing).length;
                simSync(careBody, careRows, need => need.label, () => h('tr'), (row, need) => {
                    needRow(row, need.missing ? 'x-circle' : 'check-circle', need.missing ? 'miss' : 'ok', need.label, `${need.have} / ${need.amount}`);
                });
                simSetText(railCare.querySelector('em'), careMissing ? String(careMissing) : '');
                railCare.toggleAttribute('data-r', careMissing > 0);

                // Situation on scene.
                simSync(supplies, model.supplies, supply => supply.key, () => h('div', '', h('div', 'sm-wl'), h('div', 'sm-wbar')), (box, supply) => {
                    const [line, barBox] = box.children;
                    const label = { water: texts.water, foam: texts.foam, pump: texts.pump }[supply.kind];
                    const number = value => value.toLocaleString(gameTextLanguage());
                    const amounts = supply.need !== undefined ? `${number(supply.have)} / ${number(supply.need)}` : supply.text;
                    const key = `${label}|${amounts}|${supply.missing}`;
                    if (line.dataset.key !== key) {
                        line.dataset.key = key;
                        line.replaceChildren(icon('drop-fill'), label, h('b', '', amounts));
                        if (supply.missing > 0) line.append(h('span', 'sm-miss', `${texts.missing} ${number(supply.missing)}`));
                    }
                    line.title = supply.text;
                    // On scene solid, en route and selected striped; the rest of the bar is what is missing.
                    simSync(barBox, supply.bars, bar => bar.part, () => h('i'), (fill, bar) => {
                        fill.style.width = `${bar.width}%`;
                        fill.className = bar.part === 'at' ? '' : 'sm-p';
                    });
                });
                simSync(peopleChips, model.people, person => person.label, () => h('span'), (chip, person) => {
                    simSetText(chip, `${person.label} ${person.value}`);
                    chip.className = person.tone === 'miss' ? 'sm-miss' : '';
                });
                const hasScene = model.people.length > 0 || model.supplies.length > 0;
                scene.head.hidden = !hasScene;
                scene.box.hidden = !hasScene;
                peopleRow.hidden = !model.people.length;

                const missingCount = openNeeds.length;
                simSetText(railNeeds.querySelector('em'), missingCount ? String(missingCount) : '');
                railNeeds.toggleAttribute('data-r', missingCount > 0);
                railNeeds.title = `${texts.needs}${missingCount ? `: ${missingCount} ${texts.missing}` : ''}`;
                railMission.title = model.title;
            },
        };
    }

    /** The Assigned tab: vehicles at the mission and en route, with requests to speak first. */
    function simAssignedView(context) {
        const { texts, h, icon, act } = context;
        const bar = h('div', 'sm-bar');
        const summary = h('span', 'sm-m');
        const recallAll = h('button', 'sm-btn', icon('arrow-u-up-left'), h('span'));
        recallAll.addEventListener('click', act(() => readSimModel().controls.recallAll[0]));
        bar.append(h('span', 'sm-t', texts.assigned), summary, h('span', 'sm-sp'), recallAll);
        const scroll = h('div', 'sm-scroll');
        const plan = h('div', 'sm-plan', icon('calendar-check'), h('span'));
        const grid = h('div', 'sm-grid sm-wc');
        grid.setAttribute('role', 'table');
        grid.setAttribute('aria-label', texts.assigned);
        const head = h('div', 'sm-gh', h('span'), h('span'), h('span', '', texts.vehicle), h('span', '', texts.station),
            h('span', '', texts.crew), h('span', '', texts.progressCol), h('span'));
        head.setAttribute('role', 'row');
        for (const cell of head.children) cell.setAttribute('role', 'columnheader');
        const rows = h('div');
        const empty = h('p', 'sm-empty', texts.noUnits);
        grid.append(head, rows);
        scroll.append(plan, grid, empty);

        const createRow = item => {
            if (item.group) {
                const label = h('span');
                label.setAttribute('role', 'cell');
                const group = h('div', 'sm-grp', label);
                group.setAttribute('role', 'row');
                return group;
            }
            const row = h('div', 'sm-u');
            row.setAttribute('role', 'row');
            const tile = h('span', 'sm-s');
            const badge = h('span', 'sm-cc');
            const name = h('b');
            const owner = h('span', 'sm-own', icon('user'), h('em'));
            owner.setAttribute('role', 'img');
            owner.tabIndex = 0;
            const type = h('small');
            const nameCell = h('div', 'sm-n', name, type);
            const station = h('div', 'sm-st');
            const crew = h('div', 'sm-crew', icon('users'), h('span'), h('small'));
            const progress = h('div', 'sm-e');
            const recall = h('button', 'sm-x');
            recall.append(icon('arrow-u-up-left'));
            recall.addEventListener('click', act(() => rowsByKey.get(row.dataset.key)?.recall));
            row.append(tile, badge, nameCell, station, crew, progress, simCell(h, recall));
            for (const cell of row.children) cell.setAttribute('role', 'cell');
            row.parts = { tile, name, owner, type, station, crew, progress, recall };
            return row;
        };
        const rowsByKey = new Map();
        const speakButton = key => {
            const button = h('button', 'sm-btn sm-r', icon('chat-circle-dots'), texts.speak);
            button.addEventListener('click', act(() => rowsByKey.get(key)?.link));
            return button;
        };
        const updateRow = (row, item) => {
            if (item.group) return simSetText(row.firstChild, item.group);
            const { tile, name, owner, type, station, crew, progress, recall } = row.parts;
            const vehicle = item.vehicle;
            rowsByKey.set(vehicle.key, vehicle);
            row.dataset.key = vehicle.key;
            row.classList.toggle('sm-s5row', vehicle.fms === '5');
            tile.className = `sm-s ${vehicle.fmsClass}`;
            simSetText(tile, vehicle.fms);
            simSetText(name, vehicle.name);
            if (!vehicle.own && vehicle.owner) {
                name.append(owner);
                owner.title = `${texts.owner}: ${vehicle.owner}`;
                owner.setAttribute('aria-label', `${texts.owner}: ${vehicle.owner}`);
                simSetText(owner.querySelector('em'), vehicle.owner);
            } else owner.remove();
            name.title = vehicle.name;
            simSetText(type, vehicle.type);
            const stationKey = `${vehicle.own}|${vehicle.station}`;
            if (station.dataset.key !== stationKey) {
                station.dataset.key = stationKey;
                if (vehicle.own && vehicle.stationLink) {
                    const link = h('a', 'sm-ulink', vehicle.station);
                    link.href = vehicle.stationLink.getAttribute('href') ?? '#';
                    link.addEventListener('click', event => {
                        event.preventDefault();
                        act(() => rowsByKey.get(vehicle.key)?.stationLink)(event);
                    });
                    station.replaceChildren(link);
                } else station.replaceChildren(h('span', 'sm-fst', vehicle.station));
            }
            station.title = vehicle.stationTitle || vehicle.station;
            crew.hidden = !vehicle.crew;
            // "2/3" as in the mockup: the crew against the type's standard maximum. A crew above it means the player
            // changed this vehicle's maximum, so the standard one is left out.
            const max = simCrewMax(vehicle.typeId);
            const known = max !== undefined && max > 0 && Number(vehicle.crew) <= max;
            simSetText(crew.children[1], vehicle.crew);
            simSetText(crew.lastElementChild, known ? `/${max}` : '');
            crew.classList.toggle('sm-low', known && Number(vehicle.crew) < max);
            crew.title = known ? texts.crewOf(vehicle.crew, max) : `${texts.crew} ${vehicle.crew}`;
            // On a planned mission, whether the vehicle arrives before the start decides whether it counts.
            const eta = simSeconds(vehicle.eta);
            const intime = item.startIn !== undefined && eta !== undefined ? eta <= item.startIn : undefined;
            const progressKey = vehicle.fms === '5' ? 'speak' : vehicle.driving ? `eta|${vehicle.eta}|${intime}` : 'scene';
            if (progress.dataset.key !== progressKey) {
                progress.dataset.key = progressKey;
                if (vehicle.fms === '5') progress.replaceChildren(speakButton(vehicle.key));
                else if (vehicle.driving) {
                    progress.replaceChildren(h('span', 'sm-chp sm-an', h('small', '', texts.arrives), vehicle.eta));
                    if (intime !== undefined) progress.append(h('span', `sm-chp ${intime ? 'sm-intime' : 'sm-late'}`, intime ? texts.beforeStart : texts.afterStart));
                }
                else progress.replaceChildren(texts.onScene);
            }
            recall.hidden = !vehicle.recall;
            recall.title = texts.recall(vehicle.name);
            recall.setAttribute('aria-label', texts.recall(vehicle.name));
        };

        return {
            nodes: [bar, scroll],
            alarm: model => model.assigned.some(vehicle => vehicle.fms === '5'),
            counts(model) {
                const speak = model.assigned.filter(vehicle => vehicle.fms === '5').length;
                return [{ text: model.assigned.length ? String(model.assigned.length) : '' }, { text: speak ? texts.speakCount(speak) : '', tone: 'e', label: texts.speakRequests }];
            },
            update(model) {
                const speak = model.assigned.filter(vehicle => vehicle.fms === '5');
                const scene = model.assigned.filter(vehicle => !vehicle.driving && vehicle.fms !== '5');
                const route = model.assigned.filter(vehicle => vehicle.driving && vehicle.fms !== '5');
                const people = model.assigned.reduce((sum, vehicle) => sum + (Number(vehicle.crew) || 0), 0);
                simSetText(summary, `${route.length} ${texts.enRoute} · ${scene.length + speak.length} ${texts.onScene}${people ? ` · ${people} ${texts.personnelCount}` : ''}`);
                const recallLink = model.controls.recallAll[0];
                recallAll.hidden = !recallLink;
                simSetText(recallAll.lastElementChild, simText(recallLink) || texts.recallAll);
                plan.hidden = !model.planned;
                simSetText(plan.lastElementChild, texts.planned(simStartClock(model) || model.start));
                rowsByKey.clear();
                const items = [
                    ...speak.map(vehicle => ({ key: vehicle.key, vehicle })),
                    ...(scene.length ? [{ key: 'g-scene', group: `${texts.onScene} · ${scene.length}` }] : []),
                    ...scene.map(vehicle => ({ key: vehicle.key, vehicle })),
                    ...(route.length ? [{ key: 'g-route', group: `${texts.travel} · ${route.length}` }] : []),
                    ...route.map(vehicle => ({ key: vehicle.key, vehicle, startIn: model.planned ? simSeconds(model.start) : undefined })),
                ];
                simSync(rows, items, item => (item.group ? item.key : `v-${item.key}`), createRow, updateRow);
                grid.hidden = !model.assigned.length;
                empty.hidden = model.assigned.length > 0;
            },
        };
    }

    /** The Vehicles tab: action bar, dispatch rules, the selection and the free vehicles. */
    function simVehiclesView(context) {
        const { texts, h, icon, act, session } = context;
        const selected = () => readSimModel().vehicles.filter(vehicle => vehicle.checked && !vehicle.disabled);

        // Action bar.
        const bar = h('div', 'sm-bar sm-actbar');
        const count = h('span', 'sm-cnt');
        const after = h('span', 'sm-vg', texts.after, h('span', 'sm-miss'));
        const suggest = h('button', 'sm-btn sm-vs', icon('magic-wand'), texts.suggest);
        suggest.title = texts.suggestTitle;
        const clear = h('button', 'sm-btn sm-sq', icon('eraser'));
        clear.title = texts.clear;
        clear.setAttribute('aria-label', texts.clear);
        const dispatch = h('button', 'sm-btn sm-y', icon('siren'), texts.dispatch);
        const dispatchAura = h('span', 'sm-aura', dispatch);
        const next = h('button', 'sm-btn sm-b sm-sq', icon('arrow-right'));
        next.title = texts.dispatchNext;
        next.setAttribute('aria-label', texts.dispatchNext);
        const share = h('button', 'sm-btn sm-g sm-sq', icon('users-three'));
        share.title = texts.dispatchShare;
        share.setAttribute('aria-label', texts.dispatchShare);
        const separator = h('span', 'sm-vsep');
        // The suggestion is a feature of its own (issue #132); without it the button stays out of the bar.
        bar.append(h('span', 'sm-t', texts.selected), count, after, h('span', 'sm-sp'), ...optionOn('vehicleSuggestion') ? [suggest] : [], clear,
            dispatchAura, next, share);
        dispatch.addEventListener('click', act(() => readSimModel().controls.alarm));
        const keys = simGameKeys();
        simKeyHint(dispatch, keys.dispatch);
        simKeyHint(next, keys.dispatchNext);
        simKeyHint(share, keys.dispatchShare);
        next.addEventListener('click', act(() => readSimModel().controls.alarmNext));
        share.addEventListener('click', act(() => readSimModel().controls.shareNext));
        let removeResponder;
        if (optionOn('firstResponder')) {
            bar.append(separator);
            removeResponder = mountFirstResponder({ host: bar, compact: true });
            if (!removeResponder) separator.remove();
        }
        context.cleanup.push(() => removeResponder?.());

        // Suggestion: ticks the nearest free vehicles of the open requirements. Once the player loaded more vehicles, a
        // second press adds the ones that now fit; with nothing left to add, it unticks the suggestion again. Clear unticks the whole selection.
        suggest.addEventListener('click', event => {
            if (!event.isTrusted) return;
            const model = readSimModel();
            const plan = planSimVehicles(model);
            if (context.picks.size && !plan.picks.length) {
                for (const vehicle of model.vehicles) if (context.picks.has(vehicle.key) && vehicle.checked) vehicle.box.click();
                context.picks.clear();
                context.suggested = false;
            } else {
                for (const { vehicle } of plan.picks) {
                    vehicle.box.click();
                    if (vehicle.box.checked) context.picks.add(vehicle.key);
                }
                context.suggested = true;
            }
            context.refresh();
        });
        clear.addEventListener('click', event => {
            if (!event.isTrusted) return;
            for (const vehicle of selected()) vehicle.box.click();
            context.picks.clear();
            context.suggested = false;
            context.refresh();
        });

        // Dispatch rules.
        const rules = h('div', 'sm-aaop');
        const rulesHead = h('div', 'sm-ah', h('span', 'sm-l', icon('stack'), texts.rules));
        const ruleTabs = h('span');
        ruleTabs.style.display = 'contents';
        const ruleSearch = h('label', 'sm-as', icon('magnifying-glass'));
        const ruleInput = h('input');
        ruleInput.type = 'search';
        ruleInput.placeholder = texts.filterRules;
        ruleInput.setAttribute('aria-label', texts.filterRules);
        ruleSearch.append(ruleInput);
        const collapse = h('button', 'sm-at sm-aao-collapse', icon('caret-up'));
        // Until the game's first availability pass ends, a loading state holds the rules' place.
        // The tabs stand from the start; their counts turn while the game still works them out.
        const rulesLoading = h('span', 'sm-vh');
        rulesLoading.setAttribute('role', 'status');
        rulesHead.append(ruleTabs, ruleSearch, collapse);
        const ruleBox = h('div', 'sm-abx');
        const moreRules = h('button', 'sm-ab1 sm-more', icon('caret-down'), h('span'));
        const ruleSkeleton = h('span', 'sm-skr', h('i', 'sm-sk'));
        ruleSkeleton.setAttribute('aria-hidden', 'true');
        const ruleEmpty = h('span', 'sm-aem');
        rules.append(rulesHead, ruleBox);
        let rulesReady = false;
        const readyTimer = setTimeout(() => {
            rulesReady = true;
            fitted = '';
            context.refresh();
        }, 5000);
        context.cleanup.push(() => clearTimeout(readyTimer));
        let ruleTab = session.get('aao-tab', 'matching');
        let rulesOpen = false;
        let rulesCollapsed = false;
        try { rulesCollapsed = localStorage.getItem('lssw-aao-collapsed') === '1'; } catch {}
        const setCollapsed = value => {
            rulesCollapsed = value;
            ruleBox.hidden = value;
            collapse.replaceChildren(icon(value ? 'caret-down' : 'caret-up'));
            collapse.title = value ? texts.expandRules : texts.collapse;
            collapse.setAttribute('aria-label', collapse.title);
            collapse.setAttribute('aria-expanded', String(!value));
            try { localStorage.setItem('lssw-aao-collapsed', value ? '1' : '0'); } catch {}
        };
        setCollapsed(rulesCollapsed);
        collapse.addEventListener('click', () => setCollapsed(!rulesCollapsed));
        moreRules.addEventListener('click', () => {
            rulesOpen = !rulesOpen;
            context.refresh();
        });
        ruleInput.addEventListener('input', () => context.refresh());
        ruleTabs.addEventListener('click', event => {
            const button = event.target instanceof Element ? event.target.closest('[data-rule-tab]') : null;
            if (!(button instanceof HTMLElement)) return;
            ruleTab = button.dataset.ruleTab;
            session.set('aao-tab', ruleTab);
            context.refresh();
        });
        // One row: the rules that fit, then "N more". The rest stay rendered out of sight for their hotkeys.
        let fitted = '';
        const hideRule = (chip, off) => {
            chip.classList.toggle('sm-off', off);
            chip.tabIndex = off ? -1 : 0;
            if (off) chip.setAttribute('aria-hidden', 'true');
            else chip.removeAttribute('aria-hidden');
        };
        // A hotkey focuses a rule out of sight: it shows until the next change, with its focus ring.
        ruleBox.addEventListener('focusin', event => {
            if (event.target instanceof HTMLElement && event.target.classList.contains('sm-off')) hideRule(event.target, false);
        });
        const fitRules = () => {
            const chips = [...ruleBox.querySelectorAll('[data-aao]')];
            const fold = !rulesOpen && !ruleInput.value.trim() && moreRules.isConnected;
            const width = ruleBox.clientWidth;
            const signature = [width, fold, chips.map(chip => chip.dataset.aao).join()].join('|');
            // While the tab is hidden nothing can be measured; its chips may be rebuilt meanwhile, so fit again later.
            if (!width) {
                fitted = '';
                return;
            }
            if (signature === fitted) return;
            fitted = signature;
            // Until availability arrives every chip waits out of sight, so its hotkey already works.
            if (!rulesReady) {
                for (const chip of chips) hideRule(chip, true);
                return;
            }
            for (const chip of chips) hideRule(chip, false);
            moreRules.hidden = false;
            if (!fold || !chips.length) return;
            const top = chips[0].offsetTop;
            let cut = chips.findIndex(chip => chip.offsetTop > top);
            if (cut < 0) {
                moreRules.hidden = true;
                return;
            }
            // The button's own label counts, so it is set before each measurement.
            for (const chip of chips.slice(cut)) hideRule(chip, true);
            simSetText(moreRules.lastElementChild, texts.more(chips.length - cut));
            while (cut > 1 && moreRules.offsetTop > top) {
                hideRule(chips[--cut], true);
                simSetText(moreRules.lastElementChild, texts.more(chips.length - cut));
            }
        };
        // Chip widths change once the window's fonts arrive.
        document.fonts?.ready.then(() => {
            fitted = '';
            fitRules();
        });
        const ruleWidth = new ResizeObserver(fitRules);
        ruleWidth.observe(ruleBox);
        context.cleanup.push(() => ruleWidth.disconnect());
        const aaoByKey = new Map();
        ruleBox.addEventListener('click', event => {
            const chip = event.target instanceof Element ? event.target.closest('[data-aao]') : null;
            if (!(chip instanceof HTMLElement)) return;
            act(() => aaoByKey.get(chip.dataset.aao)?.button)(event);
        });

        // The selection.
        const scroll = h('div', 'sm-scroll');
        const picked = h('div', 'sm-grid');
        const gaps = h('div', 'sm-grid');

        // Free vehicles.
        const filter = h('div', 'sm-filt', h('span', 'sm-t', texts.available));
        const chips = h('span');
        chips.style.display = 'contents';
        const search = h('label', 'sm-search', icon('magnifying-glass'));
        const searchInput = h('input');
        searchInput.type = 'search';
        searchInput.placeholder = texts.search;
        searchInput.setAttribute('aria-label', texts.search);
        search.append(searchInput);
        filter.append(chips, search);
        const list = h('div', 'sm-grid');
        list.setAttribute('role', 'table');
        list.setAttribute('aria-label', texts.available);
        const listHead = h('div', 'sm-gh', h('span'), h('span', '', texts.vehicle), h('span', '', texts.station), h('span', '', texts.travel), h('span'));
        const listRows = h('div');
        const noVehicles = h('p', 'sm-empty', texts.noVehicles);
        const more = h('div', 'sm-more-v', icon('info'), h('span'));
        const moreButton = h('button', 'sm-btn', icon('arrow-clockwise'), texts.loadMoreVehicles);
        more.append(moreButton);
        moreButton.addEventListener('click', act(() => readSimModel().controls.loadMore));
        simKeyHint(moreButton, simGameKeys().loadMore);
        list.append(listHead, listRows);
        // The status stays outside the busy region, so screen readers announce it.
        scroll.append(rulesLoading, rules, picked, gaps, filter, list, noVehicles, more);
        let vehicleFilter = session.get('vehicle-filter', 'fits');
        chips.addEventListener('click', event => {
            const chip = event.target instanceof Element ? event.target.closest('[data-filter]') : null;
            if (!(chip instanceof HTMLElement)) return;
            vehicleFilter = chip.dataset.filter;
            session.set('vehicle-filter', vehicleFilter);
            context.refresh();
        });
        searchInput.addEventListener('input', () => context.refresh());

        const vehicleByKey = new Map();
        const toggle = event => {
            const row = event.target instanceof Element ? event.target.closest('[data-vehicle]') : null;
            if (!(row instanceof HTMLElement) || !event.target.closest('.sm-x')) return;
            const vehicle = vehicleByKey.get(row.dataset.vehicle);
            if (!vehicle || !event.isTrusted) return;
            vehicle.box.click();
            if (!vehicle.box.checked) context.picks.delete(vehicle.key);
            context.refresh();
        };
        picked.addEventListener('click', toggle);
        listRows.addEventListener('click', toggle);
        const createVehicle = () => {
            const row = h('div', 'sm-u');
            row.setAttribute('role', 'row');
            const tile = h('span', 'sm-s');
            const name = h('b');
            const tag = h('span', 'sm-vtag', texts.suggestionTag);
            const type = h('small');
            const station = h('div', 'sm-st');
            const eta = h('div', 'sm-e', h('b'), h('span'));
            const button = h('button', 'sm-x');
            row.append(tile, h('div', 'sm-n', name, type), station, eta, simCell(h, button));
            for (const cell of row.children) cell.setAttribute('role', 'cell');
            row.parts = { tile, name, tag, type, station, eta, button };
            return row;
        };
        /** @param {any} row @param {any} item */
        const updateVehicle = (row, item) => {
            const { vehicle, mode, fit, need } = item;
            if (!vehicle) {
                row.className = 'sm-grp';
                simSetText(row, need);
                return;
            }
            const { tile, name, tag, type, station, eta, button } = row.parts;
            vehicleByKey.set(vehicle.key, vehicle);
            row.dataset.vehicle = vehicle.key;
            row.className = `sm-u${fit ? ' sm-fit' : ''}${context.picks.has(vehicle.key) ? ' sm-sugg' : ''}`;
            tile.className = `sm-s ${vehicle.fmsClass || `building_list_fms building_list_fms_${vehicle.fms}`}`;
            simSetText(tile, vehicle.fms);
            simSetText(name, vehicle.name);
            name.title = vehicle.name;
            if (context.picks.has(vehicle.key)) name.append(tag);
            else tag.remove();
            simSetText(type, mode === 'picked' && need ? `${vehicle.type} · ${texts.forNeed(need)}` : vehicle.type);
            simSetText(station, vehicle.station);
            station.title = vehicle.station;
            simSetText(eta.firstElementChild, shortTravelTime(vehicle.time) || vehicle.time);
            simSetText(eta.lastElementChild, Number.isFinite(vehicle.distance) ? ` · ${vehicle.distance.toLocaleString(gameTextLanguage())} km` : '');
            const add = mode !== 'picked';
            const iconKey = add ? 'add' : 'rm';
            if (button.dataset.mode !== iconKey) {
                button.dataset.mode = iconKey;
                button.className = `sm-x sm-${iconKey}`;
                button.replaceChildren(icon(add ? 'plus-circle' : 'minus-circle'));
            }
            const label = add ? texts.add(vehicle.name) : texts.remove(vehicle.name);
            button.title = label;
            button.setAttribute('aria-label', label);
            button.disabled = vehicle.disabled;
        };

        return {
            nodes: [bar, scroll],
            counts(model) {
                // As in the mockup: the free vehicles the game loaded; the selection stands in the action bar.
                const free = model.vehicles.filter(vehicle => !vehicle.disabled).length;
                return [{ text: free ? String(free) : '', tone: 'w', label: texts.freeVehicles }];
            },
            update(model) {
                const plan = planSimVehicles(model);
                const chosen = model.vehicles.filter(vehicle => vehicle.checked);
                for (const key of [...context.picks]) if (!chosen.some(vehicle => vehicle.key === key)) context.picks.delete(key);
                simSetText(count, String(chosen.length));
                const missingAfter = plan.open.filter(entry => entry.afterSelection > 0).map(entry => `${entry.afterSelection} ${entry.label}`);
                after.hidden = !model.needs.length;
                simSetText(after.lastElementChild, missingAfter.join(' · ') || texts.nothingMissing);
                after.title = `${texts.after}: ${missingAfter.join(' · ') || texts.nothingMissing}`;
                after.lastElementChild.className = missingAfter.length ? 'sm-miss' : 'sm-ok';
                dispatch.disabled = !chosen.length || !model.controls.alarm;
                dispatchAura.toggleAttribute('data-live', chosen.length > 0);
                next.disabled = !chosen.length;
                next.hidden = !model.controls.alarmNext;
                share.disabled = !chosen.length;
                share.hidden = !model.controls.shareNext;
                suggest.disabled = !model.needs.some(need => need.kind === 'vehicles') && !context.picks.size;
                // With a suggestion standing and more fitting vehicles loaded, the press completes it instead of taking
                // it back. The button looks the same; only its toggle state leaves, so it never claims an undo.
                const completes = context.picks.size > 0 && plan.picks.length > 0;
                if (completes) suggest.removeAttribute('aria-pressed');
                else suggest.setAttribute('aria-pressed', String(context.picks.size > 0));
                clear.disabled = !chosen.length;

                // Dispatch rules.
                rules.hidden = !model.aao.length;
                if (!model.aaoPending && !rulesReady) {
                    rulesReady = true;
                    fitted = '';
                }
                if (rulesReady) rules.removeAttribute('aria-busy');
                else rules.setAttribute('aria-busy', 'true');
                simSetText(rulesLoading, rulesReady ? '' : `${texts.rules}: ${texts.loadingRules}`);
                ruleInput.disabled = !rulesReady;
                aaoByKey.clear();
                for (const rule of model.aao) aaoByKey.set(rule.key, rule);
                const tabsList = [
                    { key: 'matching', label: texts.matching, rules: model.aao.filter(rule => rule.available === 'ok') },
                    ...model.aaoCategories.map(category => ({ key: category.id, label: category.label, rules: model.aao.filter(rule => rule.category === category.id) })),
                    { key: 'all', label: texts.all, rules: model.aao },
                ].filter(tab => tab.key === 'all' || tab.rules.length || tab.key === 'matching');
                if (!tabsList.some(tab => tab.key === ruleTab)) ruleTab = tabsList.some(tab => tab.key === 'matching' && tab.rules.length) ? 'matching' : 'all';
                simSync(ruleTabs, tabsList, tab => tab.key, () => h('button', 'sm-at', h('span'), h('small'), h('i', 'sm-spin')), (button, tab) => {
                    const [label, number, spin] = button.children;
                    button.dataset.ruleTab = tab.key;
                    simSetText(label, tab.label);
                    simSetText(number, String(tab.rules.length));
                    number.hidden = !rulesReady;
                    spin.hidden = rulesReady;
                    button.setAttribute('aria-pressed', String(tab.key === ruleTab));
                });
                const term = ruleInput.value.trim().toLowerCase();
                const shown = (tabsList.find(tab => tab.key === ruleTab)?.rules ?? []).filter(rule => !term || rule.name.toLowerCase().includes(term));
                const items = !rulesReady ? [{ key: 'loading' }, ...model.aao.map(rule => ({ key: rule.key, rule }))]
                    : shown.length ? shown.map(rule => ({ key: rule.key, rule })) : [{ key: 'empty' }];
                if (rulesReady && shown.length && !term) items.push({ key: 'more' });
                simSetText(ruleEmpty, term ? texts.noRulesFound : texts.noMatchingRules);
                simSync(ruleBox, items, item => item.key, item => {
                    if (item.key === 'loading') return ruleSkeleton;
                    if (item.key === 'empty') return ruleEmpty;
                    if (!item.rule) return moreRules;
                    const chip = h('button', 'sm-ab1', h('i', 'sm-dot'), h('span', 'sm-nm'), h('kbd'));
                    chip.dataset.aao = item.key;
                    return chip;
                }, (chip, item) => {
                    if (item.key === 'loading' || item.key === 'empty') return;
                    if (!item.rule) {
                        if (rulesOpen) simSetText(chip.lastElementChild, texts.less);
                        chip.setAttribute('aria-expanded', String(rulesOpen));
                        chip.firstElementChild.replaceWith(icon(rulesOpen ? 'caret-up' : 'caret-down'));
                        return;
                    }
                    const { rule } = item;
                    const [dot, name, key] = chip.children;
                    dot.dataset.a = rule.available;
                    simSetText(name, rule.name);
                    chip.title = rule.name;
                    chip.style.backgroundColor = rule.background;
                    chip.style.color = rule.color;
                    key.hidden = !rule.accesskey;
                    simSetText(key, rule.accesskey.toUpperCase());
                    if (rule.accesskey) chip.setAttribute('accesskey', rule.accesskey);
                    else chip.removeAttribute('accesskey');
                    chip.toggleAttribute('data-na', rule.available === 'no');
                });
                fitRules();

                // The selection, then the gaps the suggestion could not fill.
                const needOf = new Map(plan.picks.map(pick => [pick.vehicle.key, pick.label]));
                vehicleByKey.clear();
                simSync(picked, chosen.map(vehicle => ({ vehicle, mode: 'picked', need: needOf.get(vehicle.key) })), item => item.vehicle.key, createVehicle, updateVehicle);
                const gapItems = context.suggested ? plan.open.filter(entry => entry.afterSelection > 0 && !entry.unknown) : [];
                simSync(gaps, gapItems, entry => entry.label, () => {
                    const row = h('div', 'sm-u sm-gap', h('span', 'sm-s', '–'), h('div', 'sm-n', h('b'), h('small', '', texts.notLoaded)), h('div'), h('div', 'sm-e'), h('div'));
                    const load = h('button', 'sm-btn', icon('arrow-clockwise'), texts.loadMore);
                    load.style.height = '24px';
                    load.addEventListener('click', act(() => readSimModel().controls.loadMore));
                    simKeyHint(load, simGameKeys().loadMore);
                    row.children[3].append(load);
                    return row;
                }, (row, entry) => {
                    simSetText(row.querySelector('b'), `${entry.afterSelection} ${entry.label}`);
                    /** @type {HTMLElement} */ (row.querySelector('.sm-btn')).hidden = !model.controls.loadMore;
                });

                // Free vehicles: the filter chips, grouped by station in the game's distance order.
                const fitTypes = new Set(plan.types.flatMap(entry => entry.types ?? []));
                const chipList = [
                    ...(fitTypes.size ? [{ key: 'fits', label: texts.fits }] : []),
                    { key: 'all', label: model.vehicleTabs.find(tab => tab.key === 'all')?.label || texts.all },
                    ...model.vehicleTabs.filter(tab => tab.key !== 'all' && tab.key !== 'occupied'
                        && model.vehicles.some(vehicle => vehicle.tabs.includes(tab.key))).map(tab => ({ key: tab.key, label: tab.label })),
                ];
                if (!chipList.some(chip => chip.key === vehicleFilter)) vehicleFilter = chipList[0].key;
                simSync(chips, chipList, chip => chip.key, () => h('button', 'sm-chip'), (button, chip) => {
                    button.dataset.filter = chip.key;
                    simSetText(button, chip.label);
                    button.setAttribute('aria-pressed', String(chip.key === vehicleFilter));
                });
                const term2 = searchInput.value.trim().toLowerCase();
                const free = model.vehicles.filter(vehicle => !vehicle.checked
                    && (vehicleFilter === 'all' || (vehicleFilter === 'fits' ? fitTypes.has(vehicle.typeId) : vehicle.tabs.includes(vehicleFilter)))
                    && (!term2 || `${vehicle.name} ${vehicle.type} ${vehicle.station}`.toLowerCase().includes(term2)));
                const rowsList = [];
                let lastStation;
                for (const vehicle of free) {
                    if (vehicle.station !== lastStation) {
                        lastStation = vehicle.station;
                        rowsList.push({ key: `g-${vehicle.stationId || vehicle.station}-${rowsList.length}`, need: `${vehicle.station}${Number.isFinite(vehicle.distance) ? ` · ${vehicle.distance.toLocaleString(gameTextLanguage())} km` : ''}` });
                    }
                    rowsList.push({ key: vehicle.key, vehicle, mode: 'free', fit: fitTypes.has(vehicle.typeId) });
                }
                simSync(listRows, rowsList, item => (item.vehicle ? `v-${item.key}` : item.key), item => (item.vehicle ? createVehicle() : h('div', 'sm-grp')), updateVehicle);
                list.hidden = !free.length;
                noVehicles.hidden = free.length > 0 || !model.vehicles.length;
                filter.hidden = !model.vehicles.length;
                more.hidden = !model.controls.loadMore;
                simSetText(more.children[1], `${texts.limited} · ${texts.loaded(model.vehicles.length)}`);
            },
        };
    }

    /** The Patients tab: patients with treatment and needs, then the affected people and their care. */
    function simPatientsView(context) {
        const { texts, h, icon } = context;
        const bar = h('div', 'sm-bar', h('span', 'sm-t', texts.patientsTitle));
        const summary = h('span', 'sm-m');
        bar.append(summary);
        const scroll = h('div', 'sm-scroll');
        const patientsGroup = h('div', 'sm-mgrp');
        const manv = h('div', 'sm-manv', icon('warning'), h('b'), h('span'));
        manv.lastElementChild.style.color = 'var(--sm-mut)';
        const stats = h('div', 'sm-pstat');
        const modes = h('div', 'sm-filt');
        modes.style.borderTop = '0';
        const grouped = h('button', 'sm-chip', texts.grouped);
        const single = h('button', 'sm-chip', texts.single);
        const search = h('label', 'sm-search', icon('magnifying-glass'));
        const searchInput = h('input');
        searchInput.type = 'search';
        searchInput.placeholder = texts.searchPatient;
        searchInput.setAttribute('aria-label', texts.searchPatient);
        search.append(searchInput);
        search.style.flex = '0 1 220px';
        search.style.marginLeft = 'auto';
        modes.append(grouped, single, search);
        let groupMode = context.session.get('patients-grouped', '');
        grouped.addEventListener('click', () => { groupMode = '1'; context.session.set('patients-grouped', '1'); context.refresh(); });
        single.addEventListener('click', () => { groupMode = '0'; context.session.set('patients-grouped', '0'); context.refresh(); });
        searchInput.addEventListener('input', () => context.refresh());
        const grid = h('div', 'sm-grid');
        const head = h('div', 'sm-ph2', h('span'), h('span', '', texts.name), h('span', '', texts.treatment), h('span', '', texts.weNeed));
        const rows = h('div');
        grid.append(head, rows);
        const affectedGroup = h('div', 'sm-mgrp');
        const care = h('div', 'sm-bt');
        const kpis = h('div', 'sm-btk');
        const careRows = h('div');
        care.append(kpis, careRows);
        scroll.append(patientsGroup, stats, manv, modes, grid, affectedGroup, care);
        const open = new Set();
        rows.addEventListener('click', event => {
            const pick = event.target instanceof Element ? event.target.closest('.sm-pgv') : null;
            if (pick instanceof HTMLElement && event.isTrusted) {
                const model = readSimModel();
                const plan = planSimVehicles(model, JSON.parse(pick.dataset.wanted || '[]'));
                for (const { vehicle } of plan.picks) {
                    vehicle.box.click();
                    if (vehicle.box.checked) context.picks.add(vehicle.key);
                }
                context.suggested = context.picks.size > 0;
                context.select('vehicles', true);
                return;
            }
            const button = event.target instanceof Element ? event.target.closest('.sm-pg') : null;
            if (!(button instanceof HTMLElement)) return;
            const key = button.dataset.group;
            if (open.has(key)) open.delete(key);
            else open.add(key);
            context.refresh();
        });

        // Open: the game names a need or the treatment has not started. Running treatment is green, stopped yellow.
        const waiting = patient => patient.needs.length > 0 || (!patient.running && patient.tone === 'r');
        const tone = patient => (waiting(patient) ? 'var(--sm-error)' : patient.running ? 'var(--sm-success)' : 'var(--sm-warning)');
        const createPatient = item => {
            if (item.group) {
                const button = h('button', 'sm-pg', h('span'), h('span', 'sm-pgs'), h('b'), h('span'), h('span', 'sm-nd'));
                const suggestion = h('button', 'sm-btn sm-pgv', icon('magic-wand'), h('span'));
                suggestion.title = texts.suggestTitle;
                return h('div', 'sm-pgr', button, suggestion);
            }
            if (item.more) return h('div', 'sm-pmore');
            const row = h('div', 'sm-pr', h('span', 'sm-pst'), h('div', 'sm-nm', h('span'), h('small')),
                h('div', '', h('div', 'sm-pb', h('i')), h('div', 'sm-pbl')), h('div', 'sm-nd'));
            return row;
        };
        const needChips = (box, needs) => simSync(box, needs.length ? needs : ['✓'], need => need, need => h('span', need === '✓' ? 'sm-ok' : need === '–' ? 'sm-none' : ''), (chip, need) => simSetText(chip, need === '✓' ? texts.cared : need));
        const updatePatient = (node, item) => {
            if (item.group) {
                const [toggle, suggestion] = node.children;
                const [caret, stripe, amount, label, needs] = toggle.children;
                // "Suggest: 11 NEF" ticks free vehicles for the group's patients, as the Vehicles tab's suggestion does.
                const wanted = item.key.startsWith('w-') ? item.needs.map(need => ({ label: need, amount: item.count })) : [];
                // Kept in place without a need, so the need chips of all groups line up.
                suggestion.classList.toggle('sm-off', !wanted.length);
                suggestion.dataset.wanted = JSON.stringify(wanted);
                simSetText(suggestion.lastElementChild, `${texts.suggest}: ${wanted.map(need => `${need.amount} ${need.label}`).join(' · ')}`);
                toggle.dataset.group = item.key;
                toggle.setAttribute('aria-expanded', String(open.has(item.key)));
                caret.replaceChildren(icon(open.has(item.key) ? 'caret-down' : 'caret-right'));
                stripe.style.background = item.color;
                simSetText(amount, `${item.count}×`);
                simSetText(label, item.label);
                // As in a single row: a waiting group without a named need shows a dash, not "cared for".
                needChips(needs, item.needs.length || !item.key.startsWith('w-') ? item.needs : ['–']);
                return;
            }
            if (item.more) return simSetText(node, texts.moreInGroup(item.more));
            const { patient } = item;
            const [stripe, name, progress, needs] = node.children;
            stripe.style.background = tone(patient);
            simSetText(name.firstElementChild, patient.name);
            simSetText(name.lastElementChild, waiting(patient) ? texts.waiting : patient.running ? texts.inTreatment : texts.stopped);
            name.lastElementChild.title = patient.details;
            const fill = progress.querySelector('i');
            fill.style.width = `${patient.percent}%`;
            fill.style.background = patient.tone === 'g' ? 'var(--sm-success)' : patient.tone === 'y' ? 'var(--sm-warning)' : 'var(--sm-error)';
            simSetText(progress.lastElementChild, `${Math.round(patient.percent)} % · ${patient.running ? texts.running : waiting(patient) ? texts.waiting : texts.stopped}`);
            needChips(needs, patient.needs.length || !waiting(patient) ? patient.needs : ['–']);
        };

        return {
            nodes: [bar, scroll],
            hidden: model => !model.patients.length && !model.care.shown,
            counts(model) {
                const openNeeds = model.patients.filter(patient => patient.needs.length || (!patient.running && patient.tone === 'r')).length;
                return [{ text: openNeeds ? String(openNeeds) : model.patients.length ? String(model.patients.length) : '', tone: openNeeds ? 'e' : '', label: texts.openNeeds }];
            },
            update(model) {
                const { patients } = model;
                const affected = model.care.numbers[0];
                const responders = model.care.numbers[1];
                simSetText(summary, [patients.length ? `${patients.length} ${texts.patients}` : '', model.care.shown ? model.care.text.split(/\.(?!\d)/u)[0] : ''].filter(Boolean).join(' · '));
                patientsGroup.hidden = !patients.length;
                simSetText(patientsGroup, texts.patientsGroup(patients.length));
                // Needs across all patients: "3× Wir benötigen: NEF · 1× RTW".
                const tally = new Map();
                for (const patient of patients) for (const need of patient.needs) tally.set(need, (tally.get(need) ?? 0) + 1);
                const sorted = [...tally].sort((a, b) => b[1] - a[1]);
                manv.hidden = !sorted.length;
                if (sorted.length) {
                    simSetText(manv.children[1], `${sorted[0][1]}× ${texts.weNeed}: ${sorted[0][0]}`);
                    simSetText(manv.children[2], sorted.slice(1).map(([need, amount]) => `· ${amount}× ${need}`).join(' ') || model.patientMissing);
                }
                const many = patients.length > 30;
                const useGroups = groupMode ? groupMode === '1' : many;
                modes.hidden = patients.length < 2;
                grouped.setAttribute('aria-pressed', String(useGroups));
                single.setAttribute('aria-pressed', String(!useGroups));
                stats.hidden = !many;
                if (many) {
                    const waitingCount = patients.filter(waiting).length;
                    const running = patients.filter(patient => !waiting(patient) && patient.running).length;
                    const stopped = patients.length - waitingCount - running;
                    simSync(stats, [
                        { key: 'w', tone: 'r', value: waitingCount, label: texts.openNeeds },
                        { key: 's', tone: 'y', value: stopped, label: `${texts.treatment} ${texts.stopped}` },
                        { key: 'r', tone: 'g', value: running, label: texts.inTreatment },
                        { key: 't', tone: '', value: patients.length, label: texts.total },
                        { key: 'bar' },
                    ], item => item.key, item => (item.key === 'bar' ? h('div', 'sm-psbar', h('i'), h('i'), h('i')) : h('div', `sm-ps${item.tone ? ` sm-${item.tone}` : ''}`, h('b'), h('span'))), (box, item) => {
                        if (item.key === 'bar') {
                            const [a, b, c] = box.children;
                            a.style.cssText = `width:${(waitingCount / patients.length) * 100}%;background:var(--sm-error)`;
                            b.style.cssText = `width:${(stopped / patients.length) * 100}%;background:var(--sm-warning)`;
                            c.style.cssText = `width:${(running / patients.length) * 100}%;background:var(--sm-success)`;
                            return;
                        }
                        simSetText(box.firstElementChild, String(item.value));
                        simSetText(box.lastElementChild, item.label);
                    });
                }
                const term = searchInput.value.trim().toLowerCase();
                const visible = patients.filter(patient => !term || `${patient.name} ${patient.needs.join(' ')}`.toLowerCase().includes(term));
                let items;
                if (useGroups && !term) {
                    const groups = new Map();
                    for (const patient of visible) {
                        const key = waiting(patient) ? `w-${patient.needs.join('+')}` : patient.running ? 'r' : 's';
                        const group = groups.get(key) ?? { key, patients: [], needs: patient.needs, color: tone(patient),
                            label: waiting(patient) ? (patient.needs.length ? texts.waitsFor : texts.waiting) : patient.running ? texts.inTreatment : `${texts.treatment} ${texts.stopped}` };
                        group.patients.push(patient);
                        groups.set(key, group);
                    }
                    items = [];
                    for (const group of groups.values()) {
                        items.push({ ...group, group: true, count: group.patients.length });
                        if (open.has(group.key)) {
                            for (const patient of group.patients.slice(0, 3)) items.push({ key: `p-${patient.key}`, patient });
                            if (group.patients.length > 3) items.push({ key: `m-${group.key}`, more: group.patients.length - 3 });
                        }
                    }
                } else items = visible.map(patient => ({ key: `p-${patient.key}`, patient }));
                head.hidden = !patients.length || (useGroups && !term);
                grid.hidden = !patients.length;
                simSync(rows, items, item => (item.group ? `g-${item.key}` : item.key), createPatient, updatePatient);

                // Affected people.
                affectedGroup.hidden = !model.care.shown;
                care.hidden = !model.care.shown;
                if (model.care.shown) {
                    simSetText(affectedGroup, texts.affectedGroup(affected ?? 0));
                    const values = [
                        { key: 'a', value: affected, label: texts.affected },
                        { key: 'r', value: responders, label: texts.responders },
                        { key: 't', value: (affected ?? 0) + (responders ?? 0), label: texts.toCare },
                    ].filter(item => Number.isFinite(item.value));
                    simSync(kpis, values, item => item.key, () => h('div', 'sm-kpi', h('b'), h('span')), (box, item) => {
                        simSetText(box.firstElementChild, item.value.toLocaleString(gameTextLanguage()));
                        simSetText(box.lastElementChild, item.label);
                    });
                    simSync(careRows, simCareRows(model), need => need.label, () => h('div', 'sm-btr', h('span'), h('div', 'sm-pb', h('i')), h('b')), (row, need) => {
                        simSetText(row.children[0], need.label);
                        const fill = row.children[1].firstElementChild;
                        fill.style.width = `${need.amount ? (need.have / need.amount) * 100 : 100}%`;
                        fill.style.background = need.missing ? 'var(--sm-error)' : 'var(--sm-success)';
                        simSetText(row.children[2], `${need.have} / ${need.amount}`);
                        row.children[2].className = need.missing ? 'sm-miss' : 'sm-ok';
                    });
                }
            },
        };
    }

    /** The Actions tab: every action of the window in one searchable list, by category. */
    function simActionsView(context) {
        const { texts, h, icon, act } = context;
        const box = h('div', 'sm-mx');
        const rail = h('div', 'sm-rail');
        const list = h('div', 'sm-ml');
        const tool = h('div', 'sm-mtool');
        const search = h('label', 'sm-search', icon('magnifying-glass'));
        const searchInput = h('input');
        searchInput.type = 'search';
        searchInput.placeholder = texts.searchActions;
        searchInput.setAttribute('aria-label', texts.searchActions);
        search.append(searchInput);
        // Filters as in the mockup: actions that cannot run now, and actions already done.
        let onlyAvailable = context.session.get('actions-available', '1') === '1';
        let showDone = context.session.get('actions-done', '1') === '1';
        const availableToggle = h('button', 'sm-btn sm-ftg', texts.onlyAvailable);
        const doneToggle = h('button', 'sm-tlink sm-ftg', icon('check'), texts.showDone);
        availableToggle.addEventListener('click', () => {
            onlyAvailable = !onlyAvailable;
            context.session.set('actions-available', onlyAvailable ? '1' : '0');
            context.refresh();
        });
        doneToggle.addEventListener('click', () => {
            showDone = !showDone;
            context.session.set('actions-done', showDone ? '1' : '0');
            context.refresh();
        });
        tool.append(search, availableToggle, doneToggle);
        let distanceOpen = false;
        const items = h('div');
        const empty = h('p', 'sm-empty', texts.noActions);
        list.append(tool, items, empty);
        box.append(rail, list);
        let category = context.session.get('actions', 'all');
        rail.addEventListener('click', event => {
            const button = event.target instanceof Element ? event.target.closest('[data-category]') : null;
            if (!(button instanceof HTMLElement)) return;
            category = button.dataset.category;
            context.session.set('actions', category);
            context.refresh();
        });
        searchInput.addEventListener('input', () => context.refresh());

        const button = (iconName, label, find, tone) => {
            const node = h('button', `sm-btn${tone ? ` sm-${tone}` : ''}`, icon(iconName), label);
            node.addEventListener('click', act(find));
            return node;
        };
        const build = model => {
            const entries = [];
            const add = (group, key, iconName, title, sub, status, control, extra = {}) => entries.push({ group, key, iconName, title, sub, status, control, ...extra });
            for (const vehicle of model.assigned.filter(item => item.fms === '5')) {
                add('open', `speak-${vehicle.key}`, 'chat-circle-dots', `${texts.speakRequest}: ${vehicle.name}`, vehicle.type, texts.since,
                    () => button('chat-circle-dots', texts.speak, () => readSimModel().assigned.find(item => item.key === vehicle.key)?.link, 'r'), { must: true, also: 'speak' });
            }
            for (const [index, link] of model.controls.recallAll.entries()) {
                const label = simText(link);
                add('recall', `recall-${index}`, /driv|anfahrt|abbrech|cancel/iu.test(label + link.getAttribute('href')) ? 'x-circle' : 'arrow-u-up-left', label, '', texts.availableState,
                    () => button('arrow-u-up-left', label, () => readSimModel().controls.recallAll[index]));
            }
            const own = model.assigned.filter(vehicle => vehicle.recall);
            for (const vehicle of own) {
                add('recall', `recall-${vehicle.key}`, 'arrow-u-up-left', texts.recall(vehicle.name), `${vehicle.type} · ${vehicle.station}`, vehicle.driving ? texts.enRoute : texts.onScene,
                    () => button('arrow-u-up-left', texts.recallGroup, () => readSimModel().assigned.find(item => item.key === vehicle.key)?.recall));
            }
            if (model.controls.distance.length) {
                // The current limit and “Change”, which unfolds the game's choices; each choice is one game action.
                const current = model.controls.distance.find(link => link.classList.contains('btn-success') || link.classList.contains('active'));
                add('vehicles', 'distance', 'ruler', texts.maxDistance, texts.distanceHint, simText(current), () => {
                    const box = h('span', 'sm-dist');
                    const change = h('button', 'sm-btn', texts.change);
                    change.setAttribute('aria-expanded', String(distanceOpen));
                    change.addEventListener('click', () => {
                        distanceOpen = !distanceOpen;
                        context.refresh();
                    });
                    if (!distanceOpen) {
                        box.append(change);
                        return box;
                    }
                    for (const [index, link] of model.controls.distance.entries()) {
                        const choice = h('button', 'sm-btn', simText(link));
                        if (link === current) choice.setAttribute('aria-current', 'true');
                        choice.addEventListener('click', act(() => readSimModel().controls.distance[index], () => { distanceOpen = false; }));
                        box.append(choice);
                    }
                    box.append(change);
                    return box;
                }, { refreshKey: `${model.controls.distance.map(link => link.className).join()}|${distanceOpen}` });
            }
            if (model.controls.loadMore) {
                add('vehicles', 'load', 'arrow-clockwise', texts.loadMoreVehicles, texts.loadMoreHint, texts.availableState,
                    () => button('arrow-clockwise', texts.loadMoreVehicles, () => readSimModel().controls.loadMore));
            }
            if (model.controls.share || model.shared) {
                add('alliance', 'share', 'share-network', texts.share, model.shared ? texts.sharedHint : texts.shareHint, model.shared ? texts.done : texts.availableState,
                    () => {
                        const node = button('share-network', model.shared ? texts.shared : texts.share, () => readSimModel().controls.share);
                        node.disabled = model.shared;
                        return node;
                    }, { done: model.shared, refreshKey: String(model.shared) });
            }
            if (model.controls.reload) {
                add('mission', 'reload', 'arrow-clockwise', texts.reload, '', '', () => button('arrow-clockwise', texts.reloadButton, () => readSimModel().controls.reload), { must: true });
            }
            add('mission', 'finish', 'flag-checkered', texts.finish, texts.finishHint, model.controls.finish ? texts.paid : texts.finishNo, () => {
                const node = button('flag-checkered', texts.finish, () => document.getElementById('mission_finish_now_btn'));
                node.append(h('span', 'sm-coin', icon('coins-fill'), texts.coins));
                node.disabled = !model.controls.finish;
                return node;
            }, { refreshKey: String(Boolean(model.controls.finish)), unavailable: !model.controls.finish });
            if (model.controls.help) add('mission', 'help', 'question', texts.help, texts.helpHint, '', () => button('question', texts.openHelp, () => readSimModel().controls.help));
            add('mission', 'standard', 'app-window', texts.standard, texts.standardHint, '', () => {
                const node = h('button', 'sm-btn', icon('app-window'), texts.standard);
                node.addEventListener('click', context.leave);
                return node;
            });
            return entries;
        };
        const groups = [
            ['all', texts.allActions], ['open', texts.open], ['speak', texts.speakRequests], ['recall', texts.recallGroup],
            ['vehicles', texts.vehicleGroup], ['alliance', texts.allianceGroup], ['mission', texts.missionGroup],
        ];
        const groupInfo = {
            open: ['warning-circle', texts.mustDo], recall: ['arrow-u-up-left', texts.oneAction], vehicles: ['truck', texts.forDispatch],
            alliance: ['users-three', ''], mission: ['flag-checkered', ''],
        };
        let lastEntries = [];
        return {
            nodes: [box],
            counts() {
                const open = lastEntries.filter(entry => entry.must).length;
                return [{ text: open ? String(open) : '', tone: 'e', label: texts.open }];
            },
            update(model) {
                const entries = build(model);
                lastEntries = entries;
                const counts = {
                    all: entries.length, open: entries.filter(entry => entry.must).length, speak: entries.filter(entry => entry.also === 'speak').length,
                };
                for (const [key] of groups.slice(3)) counts[key] = entries.filter(entry => entry.group === key).length;
                simSync(rail, groups.filter(([key]) => key === 'all' || counts[key]), ([key]) => key, () => h('button', '', h('span'), h('span', 'sm-cnt')), (node, [key, label]) => {
                    node.dataset.category = key;
                    simSetText(node.firstElementChild, label);
                    simSetText(node.lastElementChild, String(counts[key] ?? 0));
                    node.lastElementChild.className = `sm-cnt${key === 'open' && counts.open ? ' sm-e' : ''}`;
                    node.setAttribute('aria-pressed', String(key === category));
                });
                if (category !== 'all' && !counts[category]) category = 'all';
                const term = searchInput.value.trim().toLowerCase();
                availableToggle.setAttribute('aria-pressed', String(onlyAvailable));
                doneToggle.setAttribute('aria-pressed', String(showDone));
                doneToggle.firstElementChild?.toggleAttribute('hidden', !showDone);
                const visible = entries.filter(entry => (category === 'all' || entry.group === category || entry.also === category)
                    && (!onlyAvailable || !entry.unavailable) && (showDone || !entry.done)
                    && (!term || `${entry.title} ${entry.sub}`.toLowerCase().includes(term)));
                const rows = [];
                for (const [key] of groups.slice(1)) {
                    const inGroup = visible.filter(entry => (key === 'speak' ? false : entry.group === key));
                    if (!inGroup.length) continue;
                    rows.push({ key: `g-${key}`, header: key });
                    rows.push(...inGroup);
                }
                simSync(items, rows, row => row.key, row => {
                    if (row.header) {
                        const [iconName, hint] = groupInfo[row.header] ?? ['list-checks', ''];
                        const label = groups.find(([key]) => key === row.header)?.[1] ?? '';
                        return h('div', 'sm-mg', icon(iconName), hint ? `${label} · ${hint}` : label);
                    }
                    return h('div', 'sm-mi', icon(row.iconName), h('div', '', h('b'), h('small')), h('div', 'sm-st2'), h('div', 'sm-act'));
                }, (node, row) => {
                    if (row.header) return;
                    node.className = `sm-mi${row.must ? ' sm-must' : ''}${row.done ? ' sm-done' : ''}`;
                    const [, textBox, status, action] = node.children;
                    simSetText(textBox.firstElementChild, row.title);
                    simSetText(textBox.lastElementChild, row.sub);
                    textBox.lastElementChild.hidden = !row.sub;
                    simSetText(status, row.status);
                    const actionKey = `${row.key}|${row.refreshKey ?? ''}`;
                    if (action.dataset.key !== actionKey) {
                        action.dataset.key = actionKey;
                        action.replaceChildren(row.control());
                    }
                });
                empty.hidden = rows.length > 0;
            },
        };
    }

    /** The Log tab: replies with mention buttons, the composer with alliance chat and templates. */
    function simLogView(context) {
        const { texts, h, icon } = context;
        const pane = h('div', 'sm-docpane');
        const doc = h('div', 'sm-doc');
        doc.setAttribute('role', 'log');
        doc.setAttribute('aria-label', texts.log);
        const messages = h('div');
        messages.style.display = 'contents';
        const empty = h('p', 'sm-empty');
        doc.append(messages, empty);
        const compose = h('div', 'sm-compose');
        const templatesBox = h('div', 'sm-tplm');
        templatesBox.id = 'lssw-sim-templates';
        templatesBox.hidden = true;
        const area = h('textarea', 'sm-ta');
        area.placeholder = texts.write;
        area.setAttribute('aria-label', texts.write);
        area.rows = 3;
        const row = h('div', 'sm-cr');
        const allianceToggle = h('button', 'sm-tgl', h('span', 'sm-sw2'), icon('chats-circle'), texts.allianceChat);
        allianceToggle.setAttribute('role', 'switch');
        const templatesButton = h('button', 'sm-btn', icon('note'), texts.templates, h('span'));
        templatesButton.setAttribute('aria-expanded', 'false');
        templatesButton.setAttribute('aria-controls', templatesBox.id);
        const sendKey = h('span', '', texts.sendKey);
        const send = h('button', 'sm-btn sm-b', icon('paper-plane-tilt'), h('span'));
        const sendAura = h('span', 'sm-aura', send);
        // Reply templates are a feature of their own (issue #132); without them the composer has no templates button.
        row.append(allianceToggle, ...optionOn('replyTemplates') ? [templatesButton] : [], sendKey, sendAura);
        compose.append(templatesBox, area, row);
        pane.append(doc, compose);

        const field = () => /** @type {HTMLInputElement | null} */ (document.getElementById('mission_reply_content'));
        // The composer mirrors the game's reply field, so the game's own form sends exactly what the player wrote.
        area.addEventListener('input', () => {
            const native = field();
            if (native) native.value = area.value.replace(/\s*\n\s*/gu, ' ');
        });
        const insert = text => {
            const value = area.value.trim();
            area.value = value ? `${value} ${text}` : text;
            area.dispatchEvent(new Event('input'));
            area.focus();
            area.setSelectionRange(area.value.length, area.value.length);
        };
        const submit = event => {
            if (!event.isTrusted) return;
            const native = field();
            const model = readSimModel();
            if (!native || !model.controls.replySubmit || !area.value.trim()) return;
            native.value = area.value.replace(/\s*\n\s*/gu, ' ').trim();
            model.controls.replySubmit.click();
            area.value = '';
            context.refresh();
        };
        send.addEventListener('click', submit);
        area.addEventListener('keydown', event => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                event.preventDefault();
                submit(event);
            }
        });
        allianceToggle.addEventListener('click', context.act(() => readSimModel().controls.replyAlliance));
        messages.addEventListener('click', event => {
            const button = event.target instanceof Element ? event.target.closest('.sm-rep') : null;
            if (!(button instanceof HTMLElement)) return;
            const mention = `@${button.dataset.name}`;
            if (!area.value.includes(mention)) area.value = area.value.trim() ? `${mention} ${area.value.trim()}` : `${mention} `;
            area.dispatchEvent(new Event('input'));
            area.focus();
            area.setSelectionRange(area.value.length, area.value.length);
        });

        // Templates: names and texts with variables, kept per game address. A press only fills the composer.
        const storable = missionLayoutSetting;
        const readTemplates = () => {
            const saved = storable ? getSetting(simTemplatesKey, null) : null;
            // Nothing saved, or an empty list as the installer stores it by default, starts with the examples.
            return validSimTemplates(saved) && saved.length ? saved : texts.defaultTemplates;
        };
        let editing = false;
        const head = h('div', 'sm-tplh', h('b', '', texts.templates), h('span', '', texts.templatesHint));
        const edit = h('button', 'sm-tlink');
        edit.style.marginLeft = 'auto';
        head.append(edit);
        const templateList = h('div');
        const form = h('div', 'sm-tpln');
        const nameInput = h('input');
        nameInput.placeholder = texts.templateName;
        nameInput.setAttribute('aria-label', texts.templateName);
        nameInput.maxLength = 60;
        const textInput = h('input');
        textInput.placeholder = texts.templateText;
        textInput.setAttribute('aria-label', texts.templateText);
        textInput.maxLength = 500;
        const save = h('button', 'sm-btn sm-b', texts.saveTemplate);
        form.append(nameInput, textInput, save);
        const variables = h('div', 'sm-tplv', `${texts.variables}: `, h('code', '', texts.variableList));
        templatesBox.append(head, templateList, form, variables);
        const renderTemplates = () => {
            const templates = readTemplates();
            const model = context.model();
            simSetText(edit, editing ? texts.doneEditing : texts.editTemplates);
            edit.hidden = !storable;
            form.hidden = !editing;
            variables.hidden = !editing;
            templateList.replaceChildren(...templates.map(template => {
                const use = h('button', '', h('b', '', template.name), h('code', '', template.text), h('small', '', `→ ${fillSimTemplate(template.text, model)}`));
                use.addEventListener('click', () => {
                    insert(fillSimTemplate(template.text, readSimModel()));
                    toggleTemplates(false);
                });
                const item = h('div', 'sm-tpli', use);
                if (editing) {
                    const remove = h('button', 'sm-x', icon('x'));
                    remove.title = texts.deleteTemplate(template.name);
                    remove.setAttribute('aria-label', texts.deleteTemplate(template.name));
                    remove.addEventListener('click', () => {
                        setSetting(simTemplatesKey, readTemplates().filter(other => other.name !== template.name));
                        renderTemplates();
                        edit.focus();
                    });
                    item.append(remove);
                }
                return item;
            }));
            if (!templates.length) templateList.append(h('p', 'sm-empty', texts.noTemplates));
        };
        const toggleTemplates = open => {
            templatesBox.hidden = !open;
            templatesButton.setAttribute('aria-expanded', String(open));
            templatesButton.classList.toggle('sm-on2', open);
            templatesButton.lastElementChild.replaceChildren(icon(open ? 'caret-down' : 'caret-up'));
            if (open) renderTemplates();
        };
        templatesButton.addEventListener('click', () => toggleTemplates(templatesBox.hidden));
        toggleTemplates(false);
        edit.addEventListener('click', () => {
            editing = !editing;
            renderTemplates();
        });
        save.addEventListener('click', () => {
            const name = nameInput.value.trim().slice(0, 60);
            const text = textInput.value.trim().slice(0, 500);
            const templates = readTemplates().filter(template => template.name !== name);
            if (!name || !text || templates.length >= 20) return;
            setSetting(simTemplatesKey, [...templates, { name, text }]);
            nameInput.value = '';
            textInput.value = '';
            renderTemplates();
        });
        compose.addEventListener('keydown', event => {
            if (event.key === 'Escape' && !templatesBox.hidden) {
                toggleTemplates(false);
                templatesButton.focus();
            }
        });
        // Another tab may change the templates. A listener cannot be removed, so it stops once the window is gone.
        if (storable) addValueChangeListener(settingKey(simTemplatesKey), () => { if (templatesBox.isConnected && !templatesBox.hidden) renderTemplates(); });

        const self = (simText(document.querySelector('#navbar-main-collapse .dropdown-toggle, #navbar_profile_link')) || '').trim();
        return {
            nodes: [pane],
            counts(model) {
                return [{ text: model.replies.length ? String(model.replies.length) : '' }];
            },
            update(model) {
                const allowed = Boolean(model.controls.replyField);
                compose.hidden = !allowed;
                simSetText(empty, allowed ? texts.noReplies : texts.notSharedLog);
                empty.hidden = model.replies.length > 0;
                simSync(messages, model.replies, reply => reply.key, () => {
                    const author = h('a', 'sm-ulink');
                    author.title = texts.profile;
                    const reply = h('button', 'sm-btn sm-rep', icon('at'), texts.reply);
                    const time = h('span');
                    return h('div', 'sm-msg', h('div', 'sm-h', h('span', '', author), h('span', 'sm-mr2', reply, time)), h('div'));
                }, (node, reply) => {
                    const author = node.querySelector('.sm-ulink');
                    const replyButton = node.querySelector('.sm-rep');
                    const [time] = node.querySelector('.sm-mr2').children.length ? [node.querySelector('.sm-mr2').lastElementChild] : [];
                    simSetText(author, reply.author || texts.you);
                    if (reply.authorLink) author.href = reply.authorLink;
                    else author.removeAttribute('href');
                    replyButton.dataset.name = reply.author;
                    replyButton.hidden = !reply.author || !allowed;
                    replyButton.title = texts.replyTo(reply.author);
                    replyButton.setAttribute('aria-label', texts.replyTo(reply.author));
                    simSetText(time, reply.time);
                    simSetText(node.lastElementChild, reply.text);
                    node.className = `sm-msg${reply.author && reply.author === self ? ' sm-me' : ''}`;
                });
                const checkbox = model.controls.replyAlliance;
                const ally = Boolean(checkbox && /** @type {HTMLInputElement} */ (checkbox).checked);
                allianceToggle.hidden = !checkbox;
                allianceToggle.setAttribute('aria-checked', String(ally));
                area.classList.toggle('sm-ally', ally);
                send.className = `sm-btn ${ally ? 'sm-g' : 'sm-b'}`;
                sendAura.style.color = ally ? 'var(--sm-success)' : 'var(--sm-primary)';
                simSetText(send.lastElementChild, ally ? texts.sendAlliance : texts.send);
                send.disabled = !model.controls.replySubmit;
                const native = field();
                if (native && document.activeElement !== area && native.value !== area.value.replace(/\s*\n\s*/gu, ' ')) area.value = native.value;
            },
        };
    }

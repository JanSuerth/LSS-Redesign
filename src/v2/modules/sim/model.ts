// Read-only model of the SimModus mission window (#156 step 3), ported from v1 readSimModel
// (src/layout/19-sim-mission-tools.js lines 284-586) and its helpers simText, simCleanText, simSeconds, simVisible,
// simTextLines (same file) and missionProgressDone (src/layout/12-mission-details.js lines 262-265).
//
// Deliberate differences from v1:
// - The model only reads values. Nothing in this file clicks, focuses, submits or changes a native node, attribute
//   or value. v1's `controls` held the nodes the window later clicked; here they are read-only references that a
//   later step can use to find a native control (hard rule 1: a press triggers at most one native dispatch, and only
//   through the shared press guard of that later step). Holding a reference does not touch the node.
// - The page is passed in (`doc`, default the current document) instead of read from globals, and the DOM classes
//   come from that document's window.
// - Needs use `parseNativeNeeds` of needs.ts per `[data-requirement-type]` block, exactly like v1; `parseNeeds`
//   only splits vehicles and personnel and would drop v1's other kinds.
// - The v1 helpers that read the clock or the edition (simStartClock, simCrewMax, simChanceNames) are not part of the
//   model; their v2 forms are crewMax in needs.ts and chanceNames in types.ts.
import { parseNativeNeeds, readCount } from './needs.ts';

/**
 * The text of a node with whitespace collapsed (v1 simText).
 */
export function textOf(node: Node | null | undefined) {
    return node?.textContent?.replace(/\s+/gu, ' ').trim() ?? '';
}

/**
 * The text of a node without the parts that only narrow screens show (v1 simCleanText).
 */
export function cleanTextOf(node: Element | null | undefined) {
    if (!node) return '';
    const copy = node.cloneNode(true) as Element;
    for (const hidden of copy.querySelectorAll('.visible-xs, script, style, .glyphicon')) hidden.remove();
    return textOf(copy);
}

/**
 * Seconds of a countdown the game writes as h:mm:ss, mm:ss or a plain number of seconds; undefined otherwise (v1 simSeconds).
 */
export function secondsOf(text: unknown) {
    const value = String(text ?? '').trim();
    if (/^\d+$/u.test(value)) return Number(value);
    if (!/^\d{1,3}(?::\d{2}){1,2}$/u.test(value)) return undefined;
    return value.split(':').reduce((total, part) => total * 60 + Number(part), 0);
}

/**
 * Whether a node is attached and not hidden by an inline display none on itself or an ancestor (v1 simVisible).
 */
export function isVisible(node: HTMLElement | null | undefined) {
    return node?.isConnected === true && node.style.display !== 'none' && !node.closest('[style*="display: none"], [style*="display:none"]');
}

/**
 * The progress made, from the game's bar that draws the work still left (v1 missionProgressDone).
 */
export function progressDone(bar: HTMLElement) {
    const left = Number(/^(\d+(?:\.\d+)?)%$/u.exec(bar.style.width.trim())?.[1] ?? Number.NaN);
    return Number.isFinite(left) ? Math.floor(100 - Math.min(100, left) + 1e-9) : undefined;
}

/**
 * Reads the lines of free text the game writes as text nodes and <br>s, as in the facts of planned or shared
 * missions (v1 simTextLines).
 */
export function textLines(nodes: readonly ChildNode[]) {
    const lines = [];
    let line = '';
    for (const node of nodes) {
        if (node.nodeName === 'BR') {
            if (line.trim()) lines.push(line.replace(/\s+/gu, ' ').trim());
            line = '';
        } else if (node.nodeType === 3 || (node.nodeType === 1 && !(node as Element).matches('script, style, div, table, form, h1, h2, h3, h4, ul'))) {
            line += node.textContent;
        }
    }
    if (line.trim()) lines.push(line.replace(/\s+/gu, ' ').trim());
    return lines.map(text => {
        const match = /^([^:：]{1,60})[:：]\s*(.+)$/u.exec(text);
        return match ? { label: match[1].trim(), value: match[2].trim() } : { label: '', value: text };
    });
}

export const supplySelector = '[id^="mission_water_holder_"], [id^="mission_foam_holder_"], [id^="mission_pump_holder_"]';

/** The situation panel can refresh without scanning the vehicle and patient tables. */
export function readSituation(crew: Element | null, holders: Element[]) {
    // People on scene and the water supply.
    const people = [...crew?.querySelectorAll('.amount_of_people_label') ?? []].map(label => {
        const badge = label.querySelector('.label');
        const copy = label.cloneNode(true) as Element;
        copy.querySelector('.label')?.remove();
        return { label: textOf(copy), value: textOf(badge), tone: badge?.classList.contains('label-danger') ? 'miss' : badge?.classList.contains('label-success') ? 'ok' : '' };
    });
    // Water, foam and pumping: the game's bars of what is on scene and en route.
    // Each bar names its part in its class (at_mission, driving, selected, missing) and carries the amounts.
    const supplies = holders.map(holder => {
        const bars = [...holder.querySelectorAll<HTMLElement>('.progress-bar')].map(node => {
            const part = /_at_mission_/u.test(node.className) ? 'at' : /_driving_/u.test(node.className) ? 'driving'
                : /_selected_/u.test(node.className) ? 'selected' : /_missing_/u.test(node.className) ? 'missing' : 'at';
            const native = part !== 'missing' && node.getAttribute('data-water-has');
            const amount = native || /[\d.,]+\s*$/u.exec(textOf(node))?.[0];
            const need = node.getAttribute('data-need_water');
            return {
                part,
                width: node.style.display === 'none' ? 0 : Math.max(0, Math.min(100, Number.parseFloat(node.style.width) || 0)),
                amount: amount ? readCount(amount) : NaN,
                need: need ? readCount(need) : undefined,
            };
        });
        const sum = (part: typeof bars[number]['part']) => bars.filter(bar => bar.part === part).reduce((total, bar) => total + (Number.isFinite(bar.amount) ? bar.amount : 0), 0);
        const need = bars.map(bar => bar.need).find(Number.isFinite);
        const have = sum('at') + sum('driving');
        const missingBar = bars.find(bar => bar.part === 'missing');
        return {
            key: holder.id,
            kind: /water/u.test(holder.id) ? 'water' : /foam/u.test(holder.id) ? 'foam' : 'pump',
            text: textOf(holder),
            have,
            need: need,
            // Live, the missing bar carries 0 in its data; its text and the need tell the amount.
            missing: need !== undefined ? Math.max(0, need - have) : missingBar && Number.isFinite(missingBar.amount) ? missingBar.amount : 0,
            bars: bars.filter(bar => bar.part !== 'missing' && bar.width > 0),
        };
    });
    return { people, supplies };
}

/**
 * Reads the whole mission window from the game's markup. Read-only.
 */
export function readSimModel(doc: Document = document) {
    const { HTMLElement, HTMLInputElement, Node } = (doc.defaultView ?? window);
    const document = doc;
    const location = doc.location;
    const byId = (id: string) => document.getElementById(id);
    const all = <T extends Element = Element>(selector: string) => [...document.querySelectorAll<T>(selector)];
    const number = /^\/missions\/(\d+)/u.exec(location?.pathname ?? '')?.[1] ?? '';
    const info = byId('mission_general_info');
    const heading = byId('missionH1');

    // Head: title, creation time, state, progress and remaining time.
    const created = (heading?.getAttribute('data-original-title') || heading?.getAttribute('title') || '').trim();
    const createdMatch = /^(.*?)[:：]\s*(.+)$/u.exec(created);
    const picture = info?.querySelector('img');
    const pictureState = /_(rot|gelb|gruen)\.(?:png|svg|gif)/u.exec(picture?.getAttribute('src') ?? '')?.[1];
    const bar = all<HTMLElement>('[id^="mission_bar_"]').find(node => !node.id.startsWith('mission_bar_holder'));
    // The game's bar draws the work still left; the window shows the progress made.
    const percent = bar ? progressDone(bar) : undefined;
    const countdown = byId(`mission_countdown_${number}`) ?? all('[id^="mission_countdown_"]').find(node => !/start/u.test(node.id));
    const start = all('[id^="mission_countdown_start_in"]')[0];

    // Assigned vehicles: the tables of vehicles en route and at the mission.
    const readAssigned = (table: HTMLTableElement | null, sourceDriving: boolean) =>
        [...table?.tBodies ?? []].flatMap(body => [...body.rows]).filter(row => row.cells.length > 2).map(row => {
        const cells = [...row.cells];
        const status = row.querySelector('.building_list_fms');
        // A live FMS transition can precede the game's table refresh. Split panels also
        // move the original row into a transfer table, preserving its original cells.
        const hasEta = sourceDriving || !!row.querySelector('[data-mwa-column=eta],td[id^=vehicle_drive_]');
        const driving = status?.classList.contains('building_list_fms_3') ? true
            : status?.matches('.building_list_fms_4,.building_list_fms_5') ? false : hasEta;
        const link = cells[1]?.querySelector('a[href^="/vehicles/"]');
        const typeText = textOf(cells[1]?.querySelector('small:not(.visible-xs)')).replace(/^\((.*)\)$/u, '$1');
        const stationCell = cells[2];
        const stationLink = stationCell?.querySelector('a[href^="/buildings/"]');
        const owner = row.querySelector('td.hidden-xs a[href^="/profile/"]') ?? row.querySelector('a[href^="/profile/"]');
        const recall = row.querySelector('a[href*="backalarm"]');
        const countCell = hasEta ? cells[4] : cells[3];
        return {
            key: row.id || link?.getAttribute('href') || textOf(cells[1]),
            row,
            driving,
            fms: /building_list_fms_(\d+)/u.exec(status?.className ?? '')?.[1] ?? textOf(status),
            fmsClass: status?.className ?? '',
            name: textOf(link) || cleanTextOf(cells[1]),
            link,
            type: typeText,
            typeId: link?.getAttribute('vehicle_type_id') ?? '',
            station: cleanTextOf(stationCell),
            stationTitle: stationCell?.querySelector('[title]')?.getAttribute('title') ?? '',
            stationLink,
            eta: driving && hasEta ? textOf(cells[3]) : '',
            crew: /^\d+$/u.test(textOf(countCell)) ? textOf(countCell) : '',
            owner: textOf(owner),
            ownerLink: owner,
            own: Boolean(recall),
            recall,
        };
    });
    const assigned = [
        ...readAssigned(byId('mission_vehicle_driving') as HTMLTableElement | null, true),
        ...readAssigned(byId('mission_vehicle_at_mission') as HTMLTableElement | null, false),
        ...all<HTMLTableElement>('.mw-unit-source .mw-transfer').flatMap(table => readAssigned(table, false)),
    ];

    // Free vehicles: the dispatch form's table and its category tabs.
    const vehicleTabs = all('#vehicle_list_step #tabs a, #vehicle_list_step .nav-tabs a').map(link => ({
        key: link.getAttribute('tabload') ?? (link.getAttribute('href') ?? '').replace(/^#/u, ''),
        label: textOf(link),
        link,
    })).filter(tab => tab.key && tab.label);
    const tabKeys = vehicleTabs.map(tab => tab.key).filter(key => key !== 'all' && key !== 'occupied');
    const vehicles = all('#mission-form input.vehicle_checkbox').filter(box => box instanceof HTMLInputElement).map(box => {
        const row = box.closest('tr');
        const cells = [...row?.cells ?? []];
        const label = row?.querySelector('.mission_vehicle_label');
        const stationLink = row?.querySelector('td.hidden-xs a[href^="/buildings/"], a.mission_building_label');
        const timeCell = cells.find(cell => /alarm_distance/u.test(cell.className)) ?? cells[3];
        return {
            key: box.value || box.id,
            box,
            row,
            checked: box.checked,
            disabled: box.disabled,
            name: textOf(label) || row?.getAttribute('vehicle_caption') || box.getAttribute('aria-label') || box.value,
            type: row?.getAttribute('vehicle_type') ?? '',
            typeId: Number(box.getAttribute('vehicle_type_id')),
            station: row?.getAttribute('building') || textOf(stationLink),
            stationId: (box.getAttribute('building_id') ?? '').split('_')[0] || /\/buildings\/(\d+)/u.exec(stationLink?.getAttribute('href') ?? '')?.[1] || '',
            distance: Number.parseFloat(row?.getAttribute('data-distance') ?? box.getAttribute('data-distance') ?? ''),
            time: textOf(timeCell),
            fms: box.getAttribute('fms') ?? /building_list_fms_(\d+)/u.exec(row?.querySelector('.building_list_fms')?.className ?? '')?.[1] ?? '',
            fmsClass: row?.querySelector('.building_list_fms')?.className ?? '',
            tabs: tabKeys.filter(key => row?.getAttribute(key) === '1'),
        };
    });

    // Dispatch rules (AAO): the player's categories, colours, hotkeys and availability.
    const aaoGroup = byId('mission-aao-group');
    const aaoCategories = all('#aao-tabs a, #mission-aao-group .nav-tabs a').map(link => ({
        id: (link.getAttribute('href') ?? '').replace(/^#/u, ''),
        label: textOf(link),
    })).filter(category => category.id);
    const aao = [...aaoGroup?.querySelectorAll('a.aao_btn, .aao_btn, a.aao') ?? []]
        .filter((node, index, list): node is HTMLElement => node instanceof HTMLElement && list.indexOf(node) === index).map((button, index) => {
        const id = button.getAttribute('aao_id') ?? button.id.replace(/^aao_/u, '');
        // The game marks availability in a label with the AAO's id, inside or next to the button.
        const available = (id ? byId(`available_aao_${id}`) : null) ?? button.querySelector('.label-success, .label-danger, .label-warning') ??
            button.querySelector('.label-default');
        const pane = button.closest('.tab-pane, [id^="aao_category_"]');
        return {
            key: button.id || id || `aao-${index}`,
            button,
            name: button.getAttribute('title') || textOf(button),
            accesskey: button.getAttribute('accesskey') ?? '',
            background: button.style.backgroundColor,
            color: button.style.color,
            available: !available || available.classList.contains('label-default') ? 'unknown' : available.classList.contains('label-success') ? 'ok'
                : available.classList.contains('label-danger') ? 'no' : 'part',
            category: pane?.id ?? '',
            // The game renders the labels grey (label-default) and greys the buttons out while it works out which
            // rules the free vehicles can serve. Its first pass ends shortly after the window opens.
            pending: button.classList.contains('aao_btn-disabled') || Boolean(available?.classList.contains('label-default')),
        };
    });

    // Requirements: the game's notice of what is still missing, by kind.
    const missing = byId('missing_text');
    const missingShown = Boolean(missing && missing.style.display !== 'none' && textOf(missing));
    const needs = [];
    if (missing && missingShown) {
        const blocks = [...missing.querySelectorAll('[data-requirement-type]')];
        for (const block of blocks.length ? blocks : [missing]) {
            for (const entry of parseNativeNeeds(block)) {
                if (entry) needs.push({ kind: block.getAttribute('data-requirement-type') ?? 'vehicles', label: entry.label, amount: entry.amount, countText: entry.countText });
            }
        }
    }

    // Care for affected people and responders.
    const careNode = byId('tooltip-affected_people')?.closest('.alert');
    const careText = textOf(careNode);
    const summary = textOf(careNode?.querySelector('.col-md-11 > div') ?? careNode).split(/\.(?!\d)|[:：]/u)[0];
    const affected = summary.match(/\d+(?:[.,]\d{3})*/u)?.[0];
    const careNumbers = [...careText.matchAll(/\d+(?:[.,]\d{3})*/gu)].map(match => readCount(match[0]));
    // "148 Betroffene und 202 Einsatzkräfte müssen versorgt werden. Benötigtes Personal: 22 Betreuungshelfer und
    // 4 Verpflegungshelfer. Benötigte …ausstattung: 2" – each sentence with a colon names needs.
    // Live, each sentence is a line of its own without a full stop; older pages join them with full stops.
    const careLines = [...careNode?.querySelectorAll('div') ?? []].filter(line => !line.querySelector('div')).map(textOf).filter(Boolean);
    const careNeeds = (careLines.length ? careLines : careText.split(/\.(?!\d)\s*/u)).flatMap(sentence => {
        const match = /^(.+?)[:：]\s*(.+)$/u.exec(sentence.trim().replace(/\.$/u, ''));
        if (!match) return [];
        // "und" splits items only before a number: "Betreuungs- und Verpflegungsausstattung" stays whole.
        return match[2].split(/\s*,\s*|\s+(?:und|en|and)\s+(?=\d)/u).map(part => {
            const item = /^(\d+(?:[.,]\d{3})*)\s*(.*)$/u.exec(part.trim());
            const label = item?.[2] || match[1].trim().replace(/^(?:benötigte?s?|benodigde?|required|needed)\s+/iu, '');
            return item ? { label, amount: readCount(item[1]) } : undefined;
        }).filter(need => need !== undefined);
    });

    // Patients.
    const patientNodes = all('.mission_patient');
    const patients = patientNodes.map((card, index) => {
        const progress = card.querySelector<HTMLElement>('.progress-bar');
        const needAlert = card.querySelector<HTMLElement>('.alert-danger, .alert-warning');
        const nameCopy = card.cloneNode(true) as Element;
        // Live, the name is the card's own text; the details are pairs of labels in a small block.
        for (const remove of nameCopy.querySelectorAll('.progress, .alert, script, style, .label, small:has(.label)')) remove.remove();
        const pairs = [...card.querySelectorAll('.label-left')].map(left => `${textOf(left)} ${textOf(left.nextElementSibling)}`.trim());
        const details = pairs.length ? pairs.join(' · ') : textOf(card.querySelector('.patient_detail, .small, table'));
        const needText = (needAlert?.matches('[hidden],.hidden') || needAlert?.style.display === 'none'
            ? '' : textOf(needAlert)).replace(/^[^:：]*[:：]\s*/u, '');
        return {
            key: progress?.id || String(index),
            name: textOf(nameCopy) || `#${index + 1}`,
            // Like the mission bar, the patient's bar draws the treatment still left.
            percent: 100 - Math.max(0, Math.min(100, Number.parseFloat(progress?.style.width ?? '') || 0)),
            running: Boolean(card.querySelector('.progress-striped-inner-active')),
            tone: progress?.classList.contains('progress-bar-success') ? 'g' : progress?.classList.contains('progress-bar-warning') ? 'y' : 'r',
            needs: needText ? needText.split(/\s*,\s*/u).filter(Boolean) : [],
            details,
        };
    });
    const patientMissing = byId('patient_missing_requirements');

    const { people, supplies } = readSituation(byId('amount_of_people'), all(supplySelector));

    // Facts the game writes as lines before the dispatch rules (planned and shared missions).
    const left = byId('col_left');
    const leftNodes = [...left?.childNodes ?? []];
    const aaoIndex = aaoGroup && aaoGroup.parentElement === left ? leftNodes.indexOf(aaoGroup) : -1;
    const facts = textLines(aaoIndex >= 0 ? leftNodes.slice(0, aaoIndex) : leftNodes.filter(node => node.nodeType === Node.TEXT_NODE || node.nodeName === 'BR' || node.nodeName === 'SPAN'));

    // Replies.
    const replies = all('#mission_replies > li').map((item, index) => {
        const author = item.querySelector('a[href^="/profile/"]');
        const time = item.querySelector('.mission_reply_time, time, small, .text-muted');
        const copy = item.cloneNode(true) as Element;
        for (const remove of copy.querySelectorAll('a[href^="/profile/"], .mission_reply_time, time, small, .text-muted, .lssw-sim-reply-to, script')) remove.remove();
        // Live, the time leads the line in brackets: "[05:17] Name: text".
        const stamp = /^\s*\[(\d{1,2}:\d{2}(?::\d{2})?)\]\s*/u.exec(textOf(copy));
        return {
            key: item.id || item.getAttribute('data-message-time') || String(index),
            author: textOf(author).replace(/[:：]$/u, ''),
            authorLink: author?.getAttribute('href') ?? '',
            time: textOf(time) || stamp?.[1] || '',
            text: textOf(copy).replace(/^\s*\[\d{1,2}:\d{2}(?::\d{2})?\]\s*/u, '').replace(/^[:：]\s*/u, ''),
            alliance: /alliance|verband/iu.test(item.className),
        };
    });
    const replyForm = byId('new_mission_reply');

    // The game's own controls.
    const shareButton = byId('mission_alliance_share_btn') ?? document.querySelector('a[href$="/alliance"].btn');
    const control = (node: Element | null | undefined) => (node instanceof HTMLElement ? node : null);
    const controls = {
        previous: control(byId('mission_previous_mission_btn')),
        next: control(byId('mission_next_mission_btn')),
        share: control(shareButton),
        shareNext: control(document.querySelector('.alert_next_alliance')),
        finish: control(byId('mission_finish_now_btn')),
        help: control(document.querySelector('#mission_help') ?? [...document.querySelectorAll('a[href^="/einsaetze/"]')].find(link => !link.closest('.visible-xs')) ?? document.querySelector('a[href^="/einsaetze/"]')),
        alarm: control(byId('alert_btn')),
        alarmNext: control(document.querySelector('#alert_next_btn, .alert_next')),
        loadMore: control(document.querySelector('.missing_vehicles_load')),
        reload: control(all<HTMLElement>('[id^="mission_reload_request_"]').find(isVisible)?.querySelector('a')),
        siren: control(byId('sonderrechte_switch')),
        sirenInput: byId('sonderrechte') as HTMLInputElement | null,
        // The game repeats its distance buttons for small screens; the first group is the one it shows.
        distance: [...document.querySelectorAll('[id="group_max_distance"]')[0]?.querySelectorAll('a') ?? []],
        aircraftDistance: [...document.querySelectorAll('[id="group_aircraft_max_distance"]')[0]?.querySelectorAll('a') ?? []],
        vehicleModes: [...document.querySelectorAll('#mission-form [name^="vehicle_mode"]')],
        recallAll: all<HTMLAnchorElement>('a[href*="backalarm"]').filter(link => !link.closest('tr')),
        replyField: byId('mission_reply_content'),
        replyAlliance: replyForm?.querySelector<HTMLInputElement>('input[type="checkbox"]') ?? null,
        replySubmit: control(replyForm?.querySelector('[type="submit"]') ?? null),
    };

    // The vehicles and the game's missing list decide. The picture comes last: on alliance missions it stays red
    // while only other players' vehicles are there.
    // Before its start, a planned mission is "planned" even with vehicles on the way, as in the mockup.
    const state = start && ((secondsOf(textOf(start)) ?? 0) > 0 || (!assigned.length && !textOf(countdown))) ? 'b'
        : assigned.length ? (missingShown ? 'y' : 'g')
            : pictureState === 'gelb' ? 'y' : pictureState === 'gruen' ? 'g' : 'r';
    return {
        number,
        title: cleanTextOf(heading) || info?.getAttribute('data-mission-title') || '',
        address: info?.getAttribute('data-address') ?? '',
        typeId: info?.getAttribute('data-mission-type') ?? '',
        overlays: info?.getAttribute('data-additive-overlays') ?? '',
        overlayIndex: info?.getAttribute('data-overlay-index') ?? '',
        generatingBuilding: info?.getAttribute('data-generating-building-id') ?? '',
        picture: picture?.getAttribute('src') ?? '',
        createdLabel: createdMatch?.[1] ?? '',
        created: createdMatch?.[2] ?? created,
        creator: heading?.closest('#mission_general_info')?.querySelector('a[href^="/profile/"]') ?? null,
        involved: Boolean(heading?.querySelector('.glyphicon-user')),
        shared: Boolean(replyForm),
        state,
        planned: Boolean(start),
        start: textOf(start),
        percent,
        countdown: textOf(countdown),
        facts,
        needs,
        missingShown,
        care: { shown: Boolean(careNode), text: careText, numbers: careNumbers, needs: careNeeds,
            affected: affected ? readCount(affected) : undefined },
        patients,
        prisoners: all('#prisoner_full_view .mission_prisoner, #mission_prisoners .mission_prisoner').length,
        patientSummary: textOf(byId('patient_button_text')),
        patientMissing: patientMissing && isVisible(patientMissing) ? textOf(patientMissing) : '',
        people,
        supplies,
        assigned,
        vehicles,
        vehicleTabs,
        aao,
        aaoPending: aao.some(rule => rule.pending),
        aaoCategories,
        replies,
        controls,
    };
}

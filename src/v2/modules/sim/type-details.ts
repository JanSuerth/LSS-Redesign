import { restyledBody } from '../skins/tokens.ts';
// Read-only type information on a SimModus mission (#156). Request the public catalog only on opening the disclosure.
import { languageOf, wordsFor } from '../../core/words.ts';
import { chanceNames, creditFactor, loadMissionTypes, missionTypeKey } from './types.ts';

export function startTypeDetails(doc: Document) {
    const info = doc.getElementById('mission_general_info');
    const header = info?.closest('.mission_header_info') ?? info;
    if (!info || !header) return;
    const t = wordsFor(doc, 'sim');
    const details = doc.createElement('details');
    details.className = 'lssr-type-details';
    const summary = doc.createElement('summary');
    summary.textContent = t('typeDetails.heading');
    const content = doc.createElement('div');
    details.append(summary, content);

    const style = doc.createElement('style');
    style.textContent = `
.lssr-type-details { margin-block: 4px; padding-inline: 8px; background: var(--lssr-surface); color: var(--lssr-text); border: 1px solid var(--lssr-line); }
.lssr-type-details summary { display: list-item; cursor: pointer; min-height: var(--lssr-size-control); padding-block: 5px; font-weight: bold; }
.lssr-type-details :focus-visible { outline: 2px solid var(--lssr-primary); outline-offset: -2px; }
.lssr-type-details dl { margin: 4px 0 8px; display: grid; grid-template-columns: fit-content(45%) minmax(0, 1fr); gap: 3px 12px; }
@media (min-width: 850px) {
    .lssr-type-details dl { grid-template-columns: fit-content(26%) minmax(0, 1fr) fit-content(26%) minmax(0, 1fr); }
}
.lssr-type-details dd { margin: 0; overflow-wrap: anywhere; }
.lssr-type-details a { color: var(--lssr-link); }`;
    doc.head.append(style);
    const key = () => missionTypeKey({ typeId: info.dataset.missionType ?? '', overlays: info.dataset.additiveOverlays ?? '',
        overlayIndex: info.dataset.overlayIndex ?? '' });

    async function render() {
        if (!details.open || !details.isConnected) return;
        const requested = key();
        content.textContent = t('typeDetails.loading');
        const hostname = doc.location?.hostname ?? location.hostname;
        const types = await loadMissionTypes({ hostname });
        if (!details.open || !details.isConnected || key() !== requested) return;
        const type = types?.[requested];
        const facts = doc.createElement('dl');
        const row = (label: string, ...values: (string | Node)[]) => {
            const term = doc.createElement('dt');
            term.textContent = t('typeDetails.' + label);
            const value = doc.createElement('dd');
            value.append(...values);
            facts.append(term, value);
        };
        if (type) {
            if (typeof type.credits === 'number' && Number.isFinite(type.credits)) {
                const amount = type.credits.toLocaleString(languageOf(doc) || 'en');
                row('credits', [amount, creditFactor(doc)].filter(Boolean).join(' '));
            }
            const names = chanceNames(hostname);
            const patients: string[] = [];
            if (type.patients > 0) {
                if (!type.patientsMin) patients.push(t('typeDetails.upTo', { count: type.patients }));
                else patients.push(type.patientsMin < type.patients ? `${type.patientsMin}–${type.patients}` : String(type.patients));
            }
            const vehicles: string[] = [];
            for (const [name, chance] of Object.entries(type.chances ?? {})) {
                const label = name === 'patient_transport' ? t('typeDetails.transport') : names[name];
                if (!Object.hasOwn(names, name) && name !== 'patient_transport') continue;
                const target = /^(?:nef$|helicopter$|patient_)/u.test(name) ? patients : vehicles;
                target.push(`${label} ${chance} %`);
            }
            if (patients.length) row('patients', patients.join(' · '));
            if (vehicles.length) row('vehicles', vehicles.join(' · '));
            for (const field of ['expansions', 'followups'] as const) {
                const links: (string | HTMLAnchorElement)[] = [];
                if (!Array.isArray(type[field])) continue;
                for (const id of type[field]) {
                    const label = types?.[id]?.name;
                    if (!Number.isSafeInteger(id) || !label) continue;
                    const link = doc.createElement('a');
                    link.href = '/einsaetze/' + id;
                    link.textContent = label;
                    if (links.length) links.push(' · ');
                    links.push(link);
                }
                if (links.length) row(field, ...links);
            }
        }
        content.replaceChildren(facts.childElementCount ? facts : t('typeDetails.empty'));
    }

    const sync = () => {
        if (doc.body.matches(restyledBody) && key()) {
            if (!details.isConnected) header.after(details);
            if (details.open) void render();
        } else {
            details.open = false;
            details.remove();
        }
    };
    details.addEventListener('toggle', render);
    const observer = new MutationObserver(sync);
    observer.observe(doc.body, { attributes: true, attributeFilter: ['data-lssr-skin'] });
    observer.observe(info, { attributes: true, attributeFilter: ['data-mission-type', 'data-additive-overlays', 'data-overlay-index'] });
    sync();
}

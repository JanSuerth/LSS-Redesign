// The Features tab (#160): one entry per feature module, with its switch and, while it is on, its own settings. A
// feature is off until the player turns it on in this edition; the switch applies to pages opened afterwards, such
// as the next mission window, so no reload is needed for those.
import type { Store } from '../../core/storage.ts';
import type { wordsFor } from '../../core/words.ts';
import { use } from '../../core/services.ts';
import { featureKey, featureOn } from '../../core/modules.ts';

type Text = ReturnType<typeof wordsFor>['text'];

export function fillFeatures(doc: Document, panel: HTMLElement, t: Text, store: Store) {
    const make = <K extends keyof HTMLElementTagNameMap>(tag: K, properties: Partial<NoInfer<HTMLElementTagNameMap[K]>> = {}): HTMLElementTagNameMap[K] =>
        Object.assign(doc.createElement(tag), properties);
    panel.append(make('p', { className: 'lssr-hint', textContent: t('featuresHint') }));
    const status = make('p', { className: 'lssr-status' });
    status.setAttribute('role', 'status');
    use('features', service => {
        const features = service;
        if (!features.length) panel.append(make('p', { textContent: t('noFeatures') }));
        for (const module of features) {
            if (!module.feature) continue;
            const entry = module.feature({ document: doc, store });
            const section = make('section', { className: 'lssr-feature' });
            const row = make('div', { className: 'lssr-check' });
            const toggle = make('input', { type: 'checkbox', id: `lssr-feature-${module.id}` });
            toggle.setAttribute('role', 'switch');
            const about = make('p', { className: 'lssr-hint', id: `lssr-feature-${module.id}-about`, textContent: entry.about });
            toggle.setAttribute('aria-describedby', about.id);
            row.append(toggle, make('label', { htmlFor: toggle.id, textContent: entry.name }));
            const settings = make('div', { className: 'lssr-feature-settings' });
            section.append(row, about, settings);
            panel.append(section);

            const sync = () => {
                const on = featureOn(store, module.id);
                toggle.checked = on;
                settings.hidden = !on;
                // The feature's settings are built the first time it is on.
                if (on && !settings.firstChild && entry.settings) settings.append(entry.settings());
            };
            toggle.addEventListener('change', () => {
                store.set(featureKey(module.id), toggle.checked);
                status.textContent = t(toggle.checked ? 'featureOn' : 'featureOff', { name: entry.name });
                sync();
            });
            sync();
            store.watch(featureKey(module.id), sync);
            // A setting changed elsewhere (another game tab, a restored backup): the settings are built again from the
            // store, so no control shows an old value.
            if (entry.watchesSettings) continue;
            for (const key of Object.keys(module.backup ?? {})) {
                store.watch(key, () => {
                    settings.replaceChildren();
                    sync();
                });
            }
        }
        panel.append(status);
    });
}

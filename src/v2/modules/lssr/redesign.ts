// The skin choice in the LSSR window's Redesign tab (#157): one radio per skin, with a small preview in the game's
// current theme. The choice applies at once, in this tab, its open windows and every other game tab.
import type { SkinService } from '../skins/index.ts';
import type { wordsFor } from '../../core/words.ts';
import { darkBody } from '../skins/tokens.ts';

type Text = ReturnType<typeof wordsFor>['text'];

export function fillRedesign(doc: Document, container: HTMLElement, t: Text, skins: SkinService) {
    const make = <K extends keyof HTMLElementTagNameMap>(tag: K, properties: Partial<NoInfer<HTMLElementTagNameMap[K]>> = {}): HTMLElementTagNameMap[K] =>
        Object.assign(doc.createElement(tag), properties);
    const group = make('fieldset', { className: 'lssr-skin-list' });
    group.append(make('legend', { textContent: t('skin') }));
    const status = make('p', { className: 'lssr-status' });
    status.setAttribute('role', 'status');

    const inputs = skins.list().map(skin => {
        const input = make('input', { type: 'radio', name: 'lssr-skin', value: skin.id, id: `lssr-skin-${skin.id}` });
        const label = make('label', { htmlFor: input.id });
        const preview = make('span', { className: 'lssr-skin-preview' });
        preview.setAttribute('aria-hidden', 'true');
        const text = make('span', { className: 'lssr-skin-text' });
        text.append(make('strong', { textContent: t(`skin_${skin.id}`) }), make('span', { textContent: t(`skinHint_${skin.id}`) }));
        label.append(input, preview, text);
        group.append(label);
        input.addEventListener('change', () => {
            if (!input.checked) return;
            skins.choose(skin.id);
            status.textContent = t('skinApplied', { name: t(`skin_${skin.id}`) });
        });
        return { skin, input, preview };
    });

    /** The previews show each skin in the game's theme of the moment. */
    const paint = () => {
        const dark = doc.body.matches(darkBody);
        for (const { skin, input, preview } of inputs) {
            const set = dark ? skin.dark : skin.light;
            input.checked = skin.id === skins.current();
            const head = skin.id === 'bereitschaften' ? set['surface-2'] : skin.identity?.band ?? set['surface-2'];
            preview.style.cssText = `--p-page: ${set.page}; --p-surface: ${set.surface}; --p-head: ${head}; `
                + `--p-text: ${set.text}; --p-line: ${set.field}; --p-primary: ${skin.identity?.accent ?? set.primary}; --p-success: ${set.success}; `
                + `--p-error: ${set.error}; --p-warning: ${set.warning};`;
        }
    };
    paint();
    skins.subscribe(paint);
    container.append(group, make('p', { className: 'lssr-hint', textContent: t('skinHint') }), status);
}

export const redesignCss = `
#lssr-window .lssr-skin-list { margin: 0; padding: 0; border: 0; }
#lssr-window .lssr-skin-list legend { margin: 0 0 8px; padding: 0; border: 0; color: inherit; font-size: 15px; font-weight: 600; }
#lssr-window .lssr-skin-list label { display: flex; align-items: center; gap: 10px; margin: 0 0 5px; padding: 4px 10px;
    border: 1px solid var(--lssr-line, rgba(127, 127, 127, .35)); border-radius: var(--lssr-radius, 4px); font-weight: normal; cursor: pointer; }
#lssr-window .lssr-skin-list label:has(input:checked) { border-color: var(--lssr-primary, #428bca);
    box-shadow: inset 0 0 0 1px var(--lssr-primary, #428bca); }
#lssr-window .lssr-skin-list input { flex: none; margin: 0; accent-color: var(--lssr-primary); }
#lssr-window .lssr-skin-text { display: flex; flex-direction: column; min-width: 0; }
#lssr-window .lssr-skin-text span { opacity: .85; font-size: 13px; }
/* A miniature overview: a heading, a row and three state marks, in the skin's own colours. */
#lssr-window .lssr-skin-preview { position: relative; flex: none; width: 64px; height: 44px; box-sizing: border-box;
    border: 1px solid var(--p-line); border-radius: 3px; background: var(--p-page);
    background-image: linear-gradient(var(--p-primary), var(--p-primary)), linear-gradient(var(--p-text), var(--p-text)),
        linear-gradient(var(--p-head), var(--p-head)), linear-gradient(var(--p-surface), var(--p-surface));
    background-size: 14px 6px, 26px 3px, 54px 9px, 54px 22px; background-position: 8px 19px, 8px 29px, 4px 4px, 4px 15px;
    background-repeat: no-repeat; }
#lssr-window .lssr-skin-preview::after { content: ""; position: absolute; right: 8px; top: 19px; width: 6px; height: 6px;
    border-radius: 50%; background: var(--p-error); box-shadow: -9px 0 0 var(--p-warning), -18px 0 0 var(--p-success); }
`;

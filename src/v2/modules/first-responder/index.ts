// First Responder (#85, #160): the first feature module. In the mission window, one press selects the first vehicle
// of a chosen type and dispatches it with one native control; its settings live in the LSSR window's Features tab.
import type { Module } from '../../core/modules.ts';
import { wordsFor } from '../../core/words.ts';
import { mountFirstResponder } from './mission.ts';
import { createSettings, hotkeyKey, hotkeyOf, modeKey, modeOf, typesKey, typesOf } from './settings.ts';

export const firstResponder: Module = {
    id: 'firstResponder',
    pages: ['mission'],
    feature: context => {
        const t = wordsFor(context.document, 'firstResponder');
        return { name: t('name'), about: t('about'), settings: () => createSettings(context) };
    },
    backup: { [modeKey]: modeOf, [hotkeyKey]: hotkeyOf, [typesKey]: value => [...typesOf(value)] },
    start({ document }) {
        mountFirstResponder(document);
    },
};

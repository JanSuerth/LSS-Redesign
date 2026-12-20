// Hints on stacked tabs (#158): while the chat or the radio is behind another tab, its tab shows what the player
// would miss. Radio: a red dot only while a request to speak is open. Chat: a count of new messages, either every
// message or only those the game marks for the player (`chatToSelf` for @mentions, `chatWhisper` for /w), as chosen
// in the LSSR window. Only the game's lists are watched; nothing in them is changed.

import type { Store } from '../../core/storage.ts';
import { wordsFor } from '../../core/words.ts';

/** Storage key of the chat hint choice: 'mentions' (default) or 'all'. */
export const chatHintKey = 'hints.chat';
export type ChatHint = 'mentions' | 'all';

export const chatHintOf = (value: unknown): ChatHint => (value === 'all' ? 'all' : 'mentions');

export const hintsCss = `
#lssr-desktop .lssr-tab-hint { display: inline-block; margin-inline-start: 6px; vertical-align: 1px; }
#lssr-desktop .lssr-tab-hint[data-kind="radio"] { width: 8px; height: 8px; border-radius: 50%; background: var(--lssr-error, #d9534f); }
#lssr-desktop .lssr-tab-hint[data-kind="chat"] { min-width: 18px; padding: 0 5px; border-radius: var(--lssr-radius, 4px); background: var(--lssr-info, #5bc0de);
    color: var(--lssr-on-info, #fff); font: 700 11px/16px ui-monospace, Menlo, monospace; text-align: center; }
#lssr-desktop .lssr-tab-hint[hidden] { display: none; }
`;

export function watchHints(doc: Document, store: Store) {
    const t = wordsFor(doc, 'desktop');

    /** A tab's marker, created once and kept while the desktop rebuilds its stacks around the same tab. */
    const marker = (id: 'chat' | 'radio', kind: 'chat' | 'radio') => {
        const tab = doc.getElementById(`lssr-tab-${id}`);
        if (!tab) return null;
        let hint = tab.querySelector<HTMLElement>('.lssr-tab-hint');
        if (!hint) {
            hint = doc.createElement('span');
            hint.className = 'lssr-tab-hint';
            hint.dataset.kind = kind;
            hint.setAttribute('aria-hidden', 'true');
            hint.hidden = true;
            tab.append(hint);
        }
        return { tab, hint };
    };
    /** Whether a panel is behind another tab of its stack. */
    const hiddenTile = (id: 'chat' | 'radio') => doc.getElementById(`lssr-tile-${id}`)?.hidden === true;
    // Writes only what changes, so the desktop's own observers see no needless mutations.
    const describe = (tab: HTMLElement, text: string) => {
        if (text && tab.getAttribute('aria-description') !== text) tab.setAttribute('aria-description', text);
        else if (!text && tab.hasAttribute('aria-description')) tab.removeAttribute('aria-description');
    };
    const showHint = (hint: HTMLElement, show: boolean) => {
        if (hint.hidden === show) hint.hidden = !show;
    };

    // Radio: the game lists open requests to speak in their own list and hides answered ones inline. The panel body
    // is watched, so lists the game builds later count too.
    const radioBody = doc.getElementById('radio_panel_body');
    const syncRadio = () => {
        const parts = marker('radio', 'radio');
        if (!parts) return;
        const open = [...(doc.getElementById('radio_messages_important')?.children ?? [])].some(row => (row as HTMLElement).style.display !== 'none');
        const show = open && hiddenTile('radio');
        showHint(parts.hint, show);
        describe(parts.tab, show ? t('hints.radio') : '');
    };
    if (radioBody) new MutationObserver(syncRadio).observe(radioBody, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });

    // Chat: new rows are counted while the chat is behind another tab; showing it reads them.
    const chatBody = doc.getElementById('chat_panel_body');
    // A preview can temporarily expose the chat, but its inert contents have not been read.
    const chatHidden = () => hiddenTile('chat') || doc.getElementById('lssr-tile-chat')?.inert;
    let unread = 0;
    const syncChat = () => {
        if (!chatHidden() && doc.getElementById('lssr-tile-chat')?.isConnected) unread = 0;
        const parts = marker('chat', 'chat');
        if (!parts) return;
        showHint(parts.hint, unread > 0);
        const text = unread === 0 ? '' : unread > 99 ? '99+' : String(unread);
        if (parts.hint.textContent !== text) parts.hint.textContent = text;
        describe(parts.tab, unread ? t('hints.chat', { count: unread }) : '');
    };
    if (chatBody) {
        new MutationObserver(records => {
            if (chatHidden()) {
                // Read per batch: the choice can change in this tab's LSSR window or in another tab.
                const mode = chatHintOf(store.get(chatHintKey));
                for (const record of records) {
                    for (const node of record.addedNodes) {
                        if (!(node instanceof HTMLElement) || node.tagName !== 'LI' || node.parentElement?.id !== 'mission_chat_messages') continue;
                        if (mode === 'all' || node.matches('.chatToSelf, .chatWhisper')) unread += 1;
                    }
                }
            }
            syncChat();
        }).observe(chatBody, { childList: true, subtree: true });
    }

    // Selecting a tab shows its tile: watch the tiles' hidden state.
    const desktop = doc.getElementById('lssr-desktop');
    const sync = () => {
        syncRadio();
        syncChat();
    };
    if (desktop) {
        new MutationObserver(records => {
            if (records.some(record => (record.target as Element).classList.contains('lssr-tile'))) sync();
        }).observe(desktop, { subtree: true, attributes: true, attributeFilter: ['hidden', 'inert'] });
    }
    sync();
}

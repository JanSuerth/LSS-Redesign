// Hints on stacked tabs (#158): while the chat or the radio is behind another tab, its tab shows what the player
// would miss. Radio: a red dot only while a request to speak is open. Chat: a count of new messages, either every
// message or only those the game marks for the player (`chatToSelf` for @mentions, `chatWhisper` for /w), as chosen
// in the LSSR window. Only the game's lists are watched; nothing in them is changed.

/** Storage key of the chat hint choice: 'mentions' (default) or 'all'. */
export const chatHintKey = 'hints.chat';
/** @typedef {'mentions' | 'all'} ChatHint */

/** @param {unknown} value @returns {ChatHint} */
export const chatHintOf = value => (value === 'all' ? 'all' : 'mentions');

const words = {
    de: { chat: '{count} neue Nachrichten', radio: 'Offener Sprechwunsch' },
    en: { chat: '{count} new messages', radio: 'Open request to speak' },
    nl: { chat: '{count} nieuwe berichten', radio: 'Open spraakaanvraag' },
};

export const hintsCss = `
#lssr-desktop .lssr-tab-hint { display: inline-block; margin-inline-start: 6px; vertical-align: 1px; }
#lssr-desktop .lssr-tab-hint[data-kind="radio"] { width: 8px; height: 8px; border-radius: 50%; background: var(--lssr-error, #d9534f); }
#lssr-desktop .lssr-tab-hint[data-kind="chat"] { min-width: 18px; padding: 0 5px; border-radius: var(--lssr-radius, 4px); background: var(--lssr-info, #5bc0de);
    color: var(--lssr-on-info, #fff); font: 700 11px/16px ui-monospace, Menlo, monospace; text-align: center; }
#lssr-desktop .lssr-tab-hint[hidden] { display: none; }
`;

/**
 * @param {Document} doc
 * @param {import('../../core/storage.js').Store} store
 */
export function watchHints(doc, store) {
    const t = words[doc.documentElement.lang.toLowerCase().split(/[-_]/u)[0]] ?? words.en;

    /** A tab's marker, created once and kept while the desktop rebuilds its stacks around the same tab. */
    const marker = (id, kind) => {
        const tab = doc.getElementById(`lssr-tab-${id}`);
        if (!tab) return null;
        let hint = /** @type {HTMLElement | null} */ (tab.querySelector('.lssr-tab-hint'));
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
    const hiddenTile = id => doc.getElementById(`lssr-tile-${id}`)?.hidden === true;
    // Writes only what changes, so the desktop's own observers see no needless mutations.
    const describe = (tab, text) => {
        if (text && tab.getAttribute('aria-description') !== text) tab.setAttribute('aria-description', text);
        else if (!text && tab.hasAttribute('aria-description')) tab.removeAttribute('aria-description');
    };
    const showHint = (hint, show) => {
        if (hint.hidden === show) hint.hidden = !show;
    };

    // Radio: the game lists open requests to speak in their own list and hides answered ones inline. The panel body
    // is watched, so lists the game builds later count too.
    const radioBody = doc.getElementById('radio_panel_body');
    const syncRadio = () => {
        const parts = marker('radio', 'radio');
        if (!parts) return;
        const open = [...(doc.getElementById('radio_messages_important')?.children ?? [])].some(row => /** @type {HTMLElement} */ (row).style.display !== 'none');
        const show = open && hiddenTile('radio');
        showHint(parts.hint, show);
        describe(parts.tab, show ? t.radio : '');
    };
    if (radioBody) new MutationObserver(syncRadio).observe(radioBody, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });

    // Chat: new rows are counted while the chat is behind another tab; showing it reads them.
    const chatBody = doc.getElementById('chat_panel_body');
    let unread = 0;
    const syncChat = () => {
        const parts = marker('chat', 'chat');
        if (!parts) return;
        if (!hiddenTile('chat')) unread = 0;
        showHint(parts.hint, unread > 0);
        const text = unread === 0 ? '' : unread > 99 ? '99+' : String(unread);
        if (parts.hint.textContent !== text) parts.hint.textContent = text;
        describe(parts.tab, unread ? t.chat.replace('{count}', String(unread)) : '');
    };
    if (chatBody) {
        new MutationObserver(records => {
            if (hiddenTile('chat')) {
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
            if (records.some(record => /** @type {Element} */ (record.target).classList.contains('lssr-tile'))) sync();
        }).observe(desktop, { subtree: true, attributes: true, attributeFilter: ['hidden'] });
    }
    sync();
}

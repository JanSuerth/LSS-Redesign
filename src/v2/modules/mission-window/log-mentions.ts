import type { Text } from './types.ts';

export function mentionButton(doc: Document, t: Text, author: string) {
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'mw-mention';
    button.title = t('native.replyTo', { author });
    button.setAttribute('aria-label', button.title);
    return button;
}

// Only decorate the game's message rows. Keep the original text, links and composer intact.
export function logMentions(body: HTMLElement, t: Text) {
    const doc = body.ownerDocument;
    const list = body.querySelector('#mission_replies');
    if (!list) return () => {};
    const field = () => body.querySelector<HTMLInputElement | HTMLTextAreaElement>(
        '[data-field=reply]:not(.mw-suppressed) #mission_reply_content');
    const self = doc.querySelector<HTMLAnchorElement>('#navbar_profile_link[href^="/profile/"], #navbar-main-collapse a.dropdown-toggle[href^="/profile/"]');
    const name = (profile: Element) => profile.textContent?.trim().replace(/[:：]$/u, '').trim() ?? '';
    function decorate(row: HTMLElement) {
        const profile = row.querySelector<HTMLAnchorElement>('a[href^="/profile/"]');
        const author = profile && name(profile);
        const own = !!profile && !!self && profile.pathname === self.pathname;
        row.toggleAttribute('data-mw-own', own);
        const existing = row.querySelector('.mw-mention');
        if (!author || !field()) {
            existing?.remove();
            return;
        }
        const label = t('native.replyTo', { author });
        if (existing?.getAttribute('aria-label') === label) return;
        const button = mentionButton(doc, t, author);
        button.onclick = () => {
            const input = field();
            if (!input || input.disabled || input.readOnly) return;
            const prefix = '@' + author;
            const draft = input.value;
            if (draft !== prefix && !draft.startsWith(prefix + ' ')) {
                const combined = prefix + ' ' + draft;
                if (input.maxLength < 0 || combined.length <= input.maxLength) {
                    input.setRangeText(prefix + ' ', 0, 0, 'end');
                    input.dispatchEvent(new Event('input', { bubbles: true }));
                }
            }
            const details = input.closest('details');
            if (details) details.open = true;
            input.focus();
            input.setSelectionRange(input.value.length, input.value.length);
        };
        if (existing) existing.replaceWith(button);
        else row.prepend(button);
    }
    const observer = new MutationObserver(records => {
        const changed = new Set<HTMLElement>();
        for (const record of records) {
            if (record.target === list) {
                for (const node of record.addedNodes) if (node instanceof HTMLLIElement) changed.add(node);
            } else {
                const node: Element | null = record.target instanceof Element ? record.target : record.target.parentElement;
                const row: HTMLLIElement | null = node?.closest('li') ?? null;
                if (row && row.parentElement === list) changed.add(row);
            }
        }
        for (const row of changed) decorate(row);
    });
    for (const row of list.querySelectorAll<HTMLElement>(':scope > li')) decorate(row);
    observer.observe(list, { childList: true, subtree: true, characterData: true, attributeFilter: ['href'] });
    return () => {
        observer.disconnect();
        for (const button of list.querySelectorAll('.mw-mention')) button.remove();
        for (const row of list.querySelectorAll('[data-mw-own]')) row.removeAttribute('data-mw-own');
    };
}

import type { Text as Translate } from './types.ts';

export function mentionButton(doc: Document, t: Translate, author: string) {
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'mw-mention';
    button.title = t('native.replyTo', { author });
    button.setAttribute('aria-label', button.title);
    return button;
}

// Live replies can start with a loose "[hh:mm] " text node, followed by
// the profile link and ": message". Keep the game's nodes and original text.
function markHeader(row: HTMLElement, profile: HTMLAnchorElement) {
    if (profile.parentElement !== row) return;
    const doc = row.ownerDocument;
    const before = profile.previousSibling;
    const stamp = before instanceof Text && !before.data.trim() ? before.previousSibling : before;
    if (stamp && /^\s*\[\d{1,2}:\d{2}(?::\d{2})?\]\s*$/u.test(stamp.textContent ?? '')) {
        if (stamp instanceof Text) {
            const wrapper = doc.createElement('span');
            wrapper.className = 'mw-log-time';
            wrapper.dataset.mwWrapped = '';
            stamp.replaceWith(wrapper);
            wrapper.append(stamp);
        } else if (stamp instanceof HTMLSpanElement) stamp.classList.add('mw-log-time');
    }
    const next = profile.nextSibling;
    if (!next || next instanceof HTMLBRElement) return;
    const separator = next instanceof Text && /^\s*[:：]\s*/u.exec(next.data)?.[0];
    const split = doc.createElement('br');
    split.className = 'mw-log-break';
    if (separator) {
        if (separator.length < next.length) {
            next.splitText(separator.length);
            split.dataset.join = '';
        }
        if (!(next.nextSibling instanceof HTMLBRElement)) next.after(split);
    } else profile.after(split);
}

// Only decorate the game's message rows. Keep the original text, links and composer intact.
export function logMentions(body: HTMLElement, t: Translate, mentions = true) {
    const doc = body.ownerDocument;
    const list = body.querySelector('#mission_replies');
    if (!list) return () => {};
    const field = () => body.querySelector<HTMLInputElement | HTMLTextAreaElement>(
        '[data-field=reply]:not(.mw-suppressed) #mission_reply_content');
    const profileLink = () => doc.querySelector<HTMLAnchorElement>('#navbar_profile_link[href^="/profile/"], #navbar-main-collapse a.dropdown-toggle[href^="/profile/"]');
    let self = profileLink();
    const name = (profile: Element) => profile.textContent?.trim().replace(/[:：]$/u, '').trim() ?? '';
    function decorate(row: HTMLElement) {
        const profile = row.querySelector<HTMLAnchorElement>('a[href^="/profile/"]');
        const author = profile && name(profile);
        if (mentions && author) markHeader(row, profile);
        const own = !!profile && !!self && profile.pathname === self.pathname;
        row.toggleAttribute('data-mw-own', own);
        if (!mentions) return;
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
        if (!self?.isConnected && changed.size) self = profileLink();
        for (const row of changed) decorate(row);
    });
    for (const row of list.querySelectorAll<HTMLElement>(':scope > li')) decorate(row);
    observer.observe(list, { childList: true, subtree: true, characterData: true, attributeFilter: ['href'] });
    return () => {
        observer.disconnect();
        for (const split of list.querySelectorAll('.mw-log-break')) {
            const prev = split.previousSibling;
            const next = split.nextSibling;
            if (split.hasAttribute('data-join') && prev instanceof Text && next instanceof Text) {
                prev.appendData(next.data);
                next.remove();
            }
            split.remove();
        }
        for (const time of list.querySelectorAll('.mw-log-time')) {
            if (time.hasAttribute('data-mw-wrapped')) time.replaceWith(...time.childNodes);
            else time.classList.remove('mw-log-time');
        }
        for (const button of list.querySelectorAll('.mw-mention')) button.remove();
        for (const row of list.querySelectorAll('[data-mw-own]')) row.removeAttribute('data-mw-own');
    };
}

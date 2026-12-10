// The site footer's links in the header's help menu (#159, decided 2026-12-09). The desktop covers the page below the
// header, so the footer's entries are out of reach. The help menu already lists most of them (forum, FAQ, leaderboard,
// legal pages); the rest move there: the social links and the switch to the game's other editions. They are the
// game's own links, moved with their handlers (the edition switch calls the game's switchWorld). Nothing is cloned and
// no text is added: a social link shows its own title, an edition its flag with the edition's name as alternative text.

/** A link's target without query, hash or trailing slash, to find entries the help menu already has. */
const target = (link, base) => {
    const url = new URL(link.getAttribute('href') ?? '', base);
    return `${url.host}${url.pathname.replace(/\/+$/u, '')}`;
};

export const footerCss = `
#help_menu > .dropdown-menu > li.lssr-help-social > a::after { content: attr(title); }
#help_menu > .dropdown-menu > li.lssr-help-social > a > img { width: 16px; height: 16px; margin: 0 8px 0 0; vertical-align: -3px; }
#help_menu > .dropdown-menu > li.lssr-help-editions { display: flex; flex-wrap: wrap; gap: 2px; max-width: 220px; padding: 3px 16px; }
#help_menu > .dropdown-menu > li.lssr-help-editions > a { display: inline-flex; padding: 3px; border-radius: var(--lssr-radius, 4px); }
#help_menu > .dropdown-menu > li.lssr-help-editions > a > img { width: 20px; height: auto; }
html[data-lssr-desktop] :is(#footer_hr, footer.footer)[data-lssr-moved] { display: none !important; }
`;

/**
 * Moves the footer's links that the help menu lacks into it, each group after a divider.
 * @param {Document} doc
 * @returns {boolean} Whether the footer's links are in the help menu now (the footer is then hidden).
 */
export function moveFooterLinks(doc) {
    const footer = doc.querySelector('footer.footer');
    const menu = doc.querySelector('#help_menu > .dropdown-menu');
    if (!footer || !menu || footer.hasAttribute('data-lssr-moved')) return false;
    const base = doc.location?.href ?? location.href;
    const known = new Set([...menu.querySelectorAll('a[href]')].map(link => target(link, base)));
    const fresh = links => links.filter(link => {
        const key = target(link, base);
        if (known.has(key)) return false;
        known.add(key);
        return true;
    });
    const divider = () => {
        const item = Object.assign(doc.createElement('li'), { className: 'divider' });
        item.setAttribute('role', 'separator');
        return item;
    };
    const social = fresh([...footer.querySelectorAll('.social-media-links a[href]')]);
    if (social.length) {
        menu.append(divider());
        for (const link of social) {
            const item = Object.assign(doc.createElement('li'), { className: 'lssr-help-social' });
            item.append(link);
            menu.append(item);
        }
    }
    const editions = fresh([...footer.querySelectorAll('a[onclick*="switchWorld"]')]);
    if (editions.length) {
        const item = Object.assign(doc.createElement('li'), { className: 'lssr-help-editions' });
        item.append(...editions);
        menu.append(divider(), item);
    }
    // The other footer links (the legal pages and the like) the menu does not list yet.
    const rest = fresh([...footer.querySelectorAll('a[href]')]);
    if (rest.length) {
        menu.append(divider());
        for (const link of rest) {
            const item = doc.createElement('li');
            item.append(link);
            menu.append(item);
        }
    }
    footer.setAttribute('data-lssr-moved', '');
    doc.getElementById('footer_hr')?.setAttribute('data-lssr-moved', '');
    return true;
}

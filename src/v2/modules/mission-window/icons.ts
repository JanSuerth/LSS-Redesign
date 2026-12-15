// Fixed line icons share the current skin colour. User-defined tab symbols stay literal.
const paths: Record<string, string> = {
    '✎': 'M4 20l5-1L21 7l-4-4L5 15zM14 6l4 4',
    '↻': 'M20 5v6h-6M20 11a8 8 0 1 0-2 7',
    '?': 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 2.8q-1 .4-1 2.2M12 17v.2',
    '↗': 'M14 4h6v6M20 4L9 15M10 5H4v15h15v-6',
    '↶': 'M9 5l-6 6 6 6M3 11h11q7 0 7 8',
    '⚑': 'M2 6h12v11H8m-4 0H2V6m12 3h4l4 5v3h-2m-4 0h-2M8 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0m12 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    '▤': 'M5 10l2-5h10l2 5 2 2v6H3v-6zM5 10h14M6 14h2m8 0h2M5 18v2m14-2v2',
    '♟': 'M15 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 20v-1a8 6 0 0 1 16 0v1M18 5a4 4 0 0 1 0 7m2 3q2 1 2 5',
    '⚙': 'M3 6h6m4 0h8M3 12h12m4 0h2M3 18h3m4 0h11M9 4v4h4V4zM15 10v4h4v-4zM6 16v4h4v-4z',
    '✉': 'M3 5h18v14H3zM3 6l9 7 9-7',
    '✓': 'M4 12l5 5L20 6',
};

export function lineIcon(host: HTMLElement) {
    const path = paths[host.textContent ?? ''];
    if (typeof path !== 'string') return;
    const doc = host.ownerDocument;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = doc.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('mw-symbol');
    const shape = doc.createElementNS(ns, 'path');
    shape.setAttribute('d', path);
    svg.append(shape);
    host.replaceChildren(svg);
}

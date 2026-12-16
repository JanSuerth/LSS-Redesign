// The preview needs the game's CSS hooks without introducing its IDs into the document.
export function previewNode<T extends HTMLElement>(node: T, name: string) {
    node.dataset.mweNode = name;
    return node;
}

export function previewSelectors(css: string) {
    // Match CSS selectors, leaving declaration values such as hex colours alone.
    return css.replace(/([^{}]+)\{/gu, (rule, prelude: string) => {
        if (prelude.trimStart().startsWith('@')) return rule;
        return prelude.replace(/#([\w-]+)|\[id(\^?=[^\]]+)\]/gu,
            (_, id: string | undefined, attribute: string | undefined) =>
                id ? `:is(#${id},[data-mwe-node="${id}"])` : `[data-mwe-node${attribute}]`) + '{';
    });
}

export function previewElements(doc: Document) {
    function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', caption = '') {
        return Object.assign(doc.createElement(tag), { className, textContent: caption });
    }
    function button(caption: string, className = 'btn btn-default btn-sm') {
        return Object.assign(element('button', className, caption), { type: 'button', inert: true });
    }
    function search(placeholder: string, className = 'form-control') {
        return Object.assign(element('input', className), { type: 'search', placeholder, inert: true });
    }
    return { element, button, search };
}

// The panel desktop (#167). This skeleton only marks the overview; #168 builds the tiling desktop here.

/** @type {import('../../core/modules.js').Module} */
export const desktop = {
    id: 'desktop',
    pages: ['overview'],
    start({ document }) {
        document.documentElement.dataset.lssrDesktop = 'skeleton';
    },
};

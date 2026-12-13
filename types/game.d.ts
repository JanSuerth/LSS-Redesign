// Globals the game page provides to the layout. Only what the layout reads is declared.
interface Window {
    /** The game's Leaflet map on the overview. */
    map: any;
}

// Defined by the shared v2 bundler for both development and signed releases.
declare const LSSR_CHANNEL: 'development' | 'beta' | 'stable';
declare const LSSR_VERSION: string;

// Supplied only by installers with in-game channel switching.
declare const LSSR_CHANNELS: {
    watch(listener: () => void): void;
    previewReady?(): boolean;
    selected(): 'stable' | 'beta';
    choose(target: 'stable' | 'beta'): Promise<boolean>;
};

// Globals the game page provides to the layout. Only what the layout reads is declared.
interface Window {
    /** The game's Leaflet map on the overview. */
    map: any;
}

// Defined by the shared v2 bundler for both development and signed releases.
declare const LSSR_CHANNEL: 'development' | 'nightly' | 'stable';
declare const LSSR_VERSION: string;
declare const LSSR_NOTES: readonly string[];
declare const LSSR_NOTES_ID: string;

// Supplied only by installers with in-game channel switching.
declare const LSSR_CHANNELS: {
    watch(listener: () => void): void;
    autoCheck?(): boolean;
    setAutoCheck?(enabled: boolean): void;
    check?(): Promise<{ channel: 'stable' | 'nightly'; version: string } | undefined>;
    previewReady?(): boolean;
    selected(): 'stable' | 'nightly';
    choose(target: 'stable' | 'nightly'): Promise<boolean>;
};

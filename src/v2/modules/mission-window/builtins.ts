import type { Group, Item, Layout, Panel, Text, Tree } from './types.ts';

const row = (sizes: string[], ...children: Tree[]): Group => ({ kind: 'row', sizes, children });
const column = (sizes: string[], ...children: Tree[]): Group => ({ kind: 'column', sizes, children });
const tabs = (names: string[], icons: string[], ...children: Tree[]): Group =>
    ({ kind: 'tabs', names: names.map(name => '@tab.' + name), icons, children });

/** New objects on every read so editing a draft never changes the shipped presets. */
export function builtins(t: Text): Layout[] {
    const make = (id: string, root: Tree, navigation: Layout['navigation'] = 'footer'): Layout =>
        ({ id, name: t('preset.' + id), root, navigation });
    const panel = (panel: Panel): Item => ({ kind: 'panel', panel });
    const compact = (id: Panel): Item => ({ ...panel(id), view: 'compact' });
    const info = (): Item => ({ ...panel('info'), hidden: ['patients'] });
    const people = (view = 'compact') => column(['2fr', '1fr', '1fr'],
        { ...panel('patients'), view },
        { ...panel('care'), view }, { ...panel('prisoners'), view });
    const help = () => tabs(['help', 'requirements'], ['?', '✓'], panel('help'), panel('requirements'));
    const fleet = (status: Item['status'] = 'square') => column(['auto', 'auto', 'auto', '1fr'],
        { ...panel('dispatch'), buttonStyle: 'mixed', styles: { next: 'icons', alliance: 'icons', clear: 'icons' },
            order: ['suggest', 'clear', 'dispatch', 'next', 'alliance', 'firstResponder'] }, compact('selection'), { ...compact('aao'), aaoExpanded: true },
        { ...compact('vehicles'), status, collapsed: ['distance'] });
    const simFleet = () => {
        const [bar, selection, rules, vehicles] = fleet().children as Item[];
        for (const item of [bar, selection, rules, vehicles]) item.simMode = true;
        rules.aaoExpanded = false;
        vehicles.columns = ['status', 'vehicle', 'station', 'time', 'check'];
        return column(['auto', 'auto', '1fr'], row(['2fr', '3fr'], selection, bar), rules, vehicles);
    };
    const assigned = (status: Item['status'] = 'square'): Item => ({ ...compact('assigned'), status });
    const native = column(['1fr', 'auto'], row(['1fr', '1fr'],
        column(['auto', 'auto', 'auto', '1fr'], panel('aao'), panel('missing'), info(),
            tabs(['assigned', 'help', 'requirements'], [], panel('assigned'), panel('help'), panel('requirements'))),
        column(['auto', '7fr', '3fr'], panel('selection'), { ...panel('vehicles'), collapsed: ['distance'] },
            tabs(['log', 'people', 'actions'], [], panel('log'), people('native'), panel('actions')))),
    panel('dispatch'));
    const sim = row(['3fr', '7fr'], column(['auto', 'auto', '1fr', '1fr', 'auto'],
        { ...panel('info'), hidden: ['personnel'] }, compact('missing'), help(), compact('care'), panel('situation')),
        { ...tabs(['assigned', 'vehicles', 'people', 'actions', 'log'], ['⚑', '▤', '♟', '⚙', '✉'],
            assigned(), simFleet(), column(['3fr', '1fr'],
                { ...compact('patients'), peopleCollapsed: ['details'] }, compact('prisoners')),
            { ...compact('actions'), quickPosition: 'header',
                columns: ['requests', 'recall', 'unitRecall', 'groupRecall', 'distance', 'load', 'share', 'reload', 'help', 'finish'],
                quick: ['reload', 'help', 'share', 'recall'] }, { ...compact('log'), templateMode: 'menu' }),
            initial: 1, tabMode: 'individual', modes: Array(5).fill('responsive') });
    const small = row(['1fr', '3fr'], column(['auto', 'auto', '1fr'], { ...info(), view: 'compact' }, compact('missing'), help()),
        tabs(['vehicles', 'assigned', 'people', 'actions', 'log'], ['▤', '⚑', '♟', '⚙', '✉'],
            fleet('native'), assigned('native'), people(), compact('actions'), compact('log')));
    const wide = row(['3fr', '5fr', '4fr'],
        column(['auto', 'auto', '1fr', '1fr'], info(), compact('missing'), help(), tabs(['log', 'actions'], [], panel('log'), panel('actions'))),
        fleet(), column(['1fr', '1fr'], assigned(), people()));
    return [make('native', native), { ...make('sim', sim, 'header'), simMode: true }, make('compact', small), make('overview', wide, 'header')];
}

    const panelDefinitions = [
        ['missions', 'missions-panel-body', 'list-alt'],
        ['buildings', 'building_panel_body', 'home'],
        ['chat', 'chat_panel_body', 'comment'],
        ['radio', 'radio_panel_body', 'signal'],
    ];
    const panels = panelDefinitions.map(([id, scrollId, icon]) => ({
        id, scrollId, icon, node: document.getElementById(`${id}_outer`),
    })).filter(({ node }) => documentBody.contains(node));
    if (panels[0]?.id !== 'missions' || panels.length < 2) return;

    // Section names in the radio list: requests to speak first, then other messages. Like the mission head labels,
    // they follow the game's language and fall back to the player's language.
    const radioLabelSets = { de: ['Sprechwünsche', 'Meldungen'], en: ['Requests to speak', 'Messages'], nl: ['Spraakaanvragen', 'Meldingen'] };
    const radioLabels = radioLabelSets[document.documentElement.lang.toLowerCase().split(/[-_]/)[0]] ?? radioLabelSets[language];


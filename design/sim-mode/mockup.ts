declare const marked: { parse(text: string): string };

const S: Record<string, string | undefined> = {fix:'on',page:'mock',view:'fz',theme:'dark',lang:'de',w:'1240',st:'y',...Object.fromEntries(new URLSearchParams(location.search))};
const q = { get: (k: string) => k==='own'?(S.own0==='1'?'0':null):(S[k]??null)};
// Injected after render: replaces German UI text for the language stress test.
function applyLang(lang: string) {
  const D: Record<string, [string, string][] | undefined> = {
  en: [
    ['Senden: Einsatz + Verbandschat','Send: mission + alliance chat'],['Senden: nur Einsatz','Send: mission only'],['Im Verbandschat posten','Post in alliance chat'],['Rückmeldung schreiben …','Write a reply …'],['Strg+Enter','Ctrl+Enter'],['Vorlagen','Templates'],['Antworten','Reply'],
    ['Betreuungs- und Verpflegungsausstattung','Care and catering equipment'],['Alle eigenen rückalarmieren','Recall all own units'],['Sprechwunsch bearbeiten','Handle transport request'],
    ['Mehr Fahrzeuge laden','Load more vehicles'],['Fahrzeug oder Wache suchen','Search vehicle or station'],['Passt zum Bedarf','Matches requirements'],['nicht unter den geladenen Fahrzeugen','not among the loaded vehicles'],
    ['Fahrzeuganzeige begrenzt','Vehicle list limited'],['Fahrzeuge geladen, das Spiel hält weitere zurück','vehicles loaded, the game holds back more'],['gilt für die nächste Alarmierung','applies to the next dispatch'],
    ['Mit Sondersignal','Lights and siren'],['Ohne Sondersignal','No lights or siren'],['Zum Tab Patienten','Open Patients tab'],['mit offenem Bedarf','with open needs'],['in Behandlung','in treatment'],
    ['müssen versorgt werden','need care'],['Betreuungshelfer','Care helpers'],['Verpflegungshelfer','Catering helpers'],['Lage vor Ort','Situation on scene'],['vor Ort + anfahrend','on scene + en route'],
    ['Atemschutz-Personal','SCBA personnel'],['Löschfahrzeuge','Fire engines'],['Drehleiter','Aerial ladder'],['Patienten & Betroffene','Patients & affected people'],['Wir benötigen','We need'],
    ['Unbearbeitet','Unattended'],['In Bearbeitung','In progress'],['Bedarf erfüllt','Requirements met'],['Vorheriger','Previous'],['Nächster','Next'],['Freigeben','Share'],['Abschließen','Finish now'],['Restzeit','Time left'],
    ['Im Einsatz','Assigned'],['Fahrzeuge','Vehicles'],['Patienten','Patients'],['Maßnahmen','Actions'],['Dokumentation','Log'],['Vorgemerkt','Selected'],['danach fehlt','still missing then'],['Vorschlag','Suggest'],['Alarmieren','Dispatch'],
    ['AAO filtern …','Filter ARR …'],['AAO','ARR'],['Passend','Matching'],['Feuer','Fire'],['Rettung','EMS'],['Polizei','Police'],['Eigene','Custom'],['weitere','more'],['Verfügbar','Available'],
    ['Einsatzort','Location'],['Kategorie','Category'],['Verband','Alliance'],['freigegeben','shared'],['Entstanden','Origin'],['bei Wache','at station'],['Bedarf','Requirements'],['anfahrend','en route'],['erfüllt','met'],['fehlt','missing'],
    ['Anfahrt','Response'],['gesamt','total'],['Betreuung','Care'],['Betroffene','affected people'],['Einsatzkräfte','responders'],['Wasser','Water'],['Personal','Personnel'],['Ausrüstung','Equipment'],['Schaum','Foam'],['fehlen','missing'],
    ['Besatzung','Crew'],['Verlauf','Progress'],['Ausrücken','Departs'],['Ankunft','Arrives'],['vor Ort','on scene'],['Kräfte','personnel'],['Fahrzeug','Vehicle'],['Wache','Station'],['Behandlung','Treatment'],['wartet','waiting'],['gestoppt','stopped'],['läuft','running'],
    ['Sprechwünsche','Transport requests'],['Rückalarm','Recall'],['Offen','Open'],['Einsatz','Mission'],['Alle','All']],
  nl: [
    ['Senden: Einsatz + Verbandschat','Verzenden: inzet + teamchat'],['Senden: nur Einsatz','Verzenden: alleen inzet'],['Im Verbandschat posten','In teamchat plaatsen'],['Rückmeldung schreiben …','Terugmelding schrijven …'],['Strg+Enter','Ctrl+Enter'],['Vorlagen','Sjablonen'],['Antworten','Beantwoorden'],
    ['Betreuungs- und Verpflegungsausstattung','Verzorgings- en hygiëne-uitrusting'],['Alle eigenen rückalarmieren','Alle eigen eenheden terugalarmeren'],['Sprechwunsch bearbeiten','Spraakaanvraag afhandelen'],
    ['Mehr Fahrzeuge laden','Meer voertuigen laden'],['Fahrzeug oder Wache suchen','Voertuig of post zoeken'],['Passt zum Bedarf','Past bij benodigdheden'],['nicht unter den geladenen Fahrzeugen','niet bij de geladen voertuigen'],
    ['Fahrzeuganzeige begrenzt','Voertuigweergave beperkt'],['Fahrzeuge geladen, das Spiel hält weitere zurück','voertuigen geladen, het spel houdt er meer achter'],['gilt für die nächste Alarmierung','geldt voor de volgende alarmering'],
    ['Mit Sondersignal','Prio 1'],['Ohne Sondersignal','Prio 2'],['Zum Tab Patienten','Naar tabblad Patiënten'],['mit offenem Bedarf','met openstaande behoefte'],['in Behandlung','in behandeling'],
    ['müssen versorgt werden','moeten worden verzorgd'],['Betreuungshelfer','Verzorgers'],['Verpflegungshelfer','Hygiënemedewerkers'],['Lage vor Ort','Situatie ter plaatse'],['vor Ort + anfahrend','ter plaatse + onderweg'],
    ['Atemschutz-Personal','Ademluchtdragers'],['Löschfahrzeuge','Tankautospuiten'],['Drehleiter','Hoogwerkers'],['Patienten & Betroffene','Patiënten & getroffenen'],['Wir benötigen','Wij hebben nodig'],
    ['Unbearbeitet','Onbehandeld'],['In Bearbeitung','In behandeling'],['Bedarf erfüllt','Benodigdheden gedekt'],['Vorheriger','Vorige'],['Nächster','Volgende'],['Freigeben','Vrijgeven'],['Abschließen','Direct afronden'],['Restzeit','Resterende tijd'],
    ['Im Einsatz','Ingezet'],['Fahrzeuge','Voertuigen'],['Patienten','Patiënten'],['Maßnahmen','Maatregelen'],['Dokumentation','Documentatie'],['Vorgemerkt','Geselecteerd'],['danach fehlt','daarna ontbreekt nog'],['Vorschlag','Voorstel'],['Alarmieren','Alarmeren'],
    ['AAO filtern …','Uitrukvoorstellen filteren …'],['AAO','Uitrukvoorstel'],['Passend','Passend'],['Feuer','Brandweer'],['Rettung','Ambulance'],['Polizei','Politie'],['Eigene','Eigen'],['weitere','meer'],['Verfügbar','Beschikbaar'],
    ['Einsatzort','Locatie'],['Kategorie','Categorie'],['Verband','Team'],['freigegeben','gedeeld'],['Entstanden','Ontstaan'],['bei Wache','bij post'],['Bedarf','Benodigdheden'],['anfahrend','onderweg'],['erfüllt','gedekt'],['fehlt','ontbreekt'],
    ['Anfahrt','Aanrijden'],['gesamt','totaal'],['Betreuung','Verzorging'],['Betroffene','getroffenen'],['Einsatzkräfte','hulpverleners'],['Wasser','Water'],['Personal','Personeel'],['Ausrüstung','Uitrusting'],['Schaum','Schuim'],['fehlen','ontbreken'],
    ['Besatzung','Bemanning'],['Verlauf','Verloop'],['Ausrücken','Uitrukken'],['Ankunft','Aankomst'],['vor Ort','ter plaatse'],['Kräfte','hulpverleners'],['Fahrzeug','Voertuig'],['Wache','Post'],['Behandlung','Behandeling'],['wartet','wacht'],['gestoppt','gestopt'],['läuft','loopt'],
    ['Sprechwünsche','Spraakaanvragen'],['Rückalarm','Terugalarmeren'],['Offen','Open'],['Einsatz','Inzet'],['Alle','Alle']],
  ja: [
    ['Vorheriger','前へ'],['Nächster','次へ'],['Freigeben','共有'],['Abschließen','即時完了'],['Restzeit','残り時間'],['In Bearbeitung','対応中'],['Unbearbeitet','未対応'],['Bedarf erfüllt','要件達成'],
    ['Im Einsatz','出動中'],['Fahrzeuge','車両'],['Patienten','傷病者'],['Maßnahmen','措置'],['Dokumentation','記録'],['Alarmieren','出動指令'],['Vorgemerkt','選択済み'],['Vorschlag','提案'],
    ['Kellerbrand im Mehrfamilienhaus','集合住宅の地下室火災'],['Musterstraße 12, 12345 Beispielstadt','東京都千代田区丸の内1-9-1'],['FW Beispielstadt-Mitte','中央消防署'],['Lage vor Ort','現場の状況'],['Betreuung','救護'],['Bedarf','要件'],['Einsatz','出動']],
  long: [
    ['Kellerbrand im Mehrfamilienhaus','Brand in einem Kraftstofflager mit Gefahrstoffaustritt und vermissten Personen'],['Musterstraße 12, 12345 Beispielstadt','Bürgermeister-Hauptmann-Straße 123a, 67433 Neustadt an der Weinstraße'],
    ['FW Beispielstadt-Mitte','Freiwillige Feuerwehr Beispielstadt-Nord Löschzug 3'],['FW Nordwache','Freiwillige Feuerwehr Oberhausen-Rheinhausen Nord'],['Spieler A','Feuerwehrfreund_Rheinland-Pfalz_112'],['Spieler B','Leitstelle_Kreis_Südwestpfalz'],
    ['HLF 20 / 2','HLF 20 Florian Beispielstadt 3/46-2'],['HLF 20 / 1','HLF 20 Florian Beispielstadt 3/46-1'],['TLF 3000','TLF 3000 Florian Oberhausen 2/23'],['~ 1.250','~ 125.000'],['RW Süd','Rettungswache Beispielstadt-Süd (Tag)']]
  };
  const pairs = D[lang]; if (!pairs) return;
  const sorted = [...pairs].sort((a, b) => b[0].length - a[0].length);
  const w = document.createTreeWalker(document.querySelector('.win')!, NodeFilter.SHOW_TEXT);
  const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
  for (const n of nodes) { let t = n.nodeValue; if (!t?.trim()) continue;
    // replace whole-word occurrences, longest first, using placeholders to avoid double replacement
    const ph: string[] = []; for (const [a, b] of sorted) { if (t.includes(a)) { t = t.split(a).join('\u0000' + ph.length + '\u0001'); ph.push(b); } }
    n.nodeValue = t.replace(/\u0000(\d+)\u0001/g, (_match: string, index: string) => ph[Number(index)]); }
  document.documentElement.lang = lang === 'long' ? 'de' : lang;
}

function render(){
const theme=q.get('theme')||'dark', view=q.get('view')||'fz', vs=q.get('vs')==='1', cf=q.get('confirm')==='1', ally0=q.get('own')==='0', plan=q.get('plan')==='1';
document.body.classList.toggle('lt',theme==='light');

const s = (n: number, fg?: string) => `<div class="s" style="background:var(--fms${n});color:${fg||'#000'}">${n}</div>`;
const left=`
<div class="left">
  <div class="lrail"><button title="Einsatz"><i class="ph-fill ph-fire"></i></button><button title="Bedarf: 3 fehlen" class="r"><i class="ph ph-list-checks"></i><em>3</em></button><button title="Anfahrt: mit Sondersignal" class="r"><b>S</b></button><button title="Patienten: 3 mit offenem Bedarf" class="r"><i class="ph ph-users"></i><em>3</em></button><button title="Betreuung: 2 fehlen" class="r"><i class="ph ph-hand-heart"></i><em>2</em></button><button title="Lage vor Ort"><i class="ph ph-drop"></i></button><span class="sp"></span><button title="Spalte ausklappen"><i class="ph ph-sidebar-simple"></i></button></div>
  <div class="sh">Einsatz</div>
  <div class="sb">
    <div class="title"><div class="ic"><i class="ph-fill ph-fire"></i></div><div><b>Kellerbrand im Mehrfamilienhaus</b><small>Brand · Feuerwehr<span class="tl">+ Erweiterung: Atemschutz</span></small></div><i class="ph ph-question" style="margin-left:auto;color:var(--mut)" title="Hilfe zu diesem Einsatz"></i></div>
    <div class="fld"><span class="l">Einsatzort</span>Musterstraße 12, 12345 Beispielstadt</div>
    <div class="row2"><div class="fld"><span class="l">Credits</span><b>~ 1.250</b><i class="ph ph-coins lk" style="color:var(--warning)"></i></div><div class="fld"><span class="l">Kategorie</span>Brand</div></div>
    <div class="row2"><div class="fld"><span class="l">Verband</span>freigegeben<i class="ph ph-check lk" style="color:var(--success)"></i></div><div class="fld"><span class="l">Patienten</span>5 · Gef. 0</div></div>
    <div class="fld fo"><span class="l">Entstanden bei Wache</span><b style="font-weight:600">FW Beispielstadt-Mitte</b><i class="ph ph-buildings lk"></i></div>
  </div>
  ${plan?`<div class="sh alert">Bedarf · bis Beginn vor Ort <small>`:`<div class="sh alert">Bedarf <small>`}<span style="color:var(--error)"><i class="ph ph-x-circle"></i> fehlt</span> · <span style="color:var(--warning)"><i class="ph ph-clock"></i> anfahrend</span> · <span style="color:var(--success)"><i class="ph ph-check-circle"></i> erfüllt</span></small></div>
  <div class="sb"><table class="need">
    <tr><td><i class="ph ph-check-circle" style="color:var(--success)"></i>Löschfahrzeuge</td><td class="ok">2 / 2</td></tr>
    <tr><td><i class="ph ph-clock" style="color:var(--warning)"></i>Drehleiter</td><td class="pend">0+1 / 1</td></tr>
    <tr><td><i class="ph ph-x-circle" style="color:var(--error)"></i>ELW 1</td><td class="miss">0 / 1</td></tr>
    <tr><td><i class="ph ph-x-circle" style="color:var(--error)"></i>Atemschutz-Personal</td><td class="miss">6 / 12</td></tr>
    <tr><td><i class="ph ph-clock" style="color:var(--warning)"></i>RTW</td><td class="pend">1+1 / 3</td></tr>
  </table></div>
  <div class="sh">Anfahrt <small>gilt für die nächste Alarmierung</small></div>
  <div class="sb"><div class="seg"><div class="sg sig on"><span class="k">S</span>Mit Sondersignal</div><div class="sg nos"><span class="k">–</span>Ohne Sondersignal</div></div></div>
  <div class="sh">Patienten <a class="tlink">Zum Tab Patienten <i class="ph ph-arrow-right"></i></a></div>
  <div class="sb"><div class="psum"><span>5 gesamt</span><span>2 in Behandlung</span><span class="r">3 mit offenem Bedarf</span></div></div>
  <div class="sh">Betreuung <small><i class="ph ph-info"></i></small></div>
  <div class="sb">
    <div class="care"><i class="ph ph-hand-heart"></i><span><b>148</b> Betroffene und <b>202</b> Einsatzkräfte müssen versorgt werden</span></div>
    <table class="need">
      <tr><td><i class="ph ph-x-circle" style="color:var(--error)"></i>Betreuungshelfer</td><td class="miss">8 / 22</td></tr>
      <tr><td><i class="ph ph-clock" style="color:var(--warning)"></i>Verpflegungshelfer</td><td class="pend">2+2 / 4</td></tr>
      <tr><td><i class="ph ph-x-circle" style="color:var(--error)"></i>Betreuungs- und Verpflegungsausstattung</td><td class="miss">0 / 2</td></tr>
    </table>
  </div>
  <div class="sh">Lage vor Ort <small>vor Ort + anfahrend</small></div>
  <div class="sb">
    <div class="wl"><i class="ph-fill ph-drop"></i>Wasser <b>9.600 / 12.000 l/min</b><span class="miss">fehlen 2.400</span></div>
    <div class="wbar"><i style="width:62%"></i><i class="p" style="width:18%"></i></div>
    <div class="kv">
      <span>Personal</span><div class="mini"><span>FW 18</span><span>RD 3</span><span>POL 0</span></div>
      <span>Ausrüstung</span><div class="mini"><span class="ok">Schaum 1/1</span><span class="miss">Atemschutz 6/12</span></div>
    </div>
  </div>
</div>`;
const tabs = (on: string) => `
<div class="tabs">
  <div class="tab ${on==='ein'?'on':''} ${on!=='ein'?'alarm':''}"><i class="ph ph-truck"></i><span class="lb">Im Einsatz</span> <span class="cnt">6</span><span class="cnt e">1× 5</span></div>
  <div class="tab ${on==='fz'?'on':''}"><i class="ph ph-binoculars"></i><span class="lb">Fahrzeuge</span> <span class="cnt w">23</span></div>
  <div class="tab ${on==='pat'?'on':''}"><i class="ph ph-users"></i><span class="lb">Patienten</span> <span class="cnt e">3</span></div>
  <div class="tab ${on==='mn'?'on':''}"><i class="ph ph-list-checks"></i><span class="lb">Maßnahmen</span> <span class="cnt e">1</span></div>
  <div class="tab ${on==='doc'?'on':''}"><i class="ph ph-notebook"></i><span class="lb">Dokumentation</span> <span class="cnt">2</span></div>
</div>`;
const alarmBtns=`<span class="aura"><button class="btn y"><i class="ph ph-siren"></i>Alarmieren</button></span><span class="aura bl"><button class="btn b sq" title="Alarmieren und weiter (W)"><i class="ph ph-arrow-right"></i></button></span><span class="aura gr"><button class="btn g sq" title="Alarmieren und im Verband freigeben (V)"><i class="ph ph-users-three"></i></button></span><span class="vsep"></span><span class="frg"><button class="btn fr" title="First Responder: nächstes passendes Fahrzeug alarmieren und weiter (F)"><i class="ph-fill ph-lightning"></i>FR</button><button class="btn fr sq" title="First Responder + im Verband freigeben (Shift+F)"><i class="ph-fill ph-lightning"></i><i class="ph ph-users-three" style="font-size:12px;margin-left:-3px"></i></button></span>`;
const A = (n: string, o: { c?: string; bg?: string; fg?: string; d?: string; k?: string } = {}) => `<button class="ab1 ${o.c||''}" ${o.bg?`style="background:${o.bg};color:${o.fg||'#fff'}"`:''} title="${n}"><i class="dot ${o.d||''}"></i><span class="nm">${n}</span>${o.k?`<kbd>${o.k}</kbd>`:''}</button>`;
const aaoPanel=`<div class="aaop">
  <div class="ah"><span class="l"><i class="ph ph-stack"></i>AAO</span>
    <span class="at on">Passend <small>6</small></span><span class="at">Feuer <small>48</small></span><span class="at">Rettung <small>21</small></span><span class="at">Polizei <small>19</small></span><span class="at">Eigene <small>17</small></span><span class="at">Alle <small>105</small></span>
    <div class="as"><i class="ph ph-magnifying-glass"></i>AAO filtern …</div>
    </div>
  <div class="abx">
    ${A('Kellerbrand',{c:'sug',bg:'#b3261e',k:'K'})}${A('+ DLK',{k:'D'})}${A('+ ELW 1',{bg:'#1f5fa8',k:'E'})}${A('+ Atemschutz (GW-A)',{d:'part'})}${A('RTW',{bg:'#e8e8e8',fg:'#b3261e',k:'R'})}${A('NEF',{d:'part'})}
    ${A('Brand in Industrieanlage mit Gefahrstoffaustritt – Vollalarm inkl. ABC-Zug',{bg:'#5b2a86'})}${A('FwK + Schaum',{d:'no',c:'na'})}${A('Großbrand 2. Alarm',{bg:'#c75b00'})}${A('THW Beleuchtung',{d:'no',c:'na',bg:'#003399'})}
    <button class="ab1 more"><i class="ph ph-caret-down"></i>99 weitere</button>
  </div>
</div>`;
const V = (n: string, typ: string, w: string, eta: string, km: string, why: string, c?: string) => `<div class="u sugg ${c||''}">${s(2)}<div class="n"><b>${n}</b><span class="vtag">Vorschlag</span><small>${typ} · für ${why}</small></div><div>${w}</div><div class="e"><b>${eta}</b> · ${km}</div><div class="x rm"><i class="ph ph-minus-circle"></i></div></div>`;
const vsList=`<div class="grid">
    ${V('ELW 1','ELW 1','FW Mitte','~3 min','1,8 km','ELW 1 · nächster')}
    ${V('TLF 3000','TLF · 6 AS','FW Mitte','~3 min','1,8 km','Atemschutz 6/6')}
    ${V('DLK 23/12','DLK','FW Mitte','~3 min','1,8 km','Drehleiter (anfahrend zählt)')}
    ${V('RTW 3','RTW','RW Süd','~7 min','5,1 km','RTW 1/2 · nächster')}
    <div class="u gap"><div class="s" style="background:var(--b300);color:var(--mut)">–</div><div class="n"><b>RTW</b><small>nicht unter den geladenen Fahrzeugen</small></div><div></div><div class="e"><button class="btn" style="height:24px"><i class="ph ph-arrow-clockwise"></i>Mehr laden</button></div><div class="x"></div></div>
  `;
const fz=`
<div class="pane pfz" style="grid-template-rows:44px auto auto 44px 1fr">
  <div class="bar"><span class="t">Vorgemerkt</span><span class="cnt">${vs?'7':'3'}</span>${vs?`<span class="vg">danach fehlt <span class="miss">1 RTW</span></span>`:`<span class="vg">danach fehlt <span class="miss">6 AS · 1 RTW</span></span>`}<span class="sp"></span>
    <button class="btn vs"><i class="ph ph-magic-wand"></i>Vorschlag</button><button class="btn" title="Leeren"><i class="ph ph-eraser"></i></button>${alarmBtns}</div>
  ${aaoPanel}
  ${vs?vsList:`<div class="grid">
    <div class="u">${s(2)}<div class="n"><b>DLK 23/12</b><small>DLK</small></div><div>FW Mitte</div><div class="e"><b>~3 min</b> · 1,8 km</div><div class="x rm"><i class="ph ph-minus-circle"></i></div></div>
    <div class="u">${s(2)}<div class="n"><b>ELW 1</b><small>ELW 1</small></div><div>FW Mitte</div><div class="e"><b>~3 min</b> · 1,8 km</div><div class="x rm"><i class="ph ph-minus-circle"></i></div></div>
    <div class="u">${s(2)}<div class="n"><b>GW-A</b><small>GW-A · 4 Atemschutz</small></div><div>FW Nordwache</div><div class="e"><b>~6 min</b> · 4,3 km</div><div class="x rm"><i class="ph ph-minus-circle"></i></div></div>
  `}</div>
  <div class="filt"><span class="t" style="font-weight:700;margin-right:4px">Verfügbar</span><span class="chip on">Passt zum Bedarf</span><span class="chip">Alle</span><span class="chip">FW</span><span class="chip">RD</span><span class="chip">POL</span><span class="chip">THW</span><div class="search"><i class="ph ph-magnifying-glass"></i>Fahrzeug oder Wache suchen</div></div>
  <div class="grid">
    <div class="gh"><span></span><span>Fahrzeug</span><span>Wache</span><span>Anfahrt</span><span></span></div>
    <div class="grp">FW Beispielstadt-Mitte · 1,8 km</div>
    <div class="u fit">${s(1,'#fff')}<div class="n"><b>TLF 3000</b><small>TLF · 6 Atemschutz</small></div><div>FW Mitte</div><div class="e"><b>~3 min</b> · 1,8 km</div><div class="x add"><i class="ph ph-plus-circle"></i></div></div>
    <div class="grp">FW Nordwache · 4,3 km</div>
    <div class="u fit">${s(2)}<div class="n"><b>HLF 20 / 2</b><small>HLF · 6 Atemschutz</small></div><div>FW Nordwache</div><div class="e"><b>~6 min</b> · 4,3 km</div><div class="x add"><i class="ph ph-plus-circle"></i></div></div>
    <div class="grp">RW Süd · 5,1 km</div>
    <div class="u fit">${s(2)}<div class="n"><b>RTW 3</b><small>RTW</small></div><div>RW Süd</div><div class="e"><b>~7 min</b> · 5,1 km</div><div class="x add"><i class="ph ph-plus-circle"></i></div></div>
    <div class="u">${s(2)}<div class="n"><b>NEF 1</b><small>NEF</small></div><div>RW Süd</div><div class="e"><b>~7 min</b> · 5,1 km</div><div class="x add"><i class="ph ph-plus-circle"></i></div></div>
    <div class="more-v"><i class="ph ph-info"></i><span>Fahrzeuganzeige begrenzt · <b>23</b> Fahrzeuge geladen, das Spiel hält weitere zurück</span><button class="btn"><i class="ph ph-arrow-clockwise"></i>Mehr Fahrzeuge laden</button></div>
  </div>
</div>`;
const hv=q.get('hover')==='1';
const RR = (st: number, fg: string, c: string, name: string, type: string, station: string,
    crew: number, maxc: number, verlauf: string, own: boolean, owner?: string, cls?: string) => `<div class="u ${cls||''}"><div class="s" style="background-color:var(--fms${st});color:${fg}">${st}</div><span class="cc">${c?`<span class="cb" title="${c}">C</span>`:''}</span><div class="n"><b>${name}${own?'':`<span class="own ${hv&&owner==='Spieler A'?'hv':''}" title="${owner}"><i class="ph ph-user"></i>${hv&&owner==='Spieler A'?`<em>${owner}</em>`:''}</span>`}</b><small>${type}</small></div><div>${own?`<a class="ulink">${station}</a>`:`<span class="fst">${station}</span>`}</div><div class="crew${crew<maxc?' low':''}" title="Besatzung ${crew} von max. ${maxc}"><i class="ph ph-users"></i>${crew}<small>/${maxc}</small></div><div>${verlauf}</div><div class="x">${own?'<i class="ph ph-arrow-u-up-left" title="Rückalarmieren"></i>':''}</div></div>`;
const AN = (x: string) => `<span class="chp an"><small>Ankunft</small>${x}</span>`;
const ein=`
<div class="pane" style="grid-template-rows:${plan?"44px auto 1fr":"44px 1fr"}">
  <div class="bar"><span class="t">Im Einsatz</span><span class="m">5 anfahrend · 3 vor Ort · 47 Kräfte</span><span class="sp"></span><button class="btn"><i class="ph ph-arrow-u-up-left"></i>Alle eigenen rückalarmieren</button></div>
  ${plan?`<div class="plan"><i class="ph ph-calendar-check" style="color:var(--info)"></i>Geplanter Einsatz: Alle Fahrzeuge müssen bis <b>18:30 Uhr</b> vor Ort sein, sonst scheitert er ohne Credits.</div>`:''}<div class="grid wc">
    <div class="gh"><span></span><span></span><span>Fahrzeug</span><span>Wache</span><span>Besatzung</span><span>Verlauf</span><span></span></div>
    ${RR(5,'#fff','','RTW 1','RTW · Sprechwunsch','RW Süd',2,2,'<button class="btn r"><i class="ph ph-chat-circle-dots"></i>Sprechwunsch bearbeiten</button>',true,'','s5row')}
    <div class="grp">Vor Ort · 3</div>
    ${RR(4,'#000','','LF 20','LF','FW Mitte',9,9,'<span class="e">vor Ort</span>',true)}
    ${RR(4,'#000','','HLF 20','HLF','FW Mitte',8,9,'<span class="e">vor Ort</span>',true)}
    ${RR(4,'#000','','TLF 4000','TLF','FW Hafen',3,3,'<span class="e">vor Ort</span>',false,'Spieler B')}
    <div class="grp">Anfahrt · 5</div>
    ${RR(3,'#000','Alarmiert · rückt aus in 2:40','HLF 20 / 1','HLF · alarmiert','FW Nordwache',6,9,`<span class="chp aus"><small>Ausrücken</small>2:40</span>${AN('5:10')}${plan?'<span class="chp ok">vor Beginn</span>':''}`,true)}
    ${RR(3,'#000','','RTW 2','RTW','RW Süd',2,2,AN('1:40'),true)}
    ${RR(3,'#000','','NEF 2','NEF','RW Süd',2,2,AN('2:15'),true)}
    ${RR(3,'#000','','DLK 23/12','DLK','FW Mitte',3,3,AN('2:50'),true)}
    ${RR(3,'#000','','DLK','DLK','FW Altstadt',2,3,AN('3:05'),false,'Spieler A')}
  </div>
</div>`;
const ally = q.get('ally')!=='0';
const at=q.get('at')==='1', tpl=q.get('tpl')==='1';
const doc=`
<div class="pane" style="grid-template-rows:1fr auto">
  <div class="doc">
    <div class="msg ${at?'hvm':''}"><div class="h"><span><a class="ulink">Spieler A</a></span><span class="mr2"><button class="btn rep" title="Mit @Erwähnung antworten"><i class="ph ph-at"></i>Antworten</button>14:08</span></div>DLK kommt von mir, ca. 3 min.</div>
    <div class="msg me"><div class="h"><span><b>Du</b></span><span>14:09</span></div>ELW ist alarmiert, Atemschutz kommt noch.</div>
  </div>
  <div class="compose">${tpl?`<div class="tplm">
      <div class="tplh"><b>Vorlagen</b><span>Variablen werden beim Einfügen ersetzt</span><a class="ulink" style="margin-left:auto">Vorlagen bearbeiten</a></div>
      <div class="tpli on"><b>Lagemeldung</b><code>{einsatz} in {ort}: {fortschritt} erledigt, es fehlen noch {fehlt}.</code><small>→ Kellerbrand im Mehrfamilienhaus in Musterstraße 12: 38 % erledigt, es fehlen noch 1 ELW 1, 6 Atemschutz.</small></div>
      <div class="tpli"><b>Bin unterwegs</b><code>{meine_fahrzeuge} auf Anfahrt, Ankunft in {ankunft}.</code></div>
      <div class="tpli"><b>Bitte RD</b><code>Brauche noch {patienten_bedarf} für {patienten} Patienten.</code></div>
      <div class="tpli"><b>Freigegeben</b><code>Freigegeben, Restzeit {restzeit}. Wer kann {fehlt} schicken?</code></div>
    </div>`:''}<div class="ta ${ally?'ally':''} ${at?'filled':''}">${at?'<span class="mention">@Spieler A</span>&nbsp;<span class="caret"></span>':'Rückmeldung schreiben …'}</div>
    <div class="r"><label class="tgl"><span class="sw2 ${ally?'on':''}"></span><i class="ph ph-chats-circle" style="color:${ally?'var(--success)':'var(--mut)'}"></i>Im Verbandschat posten</label>
      <button class="btn ${tpl?'on2':''}"><i class="ph ph-note"></i>Vorlagen<i class="ph ph-caret-${tpl?'down':'up'}" style="font-size:12px"></i></button>
      <span>Strg+Enter</span>${ally?'<span class="aura gr"><button class="btn g"><i class="ph ph-paper-plane-tilt"></i>Senden: Einsatz + Verbandschat</button></span>':'<button class="btn b"><i class="ph ph-paper-plane-tilt"></i>Senden: nur Einsatz</button>'}</div></div>
</div>`;
const P = (c: string, n: string, sub: string, pct: string, col: string, lab: string, need: string, tr: string) => `<div class="pr"><div class="st" style="background:${c}"></div><div class="nm">${n}<small>${sub}</small></div><div><div class="pb"><i style="width:${pct}%;background:${col}"></i></div><div class="pbl">${lab}</div></div><div class="nd">${need}</div><div>${tr}</div><div style="color:var(--mut);font-size:12px">${sub==='—'?'':''}</div></div>`;
const PG = (open: boolean, col: string, label: string, n: string, need: string, tr: string, extra?: string) => `<div class="pg ${open?'open':''}"><i class="ph ph-caret-${open?'down':'right'}"></i><span class="pgs" style="background:${col}"></span><b>${n}×</b><span class="pgl">${label}</span><span class="nd">${need}</span><span class="pgt">${tr}</span><span class="pga">${extra||''}</span></div>`;
const PC = (n: string, pct: string, col: string, lab: string, need: string) => `<div class="pc2"><span></span><span class="nm">${n}</span><div class="pb"><i style="width:${pct}%;background:${col}"></i></div><span class="pbl">${lab}</span><span class="nd">${need}</span></div>`;
const patMany=`
<div class="pane" style="grid-template-rows:44px auto auto auto 1fr">
  <div class="bar"><span class="t">Patienten &amp; Betroffene</span><span class="seg2"><span class="on">Patienten <small>200</small></span><span>Betroffene <small>148</small></span></span><span class="sp"></span><div class="search" style="flex:0 0 220px"><i class="ph ph-magnifying-glass"></i>Patient suchen …</div></div>
  <div class="pstat">
    <div class="ps r"><b>96</b>mit offenem Bedarf</div><div class="ps y"><b>41</b>Behandlung gestoppt</div><div class="ps g"><b>63</b>in Behandlung</div><div class="ps"><b>200</b>gesamt</div>
    <div class="psbar"><i style="width:48%;background:var(--error)"></i><i style="width:20.5%;background:var(--warning)"></i><i style="width:31.5%;background:var(--success)"></i></div>
  </div>
  <div class="manv"><i class="ph ph-warning" style="color:var(--error)"></i><b>Wir benötigen: 58× RTW · 31× NEF · 7× RTH</b><span style="color:var(--mut)">· LNA fehlt – 41 Behandlungen gestoppt</span></div>
  <div class="filt" style="border-top:0;height:38px"><span class="chip on">Gruppiert nach Bedarf</span><span class="chip">Einzeln</span><span style="margin-left:auto;color:var(--mut);font-size:12px">Sortierung: dringend zuerst</span></div>
  <div class="grid" style="overflow:auto">
    ${PG(false,'var(--error)','wartet auf','58','<span>RTW</span>','Transport: Ja','<i class="ph ph-magic-wand"></i> Vorschlag: 58 RTW')}
    ${PG(true,'var(--error)','wartet auf','31','<span>NEF</span>','Transport: Ja','<i class="ph ph-magic-wand"></i> Vorschlag: 31 NEF')}
    ${PC('Patient 017','60','var(--warning)','60 % · gestoppt','<span>NEF</span>')}
    ${PC('Patient 018','60','var(--warning)','60 % · gestoppt','<span>NEF</span>')}
    ${PC('Patient 023','55','var(--warning)','55 % · gestoppt','<span>NEF</span>')}
    <div class="pmore">… 28 weitere in dieser Gruppe</div>
    ${PG(false,'var(--error)','wartet auf','7','<span>RTH</span>','Transport: Ja')}
    ${PG(false,'var(--warning)','Behandlung gestoppt (LNA fehlt)','41','<span>LNA</span>','—')}
    ${PG(false,'var(--success)','in Behandlung','63','<span class="ok">✓ versorgt</span>','Transport: Ja 49 · Nein 14')}
  </div>
</div>`;
const pat=`
<div class="pane" style="grid-template-rows:44px auto auto auto auto 1fr">
  <div class="bar"><span class="t">Patienten &amp; Betroffene</span><span class="m">5 Patienten · 148 Betroffene · 202 Einsatzkräfte zu versorgen</span></div>
  <div class="mgrp" style="height:30px">Patienten · 5 · verletzt oder krank, brauchen Rettungsdienst</div>
  <div class="manv"><i class="ph ph-warning" style="color:var(--error)"></i><b>3× Wir benötigen: NEF</b><span style="color:var(--mut)">· 1× RTW · ohne NEF keine Behandlung möglich</span></div>
  <div class="grid">
    <div class="ph2"><span></span><span>Name</span><span>Behandlung</span><span>Wir benötigen</span><span>Transport</span><span></span></div>
    ${P('var(--error)','Patient A','wartet','60','var(--warning)','60 % · gestoppt','<span>NEF</span><span>RTW</span>','Ja')}
    ${P('var(--error)','Patient B','wartet','60','var(--warning)','60 % · gestoppt','<span>NEF</span>','Ja')}
    ${P('var(--error)','Patient C','wartet','60','var(--warning)','60 % · gestoppt','<span>NEF</span>','Ja')}
    ${P('var(--success)','Patient D','in Behandlung','82','var(--success)','82 % · läuft','<span class="ok">✓ versorgt</span>','Ja')}
    ${P('var(--success)','Patient E','in Behandlung','35','var(--success)','35 % · läuft','<span class="ok">✓ versorgt</span>','Nein')}
  </div>
  <div class="mgrp" style="height:30px">Betroffene · 148 · unverletzt, brauchen Betreuung und Verpflegung</div>
  <div class="bt">
    <div class="btk"><div class="kpi"><b>148</b><span>Betroffene<br><small>bleibt gleich</small></span></div><div class="kpi"><b>202</b><span>Einsatzkräfte vor Ort<br><small>steigt mit jeder Ankunft</small></span></div><div class="kpi"><b>350</b><span>zu versorgen<br><small>= 2 Feldküchen</small></span></div></div>
    <div class="btr"><span>Betreuungshelfer</span><div class="pb"><i style="width:36%;background:var(--error)"></i></div><b class="miss">8 / 22</b><small>14 aus Betroffenen + 8 aus Einsatzkräften</small></div>
    <div class="btr"><span>Verpflegungshelfer</span><div class="pb"><i style="width:50%;background:var(--warning)"></i><i class="p2" style="left:50%;width:50%"></i></div><b class="pend">2+2 / 4</b><small>2 je Feldküche</small></div>
    <div class="btr"><span>Feldküchen (Ausstattung)</span><div class="pb"><i style="width:0"></i></div><b class="miss">0 / 2</b><small>je 250 Personen</small></div>
    <div class="btn2"><i class="ph ph-info"></i>Mit den Vorgemerkten (+14 Kräfte, 216 gesamt) bleibt es bei <b>22</b> Betreuungshelfern · nächste Stufe ab <b>225</b> Einsatzkräften</div>
  </div>
</div>`;
const M = (ic: string, ti: string, sub: string, st: string, act: string, c?: string) => `<div class="mi ${c||''}"><div class="ic"><i class="ph ${ic}"></i></div><div><b>${ti}</b><small>${sub}</small></div><div class="st2">${st}</div><div class="act">${act}</div></div>`;
const G = (ic: string, n: string, k: string) => `<div class="mg"><i class="ph ${ic}"></i>${n} · ${k}</div>`;
const mn=`
<div class="pane" style="grid-template-rows:1fr">
 <div class="mx">
  <div class="rail">
    <div class="on">Alle <span class="cnt">15</span></div><div>Offen <span class="cnt e">2</span></div><div>Sprechwünsche <span class="cnt">2</span></div><div>Rückalarm <span class="cnt">4</span></div><div>Fahrzeuge <span class="cnt">4</span></div><div>Verband <span class="cnt">1</span></div><div>Einsatz <span class="cnt">2</span></div>
  </div>
  <div class="ml">
   <div class="mtool"><div class="search" style="flex:1"><i class="ph ph-magnifying-glass"></i>Maßnahme suchen …</div><span class="chip on">Nur verfügbare</span><span class="chip">Erledigte zeigen</span></div>
   ${G('ph-warning-circle','Offen','muss erledigt werden')}
   ${M('ph-chat-circle-dots','Sprechwunsch: RTW 1','Patient · Krankenhaus wählen','seit 0:45',`<button class="btn r"><i class="ph ph-chat-circle-dots"></i>Sprechwunsch bearbeiten</button>`,'must')}
   ${M('ph-chat-circle-dots','Sprechwunsch: FuStW 2','Gefangener · Zelle wählen','seit 0:12',`<button class="btn r"><i class="ph ph-chat-circle-dots"></i>Sprechwunsch bearbeiten</button>`,'must')}
   ${G('ph-arrow-u-up-left','Rückalarm','je Klick genau eine Spielaktion')}
   ${M('ph-x-circle','Anfahrten abbrechen','5 eigene auf Anfahrt','verfügbar','<button class="btn"><i class="ph ph-x-circle"></i>Abbrechen</button>')}
   ${M('ph-arrow-u-up-left','Alle eigenen rückalarmieren','7 Fahrzeuge','verfügbar','<button class="btn"><i class="ph ph-arrow-u-up-left"></i>Alle eigenen rückalarmieren</button>')}
   ${M('ph-arrow-u-up-left','Eigenen Rettungsdienst rückalarmieren','RTW 1, RTW 2, NEF 2','verfügbar','<button class="btn"><i class="ph ph-arrow-u-up-left"></i>RD rückalarmieren</button>')}
   ${G('ph-truck','Fahrzeuge','Einstellungen für diese Alarmierung')}
   ${M('ph-truck-trailer','WLF nach Ablage zur Wache schicken','2 WLF in der Liste','pro Fahrzeug','<span class="sw3"></span>')}
   ${M('ph-ruler','Maximale Entfernung','Liste zeigt bis 25 km','25 km','<button class="btn">Ändern</button>')}
   ${M('ph-arrow-clockwise','Mehr Fahrzeuge laden','Fahrzeuganzeige ist begrenzt','verfügbar','<button class="btn"><i class="ph ph-arrow-clockwise"></i>Mehr Fahrzeuge laden</button>')}
   ${G('ph-flag-checkered','Einsatz','')}
   ${M('ph-flag-checkered','Abschließen (mit Coins)','nur eigene und Event-Einsätze · Spiel fragt im Browser nach','kostenpflichtig','<button class="btn"><i class="ph ph-flag-checkered"></i>Abschließen<span class="coin" style="display:inline-flex;align-items:center;gap:3px;font:600 11px ui-monospace,Menlo,monospace;padding:0 5px;background:color-mix(in oklab,var(--warning) 22%,transparent);color:var(--warning)"><i class="ph-fill ph-coins" style="font-size:11px"></i>Coins</span></button>')}
   ${M('ph-question','Hilfe zu diesem Einsatz','Anforderungen, Credits, Erweiterungen','—','<button class="btn"><i class="ph ph-question"></i>Hilfe öffnen</button>')}
   ${M('ph-share-network','Freigeben','im Verband freigegeben','erledigt','<button class="btn" disabled><i class="ph ph-share-network"></i>Freigegeben</button>','done')}
  </div>
 </div>
</div>`;
const state = plan?`<div class="state ${q.get('pc')==='grey'?'gr':'b'}"><i class="ph ph-calendar-check"></i>Geplant</div>`:({r:`<div class="state r"><i class="ph ph-warning-circle"></i>Unbearbeitet</div>`,y:`<div class="state y"><i class="ph ph-clock"></i>In Bearbeitung</div>`,g:`<div class="state g"><i class="ph ph-check-circle"></i>Bedarf erfüllt</div>`})[q.get('st')||'y'];
document.getElementById('out')!.innerHTML=`
<div class="win ${theme} st-${q.get('st')||'y'} ${S.fix==='on'?'fx':''}">
  <div class="top">
    <div class="tb"><i class="ph ph-caret-left"></i><span class="lb">Vorheriger</span></div><div class="tb" style="border-right:1px solid var(--line)"><span class="lb">Nächster</span><i class="ph ph-caret-right"></i></div><div class="tb"><i class="ph ph-share-network"></i><span class="lb">Freigeben</span></div>${ally0?`<div class="tb" style="opacity:.4" title="Bei Verbandseinsätzen nicht möglich"><i class="ph ph-flag-checkered"></i><span class="lb">Abschließen</span></div>`:`<div class="tb" title="Nur eigene und Event-Einsätze"><i class="ph ph-flag-checkered"></i><span class="lb">Abschließen</span><span class="coin"><i class="ph-fill ph-coins" style="font-size:11px"></i>Coins</span></div>`}
    ${plan?`<div class="meta center"><span>Beginn <b>18:30 Uhr</b></span><span>in <b style="color:var(--info)">00:42:10</b></span><span>Dauer <b>2 h</b></span></div>`:`<div class="meta center pw ${q.get('ph')==='1'?'hv':''}" title="Fortschritt 38 %"><div class="prog"><i></i><b class="pct">38 %</b></div><span class="rz" title="Restzeit"><span class="lb">Restzeit </span><b>08:25</b></span></div>`}
    <div class="meta"><span class="gen"><i class="ph ph-plus-circle"></i> 14:02 <a class="ulink ${q.get('hover')==='1'?'hv':''}" title="Profil öffnen">Spieler A</a></span></div>
    ${state}<div class="mid">#1234567890</div>
  </div>
  <div class="bd">${left}<div class="right">${tabs(view)}${view==='ein'?ein:view==='doc'?doc:view==='mn'?mn:view==='pat'?(q.get('many')==='1'?patMany:pat):fz}</div></div>
</div>${cf?`<div class="ovl"><div class="cfm"><b>www.leitstellenspiel.de meldet</b>Einsatz wirklich mit Coins sofort beenden?<small>Native Browser-Abfrage des Spiels · Text kommt vom Spiel</small><div class="bt"><span>Abbrechen</span><span class="ok">OK</span></div></div></div>`:''}`;

const win = document.querySelector<HTMLElement>('.win')!;
win.style.width=S.w+'px';win.style.height=(S.w==='1920'?1000:S.w==='1024'?640:S.w==='900'?640:S.w==='1366'?700:760)+'px';
if (S.lang && S.lang !== 'de') applyLang(S.lang);
document.querySelectorAll('.page').forEach(p=>p.classList.toggle('on',p.id==='p-'+S.page));
for (const group of document.querySelectorAll<HTMLElement>('.ctl .g')) {
    const key = group.dataset.k;
    for (const button of group.querySelectorAll('button')) {
        const flag = button.dataset.f;
        button.classList.toggle('on', flag ? S[flag] === '1' : Boolean(key && S[key] === button.dataset.v));
    }
}
document.querySelectorAll<HTMLElement>('.tabs .tab').forEach((tab, index) => {
    tab.onclick = () => {
        S.view = ['ein', 'fz', 'pat', 'mn', 'doc'][index];
        render();
    };
});
}
document.querySelector('.ctl')?.addEventListener('click', event => {
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    const key = button?.closest<HTMLElement>('.g')?.dataset.k;
    if (!button || !key) return;
    const flag = button.dataset.f;
    if (flag) S[flag] = S[flag] === '1' ? '0' : '1';
    else S[key] = button.dataset.v;
    render();
});
render();
addEventListener('DOMContentLoaded', () => {
    document.getElementById('mdout')!.innerHTML = marked.parse(document.getElementById('md')?.textContent ?? '');
});

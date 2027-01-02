/* Kategorien und Vorschlagslisten. Feste ids: nicht ändern, sonst entstehen beim Zusammenführen Doppelte. */
/* Schlüssel: [Name, Symbol, Farbe f-0 … f-5] */
const KATEGORIEN = {
  location: ['Location', 'haus', 0], essen: ['Essen und Getränke', 'essen', 1], torte: ['Torte', 'torte', 5],
  foto: ['Foto und Film', 'kamera', 2], musik: ['Musik', 'musik', 4], trauung: ['Trauung', 'herz', 0],
  kleidung: ['Kleidung', 'kleidung', 2], ringe: ['Ringe', 'ring', 5], styling: ['Haare und Make-up', 'schere', 1],
  blumen: ['Blumen', 'blume', 3], deko: ['Deko', 'stern', 5], papier: ['Einladungen und Papier', 'brief', 4],
  fahrt: ['Fahrt und Übernachtung', 'auto', 0], kinder: ['Kinderbetreuung', 'person', 3], reise: ['Hochzeitsreise', 'karte', 4],
  technik: ['Zelt, Technik, Toiletten', 'technik', 2], sonstiges: ['Sonstiges', 'tag', 1]
};
const kat = k => KATEGORIEN[k] || KATEGORIEN.sonstiges;

/* [id, Titel, Tage relativ zum Fest] */
const AUFGABEN_VORSCHLAG = {
  h: [
    ['01', 'Budget grob festlegen', -365], ['02', 'Gästeliste entwerfen', -365], ['03', 'Wunschtermine sammeln', -365],
    ['04', 'Locations anfragen und besichtigen', -365], ['05', 'Trauzeugen fragen', -330], ['06', 'Termin mit Standesamt, Kirche oder Trauredner klären', -330],
    ['07', 'Fotograf anfragen', -300], ['08', 'Musik anfragen (DJ oder Band)', -300], ['09', 'Catering anfragen', -300],
    ['10', 'Save-the-Date verschicken', -270], ['11', 'Kleid und Anzug aussuchen', -240], ['12', 'Hochzeitsreise planen, Urlaub einreichen', -210],
    ['13', 'Standesamt: Unterlagen erfragen und Trauung anmelden', -180], ['14', 'Übernachtung für Gäste reservieren', -180],
    ['15', 'Einladungen gestalten und bestellen', -165], ['16', 'Einladungen verschicken', -120], ['17', 'Ringe aussuchen', -120],
    ['18', 'Blumen und Deko planen', -120], ['19', 'Hochzeitstorte bestellen', -90], ['20', 'Haare und Make-up: Termin und Probe', -90],
    ['21', 'Zeremonie besprechen, Lieder auswählen', -75], ['22', 'Rückmeldungen nachfragen', -45], ['23', 'Menü festlegen, Allergien weitergeben', -35],
    ['24', 'Sitzplan erstellen', -21], ['25', 'Tagesablauf an Helfer und Dienstleister schicken', -14], ['26', 'Endgültige Gästezahl melden', -14],
    ['27', 'Kleid, Anzug und Schuhe anprobieren', -14], ['28', 'Restzahlungen und Trinkgeld vorbereiten', -5], ['29', 'Ringe, Ausweise und Papiere bereitlegen', -1],
    ['30', 'Geliehenes zurückbringen', 3], ['31', 'Fotos an Gäste weitergeben', 28], ['32', 'Danksagungen verschicken', 42], ['33', 'Falls Namensänderung: Ausweise, Bank und Versicherungen ändern', 28]
  ],
  p: [
    ['01', 'Ort für den Polterabend festlegen', -120], ['02', 'Klären, ob Zelt, Toiletten oder Genehmigung nötig sind', -90], ['03', 'Gäste informieren', -60],
    ['04', 'Musik organisieren', -60], ['05', 'Essen und Getränke planen', -45], ['06', 'Mitbringliste verteilen', -30],
    ['07', 'Container oder Kübel für Scherben besorgen', -14], ['08', 'Nachbarn Bescheid geben', -14], ['09', 'Hinweis an alle: nur Porzellan und Keramik, kein Glas, keine Spiegel', -14],
    ['10', 'Tische, Bänke und Licht organisieren', -14], ['11', 'Getränke kaufen und kühlen', -2], ['12', 'Besen, Schaufeln und Handschuhe bereitlegen', -1],
    ['13', 'Poltern-Platz absperren und abdecken', 0], ['14', 'Scherben entsorgen, aufräumen', 1]
  ]
};
const aufgabenVorschlag = b => AUFGABEN_VORSCHLAG[b].map(([nr, titel, tage]) => ({ id: `v-aufgabe-${b}-${nr}`, bereich: b, titel, tage }));

const POSTEN_VORSCHLAG = {
  h: [['location', 'Location'], ['essen', 'Essen', 1], ['essen', 'Getränke', 1], ['torte', 'Hochzeitstorte'], ['foto', 'Fotograf'], ['musik', 'DJ oder Band'], ['trauung', 'Standesamt und Trauung'],
    ['kleidung', 'Kleid'], ['kleidung', 'Anzug'], ['ringe', 'Ringe'], ['styling', 'Haare und Make-up'], ['blumen', 'Blumen und Strauß'], ['deko', 'Deko'], ['papier', 'Einladungen, Menükarten, Danksagungen'], ['fahrt', 'Fahrt und Übernachtung'], ['reise', 'Hochzeitsreise'], ['sonstiges', 'Puffer für Unerwartetes']],
  p: [['essen', 'Essen', 1], ['essen', 'Getränke', 1], ['musik', 'Musik'], ['technik', 'Zelt, Bänke, Licht'], ['technik', 'Container für Scherben'], ['deko', 'Deko'], ['sonstiges', 'Puffer für Unerwartetes']]
};
const postenVorschlag = b => POSTEN_VORSCHLAG[b].map(([kategorie, name, gast], i) => ({ id: `v-posten-${b}-${String(i + 1).padStart(2, '0')}`, bereich: b, kategorie, name, art: gast ? 'gast' : 'fest' }));

const ABLAUF_VORSCHLAG = {
  h: [['09:00', 'Haare und Make-up'], ['12:30', 'Ankleiden'], ['14:00', 'Trauung'], ['15:00', 'Sektempfang und Gratulation'], ['15:45', 'Gruppenfotos'], ['16:30', 'Kaffee und Kuchen'], ['18:30', 'Abendessen und Reden'], ['21:00', 'Eröffnungstanz'], ['00:00', 'Mitternachtssnack']],
  p: [['16:00', 'Aufbau'], ['18:00', 'Gäste kommen'], ['18:30', 'Poltern'], ['19:00', 'Brautpaar kehrt die Scherben zusammen'], ['19:30', 'Essen'], ['21:00', 'Musik und Feiern']]
};
const ablaufVorschlag = b => ABLAUF_VORSCHLAG[b].map(([zeit, titel], i) => ({ id: `v-ablauf-${b}-${String(i + 1).padStart(2, '0')}`, bereich: b, zeit, titel }));

/* ---------- Symbole für Einträge ----------
   Kategorien plus weitere Symbole. Das Symbol ergibt sich aus dem Titel, der erste Treffer zählt. */
const SYMBOLE = {
  ...KATEGORIEN, scherben: ['Poltern', 'scherben', 1], gaeste: ['Gäste', 'gaeste', 2], budget: ['Geld', 'euro', 3],
  kalender: ['Termin', 'kalender', 0], uhr: ['Uhr', 'uhr', 4], tisch: ['Sitzplan', 'tisch', 3], geschenk: ['Geschenk', 'geschenk', 5], liste: ['Aufgabe', 'liste', 0]
};
const SYMBOL_REGELN = [
  ['scherben', /scherben|polter|porzellan|besen/i], ['gaeste', /trauzeug|gästeliste|gästezahl|gäste kommen|nachbar|rückmeldung|helfer gesucht/i], ['tisch', /sitzplan|tischordnung/i],
  ['uhr', /ablauf|aufstehen|abfahrt|ende\b/i], ['trauung', /trauung|trauredner|standesamt|kirche|zeremonie|ja-wort/i], ['ringe', /\bringe?\b|eheringe/i], ['styling', /haare|make-up|friseur|styling|nägel/i],
  ['kleidung', /kleid|anzug|schuhe|schleier/i], ['torte', /torte|kuchen|kaffee|muffin|dessert|nachtisch/i], ['foto', /foto|film|video|kamera/i], ['musik', /musik|\bdj\b|band\b|tanz|lied|party|feiern/i],
  ['papier', /einladung|save-the-date|dank|ausweis|unterlagen|menükarte|brief/i], ['reise', /hochzeitsreise|flitterwochen|urlaub/i], ['fahrt', /fahrt|übernacht|hotel|\bauto|\bbus\b|taxi/i],
  ['kinder', /kinder|spiele/i], ['blumen', /blume|strauß/i], ['technik', /\bzelt|bänke|licht|technik|aufbau|abbau|toilette|container/i],
  ['essen', /\bessen|(abend|mittag|fest|spanferkel|probe)essen|menü|catering|getränk|sekt\b|sektempfang|snack|salat|brot|brötchen|grill|wurst|bier|wein\b|trinken|buffet|frühstück/i],
  ['deko', /deko|kerze|ballon/i], ['budget', /budget|zahlung|trinkgeld|geld\b/i], ['location', /location|\bort\b|saal/i], ['geschenk', /geschenk/i], ['kalender', /termin/i], ['gaeste', /\bgäste/i]
];
/* selbst gewähltes Symbol geht vor, sonst Titel, sonst Ersatz */
function symbolFuer(titel, gewaehlt, ersatz) {
  if (Object.hasOwn(SYMBOLE, gewaehlt || '')) return SYMBOLE[gewaehlt];
  const t = SYMBOL_REGELN.find(x => x[1].test(titel || ''));
  return SYMBOLE[t ? t[0] : ersatz];
}

/* ---------- Leistungen je Kategorie ---------- Feste ids aus der Reihenfolge: Neues nur anhängen. Nur Buchstaben, Ziffern und _ in ids. */
const LEISTUNGEN_VORSCHLAG = {
  location: ['Tische und Stühle', 'Geschirr und Gläser', 'Servicepersonal', 'Endreinigung', 'Eigenes Essen erlaubt', 'Eigene Getränke erlaubt', 'Feiern bis nach Mitternacht', 'Trauung vor Ort möglich', 'Platz bei Regen', 'Übernachtung vor Ort', 'Parkplätze', 'Barrierefrei'],
  essen: ['Servicepersonal', 'Geschirr und Besteck', 'Vegetarisch und vegan', 'Kinderessen', 'Probeessen', 'Getränke', 'Sektempfang', 'Mitternachtssnack', 'Auf- und Abbau'],
  foto: ['Begleitung ganzer Tag', 'Alle Bilder digital', 'Bilder bearbeitet', 'Paarshooting', 'Fotobuch', 'Video', 'Anfahrt'],
  musik: ['Musikanlage', 'Lichtanlage', 'Mikrofon für Reden', 'Musik bis Ende der Feier', 'Musik bei der Trauung', 'Vorgespräch', 'Anfahrt'],
  torte: ['Lieferung', 'Aufbau', 'Probestück', 'Tortenständer'],
  blumen: ['Brautstrauß', 'Anstecker', 'Tischdeko', 'Deko für die Trauung', 'Lieferung und Aufbau'],
  styling: ['Probetermin', 'Kommt ins Haus', 'Haare', 'Make-up', 'Weitere Personen'],
  trauung: ['Vorgespräch', 'Persönliche Rede', 'Mikrofon und Technik', 'Probe vor Ort', 'Anfahrt'],
  technik: ['Lieferung', 'Aufbau und Abbau', 'Heizung', 'Boden', 'Stromanschluss'],
  fahrt: ['Fahrer', 'Schmuck am Auto', 'Mehrere Fahrten'],
  reise: ['Flug', 'Transfer', 'Frühstück', 'Alle Mahlzeiten', 'Kostenlos stornierbar', 'Direktflug', 'Gepäck'],
  kinder: ['Ausgebildete Betreuung', 'Spielsachen', 'Betreuung bis abends']
};
const leistungenVorschlag = (b, k) => (LEISTUNGEN_VORSCHLAG[k] || []).map((name, i) => ({ id: `vl_${b}_${k}_${String(i + 1).padStart(2, '0')}`, bereich: b, kategorie: k, name, prio: 'wunsch' }));

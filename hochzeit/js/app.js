/* Hochzeitsplaner – Formulare, Aktionen, Export und Import */
const $ = id => document.getElementById(id);
const fenster = $('fenster');

/* Jede neue Änderung beendet ein altes „Rückgängig“, sonst ginge sie dabei mit verloren */
function speichern() {
  const ok = sichern(); zurueck = null; $('tundo').hidden = true; render();
  if (!ok) toast('Speichern fehlgeschlagen. Bitte Daten exportieren.');
  return ok;
}

/* ---------- Hinweis mit Rückgängig ---------- */
let zurueck = null;
function toast(text, undo) {
  $('tmsg').textContent = text; zurueck = undo || null; $('tundo').hidden = !undo; $('toast').hidden = false;
  /* Offenes Fenster liegt über allem, der Hinweis muss dann mit hinein */
  (fenster.open ? fenster : document.body).append($('toast'));
  clearTimeout(toast.t); toast.t = setTimeout(() => $('toast').hidden = true, undo ? 7000 : 3500);
}
$('tundo').onclick = () => { $('toast').hidden = true; if (zurueck) zurueck(); zurueck = null; };
function mitRueckgaengig(text, tun) {
  const vorher = kopie(daten); tun();
  if (speichern()) toast(text, () => { daten = vorher; speichern(); });
}

/* ---------- Fenster ---------- */
function oeffnen(titel, inhalt, unten) {
  document.body.append($('toast'));
  fenster.innerHTML = `<div class="oben"><h2 id="fTitel">${esc(titel)}</h2><button type="button" class="nackt" data-a="zu" aria-label="Schließen">${ic('x')}</button></div><div class="inhalt">${inhalt}</div>${unten ? `<div class="unten">${unten}</div>` : ''}`;
  if (!fenster.open) fenster.showModal();
}
function schliessen() { document.body.append($('toast')); if (fenster.open) fenster.close(); }
fenster.addEventListener('close', () => document.body.append($('toast')));

/* Feld: {k, l: Beschriftung, typ, opt, halb, pflicht, ph, hilfe, vorschlaege, wenn: [feld, wert]} */
function feldHtml(f, w) {
  const id = 'f-' + f.k, v = w[f.k], rahmen = (x, kl = '') => `<div class="feld${f.halb ? ' halb' : ''}${kl}" data-feld="${f.k}">${x}${f.hilfe ? `<small>${esc(f.hilfe)}</small>` : ''}</div>`;
  if (f.typ === 'haken') return rahmen(`<label><input type="checkbox" id="${id}"${v ? ' checked' : ''}>${esc(f.l)}</label>`, ' haken-feld');
  const lab = `<label for="${id}">${esc(f.l)}</label>`, ph = f.ph ? ` placeholder="${esc(f.ph)}"` : '';
  if (f.typ === 'wahl') { const s = String(v ?? ''); const o = f.opt.some(x => x[0] === s) || !s ? f.opt : [...f.opt, [s, s]]; return rahmen(`${lab}<select id="${id}">${o.map(([k, n]) => `<option value="${esc(k)}"${k === s ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`); }
  if (f.typ === 'lang') return rahmen(`${lab}<textarea id="${id}" rows="${f.zeilen || 3}"${ph}>${esc(v)}</textarea>`);
  if (f.typ === 'geld' || f.typ === 'zahl') return rahmen(`${lab}<input id="${id}" inputmode="${f.typ === 'geld' ? 'decimal' : 'numeric'}" autocomplete="off"${ph} value="${v == null ? '' : esc(zahlText(v))}">`);
  const typ = { datum: 'date', zeit: 'time', tel: 'tel', mail: 'email', web: 'url' }[f.typ] || 'text';
  return rahmen(`${lab}<input id="${id}" type="${typ}" autocomplete="off"${ph}${f.vorschlaege ? ` list="dl-${f.k}"` : ''} value="${esc(v)}">${f.vorschlaege ? `<datalist id="dl-${f.k}">${[...new Set(f.vorschlaege.filter(Boolean))].map(x => `<option value="${esc(x)}">`).join('')}</datalist>` : ''}`);
}
const zahlText = n => Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',');

/* Liest die Felder. Ungültige oder halbe Datumswerte gelten als leer, nur Pflichtfelder und falsche Beträge halten auf. */
function felderLesen(felder) {
  const w = {}, fehler = (f, text) => { toast(text); $('f-' + f.k).focus(); return null; };
  for (const f of felder) {
    const e = $('f-' + f.k), sichtbar = !e.closest('.feld').hidden;
    if (f.typ === 'haken') w[f.k] = e.checked;
    else if (f.typ === 'geld' || f.typ === 'zahl') {
      const n = zahl(e.value);
      if (Number.isNaN(n)) { if (!sichtbar) { w[f.k] = null; continue; } return fehler(f, `„${f.l}“ ist keine gültige Zahl, z. B. ${f.typ === 'geld' ? '1.250,50' : '80'}.`); }
      w[f.k] = n == null ? null : f.typ === 'zahl' ? Math.round(n) : n;
    } else w[f.k] = e.value.trim() || null;
    if (f.pflicht && w[f.k] == null) return fehler(f, `Bitte „${f.l}“ ausfüllen.`);
  }
  return w;
}
let formular = null;
function formOeffnen(titel, felder, werte, speichernFn, loeschenFn, knopfText = 'Speichern') {
  formular = { felder, speichernFn, loeschenFn };
  oeffnen(titel, `<form id="form" novalidate><div class="felder">${felder.map(f => feldHtml(f, werte)).join('')}</div></form>`,
    `${loeschenFn ? knopf('formloeschen', 'Löschen', 'trash', 'warn') : ''}<button type="submit" form="form" class="primaer">${esc(knopfText)}</button>`);
  $('form').onsubmit = e => { e.preventDefault(); const w = felderLesen(felder); if (w) { const f = formular; schliessen(); f.speichernFn(w); } };
  $('form').onchange = abhaengige; abhaengige();
}
/* wenn: [feld, wert] oder Liste davon, dann müssen alle zutreffen */
function abhaengige() {
  const passt = ([k, wert]) => { const e = $('f-' + k); return (e.type === 'checkbox' ? e.checked : e.value) === wert; };
  formular.felder.forEach(f => { if (f.wenn) $('f-' + f.k).closest('.feld').hidden = !(Array.isArray(f.wenn[0]) ? f.wenn : [f.wenn]).every(passt); });
}

/* ---------- Formulare je Liste ---------- */
const paare = o => Object.entries(o);
const alleWerte = (liste, k) => daten[liste].map(x => x[k]);
const personenNamen = () => [einst('name1'), einst('name2'), ...alleWerte('personen', 'name')];
const zahlerNamen = () => ['Wir beide', einst('name1'), einst('name2'), 'Eltern', 'Schwiegereltern', ...alleWerte('zahlungen', 'wer')];
const bereichFeld = { k: 'bereich', l: 'Gehört zu', typ: 'wahl', opt: paare(BEREICH) };
const katFeld = { k: 'kategorie', l: 'Kategorie', typ: 'wahl', opt: Object.entries(KATEGORIEN).map(([k, v]) => [k, v[0]]) };
/* Preisfelder für Angebot und Posten. Seltene Angaben erscheinen erst mit „Weitere Preisangaben“. */
const SELTEN = ['mindestPers', 'mindest', 'zusatz', 'netto', 'mwst', 'eigeneStufen', 's1', 's2', 's3'];
function preisFelder(s, name = 'Preis') {
  const gast = ['art', 'gast'], mehr = ['mehrPreis', true], g = grenzen(s), eigene = [gast, mehr, ['eigeneStufen', true]];
  const stufen = [0, 1, 2].filter(i => i < Math.max(g.length, grenzen().length) || s['proK' + (i + 1)] != null);
  return [
    { k: 'art', l: name, typ: 'wahl', opt: [['fest', 'Festpreis'], ['gast', 'Pro Gast']] },
    { k: 'preis', l: 'Betrag in €', typ: 'geld', halb: true, wenn: ['art', 'fest'], ph: 'z. B. 1.250' },
    { k: 'proGast', l: 'Pro Erwachsenem in €', typ: 'geld', halb: true, wenn: gast, ph: 'z. B. 85' }, { k: 'grund', l: 'Dazu Fixkosten in €', typ: 'geld', halb: true, ph: 'keine' },
    ...stufen.map(i => ({ k: 'proK' + (i + 1), l: (stufenNamen(g)[i] || 'Kinderstufe ' + (i + 1)) + ' in €', typ: 'geld', halb: true, wenn: gast, ph: 'voller Preis' })),
    { k: 'mehrPreis', l: 'Weitere Preisangaben', typ: 'haken', hilfe: 'Mindestumsatz, Nebenkosten, Mehrwertsteuer' },
    { k: 'zusatz', l: 'Nebenkosten in €', typ: 'geld', wenn: mehr, hilfe: 'Was immer dazukommt: Anfahrt, Personal, Reinigung, Korkgeld.' },
    { k: 'mindest', l: 'Mindestumsatz in €', typ: 'geld', halb: true, wenn: [gast, mehr] }, { k: 'mindestPers', l: 'Mindestzahl Personen', typ: 'zahl', halb: true, wenn: [gast, mehr] },
    { k: 'netto', l: 'Preise sind ohne Mehrwertsteuer', typ: 'haken', wenn: mehr }, { k: 'mwst', l: 'Mehrwertsteuer', typ: 'wahl', opt: [['19', '19 %'], ['7', '7 %']], wenn: [mehr, ['netto', true]] },
    { k: 'eigeneStufen', l: 'Andere Altersgrenzen für Kinder', typ: 'haken', wenn: [gast, mehr] },
    ...[1, 2, 3].slice(0, Math.max(stufen.length, 2)).map(i => ({ k: 's' + i, l: `Stufe ${i} bis (Jahre)`, typ: 'zahl', halb: true, wenn: eigene }))
  ];
}
const ABSTAND = [['', 'Keine Frist'], [-365, '12 Monate vorher'], [-300, '10 Monate vorher'], [-240, '8 Monate vorher'], [-180, '6 Monate vorher'], [-150, '5 Monate vorher'], [-120, '4 Monate vorher'], [-90, '3 Monate vorher'], [-60, '2 Monate vorher'], [-30, '1 Monat vorher'], [-21, '3 Wochen vorher'], [-14, '2 Wochen vorher'], [-7, '1 Woche vorher'], [-3, '3 Tage vorher'], [-1, '1 Tag vorher'], [0, 'Am Tag selbst'], [1, '1 Tag danach'], [7, '1 Woche danach'], [28, '4 Wochen danach']].map(([k, v]) => [String(k), v]);
const abstandOpt = t => { const s = String(t ?? ''); return ABSTAND.some(x => x[0] === s) ? ABSTAND : [...ABSTAND, [s, t < 0 ? `${-t} Tage vorher` : `${t} Tage danach`]].sort((a, b) => (a[0] === '' ? -1e6 : a[0]) - (b[0] === '' ? -1e6 : b[0])); };

/* name: Einzahl fürs Fenster · felder(satz) · start: Vorgaben für neue Sätze · name­feld: für den Löschhinweis */
const FORMEN = {
  termine: { name: 'Wunschtermin', felder: () => [
    { k: 'datum', l: 'Datum', typ: 'datum', pflicht: true }, { k: 'nurMonat', l: 'Nur der Monat zählt, der Tag ist noch offen', typ: 'haken' }, { k: 'notiz', l: 'Notiz', ph: 'z. B. Brückentag, Ferien' }] },
  personen: { name: 'Person', felder: () => [
    { k: 'name', l: 'Name', pflicht: true }, { k: 'gruppe', l: 'Gruppe oder Familie', halb: true, ph: 'z. B. Familie, Verein', vorschlaege: ['Familie', 'Freunde', 'Arbeit', 'Verein', 'Nachbarn', ...alleWerte('personen', 'gruppe')] },
    { k: 'seite', l: 'Gehört zu', halb: true, typ: 'wahl', opt: [['', 'Keine Angabe'], ['1', seiteName('1')], ['2', seiteName('2')], ['b', 'Beide']] },
    { k: 'art', l: 'Erwachsen oder Kind', halb: true, typ: 'wahl', opt: [['erw', 'Erwachsen'], ['kind', 'Kind']] },
    { k: 'alter', l: 'Alter am Hochzeitstag', typ: 'zahl', halb: true, hilfe: 'Nur bei Kindern nötig.' }, { k: 'geburt', l: 'Oder Geburtsdatum', typ: 'datum', halb: true, hilfe: 'Passt sich dem Termin an.' },
    { k: 'rolle', l: 'Rolle', halb: true, ph: 'Gast', vorschlaege: ['Trauzeugin', 'Trauzeuge', 'Blumenkind', 'Helfer', 'Zeremonienmeister', ...alleWerte('personen', 'rolle')] },
    { k: 'statusH', l: 'Hochzeit', halb: true, typ: 'wahl', opt: paare(GAST) }, { k: 'statusP', l: 'Polterabend', halb: true, typ: 'wahl', opt: paare(GAST) },
    { k: 'kost', l: 'Essen', halb: true, ph: 'isst alles', vorschlaege: ['vegetarisch', 'vegan', 'Kinderteller', ...alleWerte('personen', 'kost')] }, { k: 'allergien', l: 'Allergien', halb: true },
    { k: 'uebernachtung', l: 'Braucht eine Übernachtung', typ: 'haken' },
    { k: 'tel', l: 'Telefon', typ: 'tel', halb: true }, { k: 'mail', l: 'E-Mail', typ: 'mail', halb: true }, { k: 'adresse', l: 'Adresse für die Einladung', typ: 'lang', zeilen: 2 }, { k: 'notiz', l: 'Notiz' }] },
  posten: { name: 'Posten', felder: s => [
    { k: 'name', l: 'Bezeichnung', pflicht: true }, katFeld, { k: 'plan', l: 'Geplant in €', typ: 'geld', hilfe: 'Was ihr dafür ausgeben wollt. Gilt, bis ein Preis feststeht.' }, ...preisFelder(s, 'Tatsächlicher Preis'),
    ...(s.extraFix ? [{ k: 'extraFix', l: 'Nötige Extras aus dem Angebot in €', typ: 'geld' }] : []), ...(s.extraGast ? [{ k: 'extraGast', l: 'Nötige Extras pro Gast in €', typ: 'geld' }] : []), { k: 'notiz', l: 'Notiz' }, bereichFeld] },
  zahlungen: { name: 'Zahlung', felder: () => [
    { k: 'name', l: 'Bezeichnung', vorschlaege: ['Anzahlung', 'Restzahlung', 'Gesamtbetrag'] }, { k: 'betrag', l: 'Betrag in €', typ: 'geld', pflicht: true, halb: true }, { k: 'faellig', l: 'Fällig am', typ: 'datum', halb: true },
    { k: 'wer', l: 'Wer bezahlt', vorschlaege: zahlerNamen() }, { k: 'bezahlt', l: 'Schon bezahlt', typ: 'haken' }, { k: 'bezahltAm', l: 'Bezahlt am', typ: 'datum', wenn: ['bezahlt', true] }] },
  angebote: { name: 'Angebot', felder: s => [
    { k: 'anbieter', l: 'Anbieter', pflicht: true }, { ...katFeld, halb: true }, { k: 'status', l: 'Stand', halb: true, typ: 'wahl', opt: paare(ANGEBOT) },
    ...preisFelder(s), { k: 'leistung', l: 'Beschreibung', typ: 'lang', zeilen: 2 },
    { k: 'angefragtAm', l: 'Angefragt am', typ: 'datum', halb: true }, { k: 'nachfassenAm', l: 'Nachfragen am', typ: 'datum', halb: true }, { k: 'terminAm', l: 'Termin vor Ort', typ: 'datum', halb: true }, { k: 'gueltigBis', l: 'Angebot gültig bis', typ: 'datum', halb: true },
    ...daten.termine.filter(t => istDatum(t.datum)).sort((a, b) => a.datum.localeCompare(b.datum)).flatMap((t, i) => [{ k: 'frei_' + t.id, l: (t.nurMonat ? 'Frei im ' : 'Frei am ') + datumT(t.datum, t.nurMonat ? { month: 'long', year: 'numeric' } : { day: 'numeric', month: 'short', year: 'numeric' }) + '?', typ: 'wahl', opt: [['', 'Unbekannt'], ['frei', 'Frei'], ['belegt', 'Belegt']] },
      ...(s.bereich === 'h' ? [{ k: 'tp_' + t.id, l: 'Anderer Preis in €', typ: 'geld', halb: true, ph: 'wie oben', hilfe: i ? '' : 'Nur ausfüllen, wenn dieser Termin anders kostet.' }, { k: 'tf_' + t.id, l: 'Andere Fixkosten in €', typ: 'geld', halb: true, ph: 'wie oben' }] : [])]),
    { k: 'sterne', l: 'Euer Eindruck', typ: 'wahl', opt: [['', 'Noch keiner'], ['5', '5 Sterne'], ['4', '4 Sterne'], ['3', '3 Sterne'], ['2', '2 Sterne'], ['1', '1 Stern']] },
    { k: 'kontakt', l: 'Ansprechperson' }, { k: 'tel', l: 'Telefon', typ: 'tel', halb: true }, { k: 'mail', l: 'E-Mail', typ: 'mail', halb: true }, { k: 'web', l: 'Webseite', typ: 'web' }, { k: 'notiz', l: 'Notiz', typ: 'lang' }, bereichFeld] },
  aufgaben: { name: 'Aufgabe', felder: s => [
    { k: 'titel', l: 'Aufgabe', pflicht: true }, { k: 'tage', l: s.bereich === 'p' ? 'Frist, gerechnet ab dem Polterabend' : 'Frist, gerechnet ab der Hochzeit', typ: 'wahl', opt: abstandOpt(s.tage) }, { k: 'faellig', l: 'Oder festes Datum', typ: 'datum', hilfe: 'Ein festes Datum geht vor und verschiebt sich nicht mit.' },
    { k: 'wer', l: 'Wer kümmert sich', vorschlaege: ['Wir beide', ...personenNamen()] }, { k: 'notiz', l: 'Notiz', typ: 'lang' }, bereichFeld] },
  ablauf: { name: 'Programmpunkt', felder: () => [
    { k: 'titel', l: 'Was passiert', pflicht: true }, { k: 'zeit', l: 'Uhrzeit', typ: 'zeit', halb: true }, { k: 'ort', l: 'Ort', halb: true, vorschlaege: alleWerte('ablauf', 'ort') }, { k: 'wer', l: 'Wer ist zuständig', vorschlaege: personenNamen() }, { k: 'symbol', l: 'Symbol', typ: 'wahl', opt: [['', 'Automatisch nach Titel'], ...Object.entries(SYMBOLE).map(([k, v]) => [k, v[0]])] }, { k: 'notiz', l: 'Notiz', typ: 'lang' }, bereichFeld] },
  mitbringen: { name: 'Mitbringsel', felder: () => [
    { k: 'titel', l: 'Was', pflicht: true, ph: 'z. B. Kartoffelsalat' }, { k: 'menge', l: 'Menge', halb: true, ph: 'z. B. 2 Schüsseln' }, { k: 'wer', l: 'Wer bringt es mit', halb: true, vorschlaege: personenNamen() }] },
  tische: { name: 'Tisch', felder: () => [
    { k: 'name', l: 'Name', pflicht: true, halb: true }, { k: 'plaetze', l: 'Plätze', typ: 'zahl', halb: true, pflicht: true }, { k: 'notiz', l: 'Notiz' }] },
  geschenke: { name: 'Geschenk', felder: () => [
    { k: 'von', l: 'Von wem', pflicht: true, vorschlaege: [...alleWerte('personen', 'name'), ...alleWerte('personen', 'gruppe')] }, { k: 'betrag', l: 'Geldbetrag in €', typ: 'geld' }, { k: 'was', l: 'Geschenk oder Notiz' }, { k: 'dank', l: 'Danksagung verschickt', typ: 'haken' }] },
  gespraeche: { name: 'Gespräch', felder: s => [
    { k: 'am', l: 'Datum', typ: 'datum', halb: true }, { k: 'art', l: 'Art', typ: 'wahl', halb: true, opt: paare(GESPRAECH) }, { k: 'wer', l: 'Mit wem', vorschlaege: [finde('angebote', s.angebotId)?.kontakt, ...alleWerte('gespraeche', 'wer')] },
    { k: 'text', l: 'Was wurde besprochen', typ: 'lang', zeilen: 5, pflicht: true }, { k: 'zusage', l: 'Das wurde uns zugesagt', typ: 'haken', hilfe: 'Zusagen gleicht ihr vor der Unterschrift mit dem Vertrag ab.' }] },
  notizen: { name: 'Notiz', felder: () => [
    { k: 'titel', l: 'Titel', pflicht: true }, { k: 'text', l: 'Text', typ: 'lang', zeilen: 6 }, { k: 'link', l: 'Link', typ: 'web' }] }
};
function vorgabe(liste, d) {
  const b = d.b || 'h';
  return {
    personen: { art: 'erw', statusH: b === 'p' ? 'nein' : 'geplant', statusP: b === 'p' ? 'geplant' : 'nein' }, posten: { bereich: b, kategorie: 'sonstiges', art: 'fest' },
    zahlungen: { postenId: d.posten }, angebote: { bereich: b, kategorie: ui.angebotKat || 'location', status: 'anfragen', art: 'fest' }, aufgaben: { bereich: b }, ablauf: { bereich: b },
    gespraeche: { angebotId: d.angebot, am: heute(), art: 'telefon' },
    tische: { name: 'Tisch ' + (daten.tische.length + 1), plaetze: 8 }
  }[liste] || {};
}
/* Werte aus dem Formular in die Form bringen, in der sie gespeichert werden */
function umwandeln(liste, w) {
  if (liste === 'personen' && (w.alter != null || istDatum(w.geburt))) w.art = istKind(w) ? 'kind' : 'erw';
  if (liste === 'posten' || liste === 'angebote') {
    if (!w.mehrPreis) SELTEN.forEach(k => w[k] = null);
    w.mwst = w.netto ? Number(w.mwst) : null; w.proKind = null; delete w.mehrPreis;
  }
  if (liste === 'aufgaben') w.tage = w.tage == null ? null : Number(w.tage);
  if (liste === 'angebote') { w.sterne = w.sterne == null ? null : Number(w.sterne); if (w.status === 'angefragt' && !w.angefragtAm) w.angefragtAm = heute(); }
  if (liste === 'zahlungen' && w.bezahlt && !w.bezahltAm) w.bezahltAm = heute();
  if (liste === 'zahlungen' && !w.bezahlt) w.bezahltAm = null;
  return w;
}
function satzSpeichern(liste, id, fest, w) {
  umwandeln(liste, w);
  const s = liste === 'angebote' ? angebotSpeichern(id, { ...fest, ...w }) : setze(liste, id, { ...fest, ...w });
  if (liste === 'termine' && !hochzeitsTermin()) mitPreisabgleich(() => einstSetzen({ terminId: s.id }));
  if (liste === 'zahlungen') ui.offen.add(s.postenId);
  speichern();
  if (liste === 'gespraeche') gespraecheFenster(s.angebotId);
  if (liste === 'angebote' && s.status === 'gebucht' && !daten.posten.some(p => p.angebotId === s.id)) buchenFenster(s.id);
  return s;
}
function satzFormular(liste, id, d = {}) {
  const F = FORMEN[liste], alt = id && finde(liste, id), start = alt ? { ...alt } : vorgabe(liste, d);
  if (d.status) start.status = d.status;
  if (liste === 'posten' || liste === 'angebote') {
    start.mehrPreis = SELTEN.some(k => start[k] != null && start[k] !== false);
    /* Kinderpreis von früher gilt für alle Stufen */
    if (start.proKind != null) grenzen(start).forEach((_, i) => start['proK' + (i + 1)] ??= start.proKind);
  }
  const felder = F.felder(start), genannt = new Set(felder.map(f => f.k));
  const fest = alt ? {} : Object.fromEntries(Object.entries(start).filter(([k]) => !genannt.has(k)));
  formOeffnen(alt ? F.name + ' bearbeiten' : F.name + ' hinzufügen', felder, start, w => satzSpeichern(liste, id, fest, w),
    alt && (() => mitRueckgaengig(`„${alt.name || alt.titel || alt.anbieter || alt.von || F.name}“ gelöscht.`, () => mitPreisabgleich(() => loesche(liste, id)))));
}

/* ---------- Besondere Fenster ---------- */
function buchenFenster(id) {
  const a = finde('angebote', id), passt = daten.posten.filter(p => p.bereich === a.bereich && p.kategorie === a.kategorie && !p.angebotId), k = endpreis(a);
  oeffnen(a.anbieter + ' buchen', `<p>${k == null ? 'Es ist noch kein Preis eingetragen. Ihr könnt ihn später am Angebot ergänzen.' : `Der Preis von <b>${euro(k)}</b> kommt ins Budget. In welchen Posten?`}</p>
    ${offeneZusagen(id).length ? `<div class="hinweis"><b>Steht das im Vertrag?</b><br>${offeneZusagen(id).map(g => esc(g.text)).join('<br>')}</div>` : ''}
    <div class="knoepfe" style="flex-direction:column">${passt.map(p => knopf('buchenin', p.name + (p.plan == null ? '' : ` (geplant ${euro(p.plan)})`), 'euro', '', { id, posten: p.id })).join('')}${knopf('buchenin', 'Neuer Posten im Budget', 'plus', passt.length ? '' : 'primaer', { id })}${knopf('nurbuchen', 'Nur als gebucht markieren', 'check', '', { id })}</div>`);
}
function budgetFenster(b) {
  formOeffnen('Budget ' + BEREICH[b], [{ k: 'budget', l: 'Gesamtbudget in €', typ: 'geld', ph: 'z. B. 15.000' }, { k: 'basis', l: 'Kosten pro Gast rechnen mit', typ: 'wahl', opt: paare(BASIS) },
    { k: 'schaetz', l: 'Geschätzte Personenzahl', typ: 'zahl', hilfe: 'Gilt bei „Geschätzte Zahl“ und solange die Gästeliste leer ist.' }],
    { budget: einst('budget_' + b), basis: basisVon(b), schaetz: einst('schaetz_' + b) }, w => { einstSetzen({ ['budget_' + b]: w.budget, ['basis_' + b]: w.basis, ['schaetz_' + b]: w.schaetz }); speichern(); });
}
function mehrereFenster(b) {
  const v = vorgabe('personen', { b }), F = FORMEN.personen.felder().filter(f => ['gruppe', 'seite', 'art', 'statusH', 'statusP'].includes(f.k));
  formOeffnen('Mehrere Personen', [{ k: 'namen', l: 'Namen, einer pro Zeile', typ: 'lang', zeilen: 7, pflicht: true, ph: 'Max Muster\nMia Muster, 5', hilfe: 'Bei Kindern das Alter am Hochzeitstag dahinter schreiben, z. B. „Mia Muster, 5“.' }, ...F.map(f => ({ ...f, halb: true }))], v, w => {
    const n = personenAnlegen(w); speichern(); toast(mehrzahl(n, 'Person', 'Personen') + ' hinzugefügt.');
  }, null, 'Hinzufügen');
}
function personenAnlegen({ namen, ...rest }) {
  const l = namen.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  l.forEach(z => {
    const m = z.match(/^(.*\S)\s*[,;]\s*(\d{1,3})(\s*(J\.?|Jahre?))?$/i), w = m ? { ...rest, name: m[1], alter: Number(m[2]) } : { ...rest, name: z };
    setze('personen', null, umwandeln('personen', w));
  });
  return l.length;
}
/* ---------- Texte an Anbieter und Gespräche ---------- */
/* entwurf.texte merkt sich je Art, was schon geändert wurde, solange das Fenster nicht neu geöffnet wird */
let entwurf = null;
function schreibenFenster(id, art) {
  const a = finde('angebote', id);
  if (!entwurf || entwurf.id !== id) entwurf = { id, texte: {} };
  entwurf.art = art; const t = entwurf.texte[art] ??= mailText(a, art), liste = leistungenVon(a.bereich, a.kategorie).some(l => l.prio !== 'egal');
  const tipp = art === 'anfrage' && !liste ? `<div class="hinweis">Legt zuerst fest, was ihr braucht. Dann fragt der Text gleich danach.<br>${knopf('leistungen', 'Muss und Wunsch', 'liste', 'klein', { b: a.bereich, k: a.kategorie })}</div>`
    : art === 'zusagen' ? '<div class="hinweis">Eine Zusage kann schon verbindlich sein. Erst senden, wenn Preis, Termin und Leistungen geklärt sind.</div>' : '';
  oeffnen('Schreiben an ' + a.anbieter, `<div class="felder"><div class="feld"><label for="mailart">Was wollt ihr schreiben?</label><select id="mailart">${optionen(MAILART, art)}</select></div></div>${tipp}<div class="felder">
    <div class="feld"><label for="mailbetreff">Betreff</label><input id="mailbetreff" autocomplete="off" value="${esc(t.betreff)}"></div>
    <div class="feld"><label for="mailtext">Text</label><textarea id="mailtext" rows="14">${esc(t.text)}</textarea><small id="mailfehlt" class="spaet"></small></div></div>
    ${mailOk(a.mail) ? '' : '<p class="leise">Es ist keine E-Mail-Adresse eingetragen. Kopiert den Text, zum Beispiel für ein Kontaktformular.</p>'}`,
    knopf('mailkopieren', 'Kopieren', 'copy', mailOk(a.mail) ? '' : 'primaer') + (mailOk(a.mail) ? knopf('mailoeffnen', 'E-Mail öffnen', 'brief', 'primaer') : ''));
  const merken = () => {
    t.betreff = $('mailbetreff').value; t.text = $('mailtext').value;
    const luecken = (t.betreff + '\n' + t.text).match(/\[[^\]\n]+\]/g); $('mailfehlt').textContent = luecken ? 'Bitte noch ergänzen: ' + luecken.join(', ') : '';
  };
  $('mailbetreff').oninput = $('mailtext').oninput = merken; merken();
  $('mailart').onchange = e => schreibenFenster(id, e.target.value);
}
function verschicktFenster(weg) {
  const { id, art } = entwurf, a = finde('angebote', id);
  oeffnen('Abgeschickt?', `<p>Die App kann nicht sehen, ob die Nachricht an ${esc(a.anbieter)} wirklich verschickt wurde.</p>
    <div class="knoepfe" style="flex-direction:column">${knopf('mailweg', 'Ja, abgeschickt', 'check', 'primaer', { id: weg })}${knopf('mailzurueck', 'Zurück zum Text', 'edit')}${knopf('zu', 'Nein, später', '')}</div>`);
}
async function mailKopieren() {
  const e = $('mailtext'); let ok = false;
  try { await navigator.clipboard.writeText(e.value); ok = true; } catch { e.focus(); e.select(); try { ok = document.execCommand('copy'); } catch {} }
  if (!ok) { toast('Kopieren klappt hier nicht. Bitte den markierten Text von Hand kopieren.'); return; }
  verschicktFenster('nachricht'); toast('Text kopiert.');
}
function mailWeg(weg) {
  const { id, art } = entwurf; entwurf = null; schliessen();
  mitRueckgaengig(VERSCHICKT[art] + '. Im Verlauf notiert.', () => verschickt(id, art, weg));
  if (art === 'zusagen' && finde('angebote', id).status !== 'gebucht') AKTION.buchen({ id });
}
function gespraecheFenster(id) {
  oeffnen('Gespräche: ' + finde('angebote', id).anbieter, gespraecheHtml(id), knopf('form', 'Gespräch notieren', 'plus', 'primaer', { liste: 'gespraeche', angebot: id }));
}

/* ---------- Leistungen ---------- */
function leistungenFenster(b, k) {
  const l = leistungenVon(b, k), neu = leistungenVorschlag(b, k).some(v => !finde('leistungen', v.id) && !(v.id in daten.geloescht));
  oeffnen('Muss und Wunsch: ' + kat(k)[0], `<p class="leise">Was braucht ihr unbedingt, was wäre schön? Danach tragt ihr bei jedem Angebot ein, was enthalten ist. Nötige Extras zählen zum Endpreis.</p>
    ${l.map(x => `<div class="z"><span class="text">${esc(x.name)}</span><select class="status${x.prio === 'muss' ? ' s-gebucht' : ''}" data-c="prio" data-id="${esc(x.id)}" aria-label="${esc(x.name)}">${optionen(PRIO, x.prio)}</select><button type="button" class="nackt" data-a="leistungweg" data-id="${esc(x.id)}" aria-label="${esc(x.name)} löschen">${ic('trash')}</button></div>`).join('') || leerText('Noch keine Leistungen.')}
    ${neu ? knopf('leistungvorschlag', 'Vorschläge übernehmen', 'liste', l.length ? 'voll' : 'primaer voll', { b, k }) : ''}
    <form id="leistungneu" class="zeile" novalidate><input id="leistungname" placeholder="Eigene Leistung" aria-label="Eigene Leistung"><button class="primaer" style="flex:0" aria-label="Hinzufügen">${ic('plus')}</button></form>`, `<button type="button" class="primaer" data-a="zu">Fertig</button>`);
  $('leistungneu').onsubmit = e => {
    e.preventDefault(); const name = $('leistungname').value.trim(); if (!name) return;
    setze('leistungen', null, { bereich: b, kategorie: k, name, prio: 'muss' }); speichern(); leistungenFenster(b, k); $('leistungname').focus();
  };
}
/* Was ein Angebot zu jeder Leistung sagt */
function angebotLeistungen(id) {
  const a = finde('angebote', id), felder = leistungenVon(a.bereich, a.kategorie).filter(l => l.prio !== 'egal').flatMap(l => [
    { k: 'l_' + l.id, l: `${l.name} (${PRIO[l.prio] || ''})`, typ: 'wahl', opt: [['', 'Noch offen'], ...paare(STAND)] },
    { k: 'lb_' + l.id, l: 'Aufpreis in €', typ: 'geld', halb: true, wenn: ['l_' + l.id, 'extra'] }, { k: 'lg_' + l.id, l: 'pro Gast', typ: 'haken', halb: true, wenn: ['l_' + l.id, 'extra'] }]);
  formOeffnen(a.anbieter, felder, a, w => { angebotSpeichern(id, w); speichern(); });
}
const stufenFenster = () => formOeffnen('Altersstufen für Kinder', [1, 2, 3].map(i => ({ k: 'stufe' + i, l: `Stufe ${i} bis (Jahre)`, typ: 'zahl', hilfe: i === 3 ? 'Leer lassen, wenn zwei Stufen reichen. Wer älter ist, zählt als erwachsen.' : '' })),
  Object.fromEntries([1, 2, 3].map(i => ['stufe' + i, grenzen()[i - 1] ?? null])), w => { einstSetzen(w); speichern(); });

/* ---------- Mehrere Gäste gemeinsam ändern ---------- */
const LASSEN = '_';
/* Nur ausgefüllte Felder ändern: Auswahl „Nicht ändern“ und leere Textfelder bleiben, „-“ leert ein Textfeld.
   Liefert die Zahl der Personen, bei denen sich etwas geändert hat. */
function massenAendern(ids, w) {
  const werte = {};
  Object.keys(w).forEach(k => {
    if (w[k] === LASSEN || (w[k] == null && !['seite', 'tischId'].includes(k))) return;
    werte[k] = k === 'uebernachtung' ? w[k] === 'ja' : w[k] === '-' ? null : w[k];
  });
  let n = 0;
  ids.map(id => finde('personen', id)).filter(Boolean).forEach(p => {
    if (!Object.keys(werte).some(k => (k === 'uebernachtung' ? !!p[k] : p[k] ?? null) !== werte[k])) return;
    felderSetzen(p, werte); n++;
  });
  return n;
}
function massenFenster() {
  const ids = [...ui.wahl], alle = FORMEN.personen.felder(), feld = k => alle.find(f => f.k === k);
  const wahl = (f, opt) => ({ ...f, typ: 'wahl', halb: true, opt: [[LASSEN, 'Nicht ändern'], ...opt] }), text = k => ({ ...feld(k), halb: true, ph: 'nicht ändern' });
  const felder = [...['statusH', 'statusP', 'seite', 'art'].map(k => wahl(feld(k), feld(k).opt)), text('gruppe'), text('rolle'), { ...text('kost'), hilfe: 'Ein Minus (-) leert Gruppe, Rolle oder Essen.' },
    wahl({ k: 'uebernachtung', l: 'Übernachtung' }, [['ja', 'Wird gebraucht'], ['nein', 'Nicht nötig']]),
    ...(daten.tische.length ? [wahl({ k: 'tischId', l: 'Tisch' }, [['', 'Kein Tisch'], ...daten.tische.map(t => [t.id, t.name])])] : [])];
  const start = Object.fromEntries(felder.filter(f => f.typ === 'wahl').map(f => [f.k, LASSEN]));
  formOeffnen(mehrzahl(ids.length, 'Person', 'Personen') + ' ändern', felder, start, w => {
    let n = 0; mitRueckgaengig('', () => { n = massenAendern(ids, w); if (n) ui.wahl = null; });
    n ? $('tmsg').textContent = mehrzahl(n, 'Person', 'Personen') + ' geändert.' : toast('Es wurde nichts geändert.');
  }, null, 'Für alle übernehmen');
}
/* Auswahl umschalten: sind schon alle gewählt, werden sie abgewählt */
function wahlUmschalten(ids) { const alle = ids.every(id => ui.wahl.has(id)); ids.forEach(id => alle ? ui.wahl.delete(id) : ui.wahl.add(id)); render(); }

/* Wer zur Hochzeit kommt oder kommen soll und beim Polterabend noch nicht geführt wird */
function gaesteUebernehmen() {
  const l = daten.personen.filter(p => !['nein', 'abgesagt'].includes(gastStatus(p, 'h')) && gastStatus(p, 'p') === 'nein');
  l.forEach(p => felderSetzen(p, { statusP: 'geplant' }));
  return l.length;
}

/* ---------- Export ---------- */
function herunterladen(inhalt, name, typ) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([inhalt], { type: typ })); a.download = name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const exportName = endung => `hochzeitsplaner-${heute()}.${endung}`;
const exportText = () => JSON.stringify(daten, null, 2);
async function senden() {
  try {
    const f = new File([exportText()], exportName('json'), { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: 'Hochzeitsplaner' }); return; }
  } catch (e) { if (e.name === 'AbortError') return; }
  herunterladen(exportText(), exportName('json'), 'application/json'); toast('Datei gespeichert. Jetzt per Messenger oder E-Mail schicken.');
}
/* Texte, die Excel als Formel lesen würde, bekommen ein Hochkomma */
const csvText = z => '\ufeff' + z.map(r => r.map(w => '"' + (typeof w === 'number' ? zahlText(w) : String(w ?? '').replace(/^(?=[=+\-@])/, "'")).replace(/"/g, '""') + '"').join(';')).join('\r\n');
function csvZeilen(art) {
  if (art === 'gaeste') return [['Name', 'Gruppe', 'Gehört zu', 'Art', 'Alter', 'Rolle', 'Hochzeit', 'Polterabend', 'Essen', 'Allergien', 'Übernachtung', 'Tisch', 'Telefon', 'E-Mail', 'Adresse', 'Notiz'],
    ...daten.personen.map(p => [p.name, p.gruppe, seiteName(p.seite), istKind(p) ? 'Kind' : 'Erwachsen', alterVon(p), p.rolle, GAST[gastStatus(p, 'h')], GAST[gastStatus(p, 'p')], p.kost, p.allergien, p.uebernachtung ? 'ja' : '', finde('tische', p.tischId)?.name, p.tel, p.mail, p.adresse, p.notiz])];
  if (art === 'budget') return [['Bereich', 'Kategorie', 'Posten', 'Geplant', 'Kosten', 'Bezahlt', 'Noch zu zahlen', 'Zahlung', 'Betrag', 'Fällig', 'Bezahlt am', 'Wer'],
    ...daten.posten.flatMap(p => { const z = postenZahlen(p); return [[BEREICH[p.bereich], kat(p.kategorie)[0], p.name, p.plan, z.kosten, z.bezahlt, z.offen, '', '', '', '', ''], ...z.zahlungen.map(x => [BEREICH[p.bereich], kat(p.kategorie)[0], p.name, '', '', '', '', x.name || 'Zahlung', x.betrag, x.faellig, x.bezahlt ? x.bezahltAm || 'ja' : '', x.wer])]; })];
  return [['Bereich', 'Kategorie', 'Anbieter', 'Stand', 'Endpreis', 'Pro Gast', 'Nötiges fehlt', 'Noch offen', 'Angefragt am', 'Gültig bis', 'Sterne', 'Leistung', 'Kontakt', 'Telefon', 'E-Mail', 'Webseite', 'Notiz'],
    ...daten.angebote.map(a => [BEREICH[a.bereich], kat(a.kategorie)[0], a.anbieter, ANGEBOT[a.status], endpreis(a), a.art === 'gast' ? a.proGast : '', bewertung(a).fehlt.map(l => l.name).join(', '), bewertung(a).offen.map(l => l.name).join(', '), a.angefragtAm, a.gueltigBis, a.sterne, a.leistung, a.kontakt, a.tel, a.mail, a.web, a.notiz])];
}

/* ---------- Import ---------- */
let importStand = null;
const istLeer = d => LISTEN.every(l => !d[l].length);
$('importDatei').onchange = async e => {
  const datei = e.target.files[0]; e.target.value = '';
  if (!datei) return;
  let d = null; try { d = pruefen(JSON.parse(await datei.text())); } catch {}
  if (!d) { toast('Das ist keine Datei aus dem Hochzeitsplaner.'); return; }
  importStand = d;
  if (istLeer(daten)) { importieren('ersetzen'); return; }
  oeffnen('Stand übernehmen', `<p>Die Datei enthält ${mehrzahl(d.personen.length, 'Person', 'Personen')}, ${mehrzahl(d.posten.length, 'Posten', 'Posten')}, ${mehrzahl(d.angebote.length, 'Angebot', 'Angebote')} und ${mehrzahl(d.aufgaben.length, 'Aufgabe', 'Aufgaben')}.</p>
    <p class="leise">Zusammenführen behält beide Stände, bei Unterschieden gewinnt die neuere Änderung. Ersetzen verwirft, was hier eingetragen ist.</p>
    <div class="knoepfe" style="flex-direction:column">${knopf('importieren', 'Zusammenführen', 'refresh', 'primaer', { id: 'mischen' })}${knopf('importieren', 'Alles hier ersetzen', 'upload', 'warn', { id: 'ersetzen' })}</div>`);
};
function importieren(art) { const d = importStand; schliessen(); mitRueckgaengig(art === 'mischen' ? 'Stände zusammengeführt.' : 'Stand übernommen.', () => { daten = art === 'mischen' ? mischen(daten, d) : d; }); }

/* ---------- Aktionen (data-a) ---------- */
function gehe(seite, polter) { ui.seite = seite; if (polter) ui.polter = polter; ui.filter = 'alle'; ui.suche = ''; ui.angebotKat = ''; ui.wahl = null; render(); scrollTo(0, 0); }
const umschalten = (liste, id, k) => { const s = finde(liste, id); felderSetzen(s, { [k]: !s[k] }); speichern(); };
const AKTION = {
  seite: d => gehe(d.id), polter: d => gehe('polter', d.id), filter: d => { ui.filter = d.id; render(); }, angebotkat: d => { ui.angebotKat = d.id; render(); },
  klappen: d => { ui.offen.add(d.id); render(); }, fertige: () => { ui.fertige = !ui.fertige; render(); },
  form: d => satzFormular(d.liste, d.id, d), zu: schliessen, formloeschen: () => { const f = formular; schliessen(); f.loeschenFn(); },
  erledigen: d => { const a = finde('aufgaben', d.id); mitRueckgaengig(a.erledigt ? 'Aufgabe wieder offen.' : 'Aufgabe erledigt.', () => felderSetzen(a, { erledigt: !a.erledigt })); },
  bezahlen: d => { const z = finde('zahlungen', d.id); mitRueckgaengig(z.bezahlt ? 'Zahlung wieder offen.' : 'Als bezahlt markiert.', () => felderSetzen(z, { bezahlt: !z.bezahlt, bezahltAm: z.bezahlt ? null : heute() })); },
  dank: d => umschalten('geschenke', d.id, 'dank'), mitgebracht: d => umschalten('mitbringen', d.id, 'erledigt'),
  zeigen: d => satzFormular({ aufgabe: 'aufgaben', zahlung: 'zahlungen' }[d.art] || 'angebote', d.id),
  terminvergleich: () => oeffnen('Termine vergleichen', terminVergleichHtml(), `<button type="button" class="primaer" data-a="zu">Schließen</button>`),
  gaestezahlen: d => formOeffnen('Gästezahlen vergleichen', [1, 2, 3].map(i => ({ k: `gz${i}_${d.b}`, l: `${i}. Gästezahl`, typ: 'zahl' })), daten.einst, w => { einstSetzen(w); speichern(); }),
  termin: d => { mitPreisabgleich(() => einstSetzen({ terminId: d.id, terminFix: false })); speichern(); toast('Alle Fristen und Preise rechnen jetzt mit diesem Termin.'); }, terminfix: () => { einstSetzen({ terminFix: !einst('terminFix') }); speichern(); },
  vorschlag: d => { let n = 0; const quelle = { aufgaben: aufgabenVorschlag, posten: postenVorschlag, ablauf: ablaufVorschlag }[d.liste](d.b); mitRueckgaengig('', () => n = vorschlaegeUebernehmen(d.liste, quelle)); n ? $('tmsg').textContent = `${n} Vorschläge übernommen.` : toast('Alle Vorschläge sind schon da oder wurden gelöscht.'); },
  wahlan: () => { ui.wahl = new Set(); render(); }, wahlaus: () => { ui.wahl = null; render(); }, wahl: d => wahlUmschalten([d.id]),
  wahlalle: () => wahlUmschalten(gaesteSichtbar(bereich()).map(p => p.id)), wahlgruppe: d => wahlUmschalten(gaesteSichtbar(bereich()).filter(p => gruppeVon(p) === d.id).map(p => p.id)),
  wahlaendern: massenFenster,
  wahlloeschen: () => { const ids = [...ui.wahl], t = mehrzahl(ids.length, 'Person', 'Personen'); if (confirm(`${t} wirklich löschen?`)) { ui.wahl = null; mitRueckgaengig(t + ' gelöscht.', () => ids.forEach(id => loesche('personen', id))); } },
  mehrere: d => mehrereFenster(d.b), gaesteuebernehmen: () => { let n = 0; mitRueckgaengig('', () => n = gaesteUebernehmen()); n ? $('tmsg').textContent = mehrzahl(n, 'Person', 'Personen') + ' übernommen.' : toast('Alle Hochzeitsgäste sind schon dabei.'); },
  budget: d => budgetFenster(d.b), stufen: stufenFenster,
  leistungen: d => leistungenFenster(d.b, d.k), leistungenangebot: d => angebotLeistungen(d.id),
  leistungvorschlag: d => { vorschlaegeUebernehmen('leistungen', leistungenVorschlag(d.b, d.k)); speichern(); leistungenFenster(d.b, d.k); },
  leistungweg: d => { const l = finde('leistungen', d.id), { bereich: b, kategorie: k } = l; mitPreisabgleich(() => loesche('leistungen', d.id)); speichern(); leistungenFenster(b, k); },
  schreiben: d => { entwurf = null; schreibenFenster(d.id, mailArtFuer(finde('angebote', d.id))); }, mailkopieren: mailKopieren, mailzurueck: () => schreibenFenster(entwurf.id, entwurf.art), mailweg: d => mailWeg(d.id),
  mailoeffnen: () => { const t = entwurf.texte[entwurf.art]; location.href = mailLink(finde('angebote', entwurf.id).mail, t.betreff, t.text); verschicktFenster('mail'); },
  gespraeche: d => gespraecheFenster(d.id), imvertrag: d => { umschalten('gespraeche', d.id, 'vertrag'); gespraecheFenster(finde('gespraeche', d.id).angebotId); },
  vergleich: d => oeffnen('Vergleich: ' + kat(d.k)[0], vergleichHtml(d.b, d.k), `<button type="button" class="primaer" data-a="zu">Schließen</button>`),
  angefragt: d => { felderSetzen(finde('angebote', d.id), { status: 'angefragt', angefragtAm: heute() }); speichern(); toast(`Erinnerung zum Nachfragen in ${NACHFASSEN_TAGE} Tagen.`); },
  buchen: d => daten.posten.some(p => p.angebotId === d.id) ? AKTION.nurbuchen(d) : buchenFenster(d.id),
  buchenin: d => { schliessen(); mitRueckgaengig('Gebucht und ins Budget übernommen.', () => buchen(d.id, d.posten)); },
  nurbuchen: d => { schliessen(); mitRueckgaengig('Als gebucht markiert.', () => felderSetzen(finde('angebote', d.id), { status: 'gebucht' })); },
  polterdaten: () => formOeffnen('Polterabend', [{ k: 'polterTage', l: 'Tage vor der Hochzeit', typ: 'zahl', hilfe: 'So wandert der Polterabend mit, wenn sich der Hochzeitstermin ändert.' }, { k: 'polterDatum', l: 'Oder festes Datum', typ: 'datum' }, { k: 'polterOrt', l: 'Ort' }, { k: 'polterNotiz', l: 'Notiz', typ: 'lang' }],
    { ...daten.einst, polterTage: einst('polterTage') ?? 1 }, w => { einstSetzen(w); speichern(); }),
  namen: () => formOeffnen('Eure Namen', [{ k: 'name1', l: 'Partner:in 1' }, { k: 'name2', l: 'Partner:in 2' }], daten.einst, w => { einstSetzen(w); speichern(); }),
  senden, export: () => herunterladen(exportText(), exportName('json'), 'application/json'), import: () => $('importDatei').click(), importieren: d => importieren(d.id),
  csv: d => herunterladen(csvText(csvZeilen(d.id)), `hochzeit-${d.id}-${heute()}.csv`, 'text/csv'),
  allesloeschen: () => { if (confirm('Wirklich alle Daten auf diesem Gerät löschen?')) mitRueckgaengig('Alle Daten gelöscht.', () => daten = leer()); }
};
document.addEventListener('click', e => {
  if (e.target === fenster) { const r = fenster.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) schliessen(); return; }
  const k = e.target.closest('[data-a]'); if (k) AKTION[k.dataset.a]({ ...k.dataset });
});
document.addEventListener('change', e => {
  const d = e.target.dataset;
  if (d.c === 'status') { setze('personen', d.id, { [d.feld]: e.target.value }); speichern(); }
  if (d.c === 'prio') { const l = finde('leistungen', d.id); mitPreisabgleich(() => felderSetzen(l, { prio: e.target.value })); speichern(); leistungenFenster(l.bereich, l.kategorie); }
  if (d.c === 'tisch') { setze('personen', d.id, { tischId: e.target.value || null }); speichern(); }
});
document.addEventListener('input', e => { if (e.target.id === 'suche') { ui.suche = e.target.value; render(); } });
document.addEventListener('toggle', e => { const k = e.target.dataset && e.target.dataset.klapp; if (k) e.target.open ? ui.offen.add(k) : ui.offen.delete(k); }, true);
/* App in zwei Tabs offen: Stand des anderen Tabs übernehmen */
window.addEventListener('storage', e => { if (e.key === SPEICHER && !TESTMODUS) { daten = laden(); render(); } });

render();

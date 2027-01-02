/* Hochzeitsplaner – Daten, Berechnungen und Zusammenführen. Kein Zugriff auf die Oberfläche.
   Alle Daten liegen nur in diesem Browser (localStorage). */
const SPEICHER = 'hochzeit-daten';
const FORMAT = 'hochzeitsplaner';
/* Testmodus (tests.html lädt index.html?test): nichts wird gelesen oder gespeichert */
const TESTMODUS = new URLSearchParams(location.search).has('test');
if (TESTMODUS) window.__hochzeitTest = code => (0, eval)(code);

const LISTEN = ['termine', 'personen', 'posten', 'zahlungen', 'angebote', 'aufgaben', 'ablauf', 'mitbringen', 'tische', 'geschenke', 'notizen'];

/* ---------- Auswahlwerte ---------- */
const BEREICH = { h: 'Hochzeit', p: 'Polterabend' };
const GAST = { nein: 'Nicht eingeladen', geplant: 'Geplant', eingeladen: 'Eingeladen', zugesagt: 'Zugesagt', abgesagt: 'Abgesagt' };
const ANGEBOT = { anfragen: 'Noch anfragen', angefragt: 'Angefragt', erhalten: 'Angebot da', gebucht: 'Gebucht', abgelehnt: 'Abgelehnt' };
const BASIS = { erwartet: 'Alle ohne Absage', zugesagt: 'Nur Zusagen', schaetzung: 'Geschätzte Zahl' };
const NACHFASSEN_TAGE = 14;

/* ---------- Kleine Helfer ---------- */
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const kopie = x => JSON.parse(JSON.stringify(x));
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const istDatum = s => /^\d{4}-\d{2}-\d{2}$/.test(s || '');
const vonIso = s => { const [j, m, t] = s.split('-').map(Number); return new Date(j, m - 1, t); };
const heute = () => iso(new Date());
const plusTage = (s, n) => { const d = vonIso(s); d.setDate(d.getDate() + n); return iso(d); };
const tageBis = (s, ab = heute()) => Math.round((vonIso(s) - vonIso(ab)) / 864e5);
const cent = n => Math.round((n + Number.EPSILON) * 100) / 100;
/* „1.234,50 €“ → 1234.5 · leer → null · ungültig oder negativ → NaN */
function zahl(text) {
  const t = String(text ?? '').trim().replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  return isFinite(n) && n >= 0 ? cent(n) : NaN;
}

/* ---------- Datensätze ----------
   Jeder Satz hat id und f: {feld: Zeitstempel}. So lassen sich zwei Stände Feld für Feld zusammenführen. */
function leer() {
  const d = { format: FORMAT, version: 1, einst: { id: 'einst', f: {} }, geloescht: {} };
  LISTEN.forEach(l => d[l] = []);
  return d;
}
const istObj = v => v && typeof v === 'object' && !Array.isArray(v);
const idOk = s => typeof s === 'string' && /^[\w-]+$/.test(s);
function saubererSatz(s) {
  const r = { id: s.id, f: {} };
  Object.keys(s).forEach(k => {
    if (k === 'id' || k === 'f' || !/^\w+$/.test(k) || k === '__proto__' || istObj(s[k]) || Array.isArray(s[k])) return;
    r[k] = s[k]; r.f[k] = Number(istObj(s.f) && s.f[k]) || 0;
  });
  return r;
}
/* Prüft eine Datei oder den Speicher und füllt Fehlendes auf. Ungültig → null */
function pruefen(d) {
  if (!istObj(d) || d.format !== FORMAT) return null;
  const r = leer();
  if (istObj(d.einst)) r.einst = saubererSatz({ ...d.einst, id: 'einst' });
  LISTEN.forEach(l => {
    const da = new Set();
    (Array.isArray(d[l]) ? d[l] : []).forEach(s => { if (istObj(s) && idOk(s.id) && !da.has(s.id)) { da.add(s.id); r[l].push(saubererSatz(s)); } });
  });
  if (istObj(d.geloescht)) Object.keys(d.geloescht).forEach(k => { if (idOk(k) && k !== '__proto__') r.geloescht[k] = Number(d.geloescht[k]) || 0; });
  return r;
}

let daten = laden();
function laden() {
  if (TESTMODUS) return leer();
  try { return pruefen(JSON.parse(localStorage.getItem(SPEICHER))) || leer(); } catch { return leer(); }
}
function sichern() {
  if (TESTMODUS) return true;
  try { localStorage.setItem(SPEICHER, JSON.stringify(daten)); return true; } catch { return false; }
}

const finde = (liste, id) => daten[liste].find(s => s.id === id);
const juengste = s => Math.max(0, ...Object.values(s.f || {}));
function felderSetzen(satz, werte) {
  Object.keys(werte).forEach(k => {
    const neu = werte[k] ?? null;
    if ((satz[k] ?? null) === neu) return;
    satz[k] = neu;
    satz.f[k] = Math.max(Date.now(), (satz.f[k] || 0) + 1);
  });
  return satz;
}
/* Satz ändern oder (ohne vorhandene id) neu anlegen */
function setze(liste, id, werte) {
  let s = id && finde(liste, id);
  if (!s) { s = { id: id || uid(), f: {} }; daten[liste].push(s); }
  return felderSetzen(s, werte);
}
const einst = k => daten.einst[k] ?? null;
const einstSetzen = werte => felderSetzen(daten.einst, werte);

function loesche(liste, id) {
  const s = finde(liste, id);
  if (!s) return;
  if (liste === 'posten') daten.zahlungen.filter(z => z.postenId === id).forEach(z => loesche('zahlungen', z.id));
  if (liste === 'tische') daten.personen.filter(p => p.tischId === id).forEach(p => felderSetzen(p, { tischId: null }));
  if (liste === 'termine' && einst('terminId') === id) einstSetzen({ terminId: null, terminFix: false });
  daten[liste] = daten[liste].filter(x => x.id !== id);
  daten.geloescht[id] = Math.max(Date.now(), juengste(s) + 1);
}

/* ---------- Zwei Stände zusammenführen ----------
   Pro Feld gewinnt die neuere Änderung, Gelöschtes bleibt gelöscht, außer es wurde danach noch geändert. */
function satzMischen(a, b) {
  const r = { id: a.id, f: {} };
  new Set([...Object.keys(a), ...Object.keys(b)]).forEach(k => {
    if (k === 'id' || k === 'f') return;
    const ta = k in a ? a.f[k] || 0 : -1, tb = k in b ? b.f[k] || 0 : -1;
    /* Gleichstand: auf beiden Geräten gleich entscheiden */
    const ausB = tb > ta || (tb === ta && JSON.stringify(b[k]) > JSON.stringify(a[k]));
    r[k] = ausB ? b[k] : a[k]; r.f[k] = Math.max(ta, tb);
  });
  return r;
}
function mischen(a, b) {
  const r = leer();
  r.einst = satzMischen(a.einst, b.einst);
  [a, b].forEach(d => Object.keys(d.geloescht).forEach(k => r.geloescht[k] = Math.max(r.geloescht[k] || 0, d.geloescht[k])));
  LISTEN.forEach(l => {
    const mb = new Map(b[l].map(s => [s.id, s])), ma = new Map(a[l].map(s => [s.id, s]));
    [...a[l].map(s => mb.has(s.id) ? satzMischen(s, mb.get(s.id)) : kopie(s)), ...b[l].filter(s => !ma.has(s.id)).map(kopie)]
      .forEach(s => { if (s.id in r.geloescht) { if (r.geloescht[s.id] >= juengste(s)) return; delete r.geloescht[s.id]; } r[l].push(s); });
  });
  /* Zahlungen ohne Posten gibt es nicht */
  const posten = new Set(r.posten.map(p => p.id));
  r.zahlungen = r.zahlungen.filter(z => posten.has(z.postenId) || (r.geloescht[z.id] = Math.max(Date.now(), juengste(z) + 1), false));
  return r;
}

/* ---------- Termine: Datum darf offen, vorläufig oder fest sein ---------- */
function hochzeitsTermin() { const t = finde('termine', einst('terminId')); return t && istDatum(t.datum) ? t : null; }
/* Ist nur der Monat klar, wird mit der Monatsmitte gerechnet */
function hochzeitsDatum() { const t = hochzeitsTermin(); return t ? (t.nurMonat ? t.datum.slice(0, 8) + '15' : t.datum) : null; }
function polterDatum() {
  if (istDatum(einst('polterDatum'))) return einst('polterDatum');
  const h = hochzeitsDatum();
  return h ? plusTage(h, -(einst('polterTage') ?? 1)) : null;
}
const datumVon = b => b === 'p' ? polterDatum() : hochzeitsDatum();

/* ---------- Gäste ---------- */
const statusFeld = b => b === 'p' ? 'statusP' : 'statusH';
const gastStatus = (p, b) => GAST[p[statusFeld(b)]] ? p[statusFeld(b)] : 'nein';
function gaesteZahlen(b) {
  const z = { nein: 0, geplant: 0, eingeladen: 0, zugesagt: 0, abgesagt: 0 };
  daten.personen.forEach(p => z[gastStatus(p, b)]++);
  z.offen = z.geplant + z.eingeladen;
  z.gesamt = z.offen + z.zugesagt + z.abgesagt;
  return z;
}
const basisVon = b => BASIS[einst('basis_' + b)] ? einst('basis_' + b) : 'erwartet';
/* Personenzahl, mit der Kosten pro Gast gerechnet werden */
function anzahl(b) {
  const basis = basisVon(b), geschaetzt = einst('schaetz_' + b) || 0;
  if (basis === 'schaetzung') return { erw: geschaetzt, kind: 0, ges: geschaetzt, geschaetzt: true };
  const ok = basis === 'zugesagt' ? ['zugesagt'] : ['geplant', 'eingeladen', 'zugesagt'];
  const l = daten.personen.filter(p => ok.includes(gastStatus(p, b)));
  if (basis === 'erwartet' && !l.length) return { erw: geschaetzt, kind: 0, ges: geschaetzt, geschaetzt: true };
  const kind = l.filter(p => p.art === 'kind').length;
  return { erw: l.length - kind, kind, ges: l.length, geschaetzt: false };
}

/* ---------- Kosten ----------
   art 'fest': Feld preis · art 'gast': proGast × Erwachsene + proKind × Kinder (ohne proKind zählt proGast) */
function kosten(s) {
  if (s.art !== 'gast') return s.preis ?? null;
  if (s.proGast == null) return null;
  const n = anzahl(s.bereich);
  return cent(s.proGast * n.erw + (s.proKind ?? s.proGast) * n.kind);
}
function postenZahlen(p) {
  const k = kosten(p), z = daten.zahlungen.filter(x => x.postenId === p.id);
  const bezahlt = cent(z.filter(x => x.bezahlt).reduce((s, x) => s + (x.betrag || 0), 0));
  const erwartet = k ?? p.plan ?? 0;
  return { plan: p.plan ?? k ?? 0, kosten: k, erwartet, bezahlt, offen: Math.max(0, cent(erwartet - bezahlt)), zuviel: Math.max(0, cent(bezahlt - erwartet)), zahlungen: z };
}
function budgetZahlen(b) {
  const r = { plan: 0, erwartet: 0, bezahlt: 0, offen: 0 };
  daten.posten.filter(p => p.bereich === b).forEach(p => { const z = postenZahlen(p); Object.keys(r).forEach(k => r[k] = cent(r[k] + z[k])); });
  r.budget = einst('budget_' + b);
  /* Mehr bezahlt als erwartet zählt ebenfalls gegen das Budget */
  r.gebraucht = cent(r.bezahlt + r.offen);
  r.rest = r.budget == null ? null : cent(r.budget - r.gebraucht);
  return r;
}
/* Summen je Zahler, getrennt nach bezahlt und noch offen */
function jeZahler(b) {
  const posten = new Set(daten.posten.filter(p => p.bereich === b).map(p => p.id)), m = new Map();
  daten.zahlungen.filter(z => posten.has(z.postenId)).forEach(z => {
    const wer = (z.wer || '').trim() || 'Ohne Angabe', e = m.get(wer) || { wer, bezahlt: 0, offen: 0 };
    e[z.bezahlt ? 'bezahlt' : 'offen'] = cent(e[z.bezahlt ? 'bezahlt' : 'offen'] + (z.betrag || 0));
    m.set(wer, e);
  });
  return [...m.values()].sort((a, c) => (c.bezahlt + c.offen) - (a.bezahlt + a.offen));
}

/* ---------- Angebote ---------- */
/* Tag, an dem nachgefragt werden soll (nur solange die Antwort fehlt) */
function nachfassen(a) {
  if (a.status !== 'angefragt') return null;
  if (istDatum(a.nachfassenAm)) return a.nachfassenAm;
  return istDatum(a.angefragtAm) ? plusTage(a.angefragtAm, NACHFASSEN_TAGE) : null;
}
/* id des günstigsten Angebots einer Kategorie, sobald mindestens zwei Preise vorliegen.
   Abgelehnte und am gewählten Termin belegte Anbieter zählen nicht. */
function guenstigstes(b, kat) {
  const belegt = 'frei_' + einst('terminId');
  const l = daten.angebote.filter(a => a.bereich === b && a.kategorie === kat && a.status !== 'abgelehnt' && !(b === 'h' && a[belegt] === 'belegt') && kosten(a) != null);
  return l.length < 2 ? null : l.reduce((m, a) => kosten(a) < kosten(m) ? a : m).id;
}
const PREISFELDER = ['art', 'preis', 'proGast', 'proKind'];
const preisWie = s => Object.fromEntries(PREISFELDER.map(k => [k, s[k] ?? null]));
/* Angebot buchen: Preis in einen vorhandenen Posten übernehmen oder neuen Posten anlegen */
function buchen(angebotId, postenId) {
  const a = finde('angebote', angebotId);
  felderSetzen(a, { status: 'gebucht' });
  const p = postenId && finde('posten', postenId);
  /* Angebot ohne Preis lässt einen schon eingetragenen Preis stehen */
  const werte = { ...(kosten(a) == null && p && kosten(p) != null ? {} : preisWie(a)), angebotId };
  if (!postenId) Object.assign(werte, { bereich: a.bereich, kategorie: a.kategorie, name: a.anbieter });
  return setze('posten', postenId, werte);
}
/* Angebot geändert: verknüpfter Posten zieht mit, solange sein Preis nicht von Hand angepasst wurde */
function angebotSpeichern(id, werte) {
  const alt = id && finde('angebote', id), vorher = alt && JSON.stringify(preisWie(alt));
  const a = setze('angebote', id, werte);
  if (alt) daten.posten.filter(p => p.angebotId === id && JSON.stringify(preisWie(p)) === vorher).forEach(p => felderSetzen(p, preisWie(a)));
  return a;
}

/* ---------- Aufgaben ---------- */
/* Festes Datum geht vor, sonst Hochzeits- bzw. Polterabend-Datum plus Abstand in Tagen */
function frist(a) {
  if (istDatum(a.faellig)) return a.faellig;
  const d = datumVon(a.bereich);
  return d && a.tage != null ? plusTage(d, a.tage) : null;
}
const PHASEN = [[-270, '12 bis 9 Monate vorher'], [-180, '9 bis 6 Monate vorher'], [-90, '6 bis 3 Monate vorher'], [-30, '3 bis 1 Monat vorher'], [-7, 'Letzter Monat'], [-1, 'Letzte Woche'], [0, 'Am Tag selbst'], [Infinity, 'Danach']];
function phase(a) {
  const d = datumVon(a.bereich);
  let t = a.tage;
  if (istDatum(a.faellig)) { if (!d) return PHASEN.length; t = tageBis(a.faellig, d); }
  if (t == null) return PHASEN.length;
  return PHASEN.findIndex(p => t <= p[0]);
}
const phaseName = i => PHASEN[i] ? PHASEN[i][1] : 'Ohne Zuordnung';

/* Vorschläge haben feste ids und Zeitstempel 1: auf zwei Geräten entstehen keine Doppelten
   und eigene Änderungen gewinnen immer. Gelöschte Vorschläge kommen nicht zurück. */
function vorschlaegeUebernehmen(liste, saetze) {
  let n = 0;
  saetze.forEach(v => {
    if (finde(liste, v.id) || v.id in daten.geloescht) return;
    const s = { ...v, f: {} };
    Object.keys(v).forEach(k => { if (k !== 'id') s.f[k] = 1; });
    daten[liste].push(s); n++;
  });
  return n;
}

/* ---------- Was steht an? (Startseite) ---------- */
/* Zahlungen und Angebote zuerst, sonst verschwinden sie hinter vielen Aufgaben */
const nachDringlichkeit = (x, y) => (x.art === 'aufgabe') - (y.art === 'aufgabe') || x.datum.localeCompare(y.datum);
function anstehend(b, tage = 14) {
  const bis = plusTage(heute(), tage), l = [];
  const dazu = (art, s, datum, titel, extra) => { if (datum && datum <= bis) l.push({ art, id: s.id, datum, titel, extra, bereich: b }); };
  daten.aufgaben.filter(a => a.bereich === b && !a.erledigt).forEach(a => dazu('aufgabe', a, frist(a), a.titel, a.wer));
  daten.posten.filter(p => p.bereich === b).forEach(p => daten.zahlungen.filter(z => z.postenId === p.id && !z.bezahlt && istDatum(z.faellig))
    .forEach(z => dazu('zahlung', z, z.faellig, p.name + (z.name ? ': ' + z.name : ''), z.betrag)));
  daten.angebote.filter(a => a.bereich === b).forEach(a => {
    dazu('nachfassen', a, nachfassen(a), a.anbieter + ': nachfragen');
    if (a.status === 'erhalten' && istDatum(a.gueltigBis)) dazu('angebot', a, a.gueltigBis, a.anbieter + (a.gueltigBis < heute() ? ': Angebot abgelaufen' : ': Angebot läuft ab'));
    if (istDatum(a.terminAm) && a.terminAm >= heute() && a.status !== 'abgelehnt') dazu('treffen', a, a.terminAm, a.anbieter + ': Termin vor Ort');
  });
  return l.sort(nachDringlichkeit);
}

/* ---------- Ablauf und Sitzplan ---------- */
/* Uhrzeiten vor 5 Uhr gehören ans Ende der Feier */
const zeitWert = z => !z ? '99' : z < '05:00' ? '3' + z : '1' + z;
const ablaufVon = b => daten.ablauf.filter(x => x.bereich === b).sort((x, y) => zeitWert(x.zeit).localeCompare(zeitWert(y.zeit)));
const mitZusage = () => daten.personen.filter(p => gastStatus(p, 'h') === 'zugesagt');
const amTisch = id => mitZusage().filter(p => p.tischId === id);
const ohneTisch = () => mitZusage().filter(p => !finde('tische', p.tischId));

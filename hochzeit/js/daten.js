/* Hochzeitsplaner – Daten, Berechnungen und Zusammenführen. Kein Zugriff auf die Oberfläche.
   Alle Daten liegen nur in diesem Browser (localStorage). */
const SPEICHER = 'hochzeit-daten';
const FORMAT = 'hochzeitsplaner';
/* Testmodus (tests.html lädt index.html?test): nichts wird gelesen oder gespeichert */
const TESTMODUS = new URLSearchParams(location.search).has('test');
if (TESTMODUS) window.__hochzeitTest = code => (0, eval)(code);

const LISTEN = ['termine', 'personen', 'posten', 'zahlungen', 'angebote', 'aufgaben', 'ablauf', 'mitbringen', 'tische', 'geschenke', 'notizen', 'leistungen', 'gespraeche'];

/* ---------- Auswahlwerte ---------- */
const BEREICH = { h: 'Hochzeit', p: 'Polterabend' };
const GAST = { nein: 'Nicht eingeladen', geplant: 'Geplant', eingeladen: 'Eingeladen', zugesagt: 'Zugesagt', abgesagt: 'Abgesagt' };
const ANGEBOT = { anfragen: 'Noch anfragen', angefragt: 'Angefragt', erhalten: 'Angebot da', gebucht: 'Gebucht', abgelehnt: 'Abgelehnt' };
const PRIO = { muss: 'Muss', wunsch: 'Wunsch', egal: 'Egal' };
const STAND = { drin: 'Enthalten', extra: 'Kostet extra', nein: 'Gibt es nicht' };
const BASIS = { erwartet: 'Alle ohne Absage', zugesagt: 'Nur Zusagen', schaetzung: 'Geschätzte Zahl' };
const GESPRAECH = { telefon: 'Telefon', mail: 'E-Mail', treffen: 'Treffen', nachricht: 'Nachricht' };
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
  if (liste === 'angebote') daten.gespraeche.filter(g => g.angebotId === id).forEach(g => loesche('gespraeche', g.id));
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
  /* Zahlungen ohne Posten und Gespräche ohne Angebot gibt es nicht */
  const ohneWaisen = (kind, feld, eltern) => { const da = new Set(r[eltern].map(x => x.id)); r[kind] = r[kind].filter(z => da.has(z[feld]) || (r.geloescht[z.id] = Math.max(Date.now(), juengste(z) + 1), false)); };
  ohneWaisen('zahlungen', 'postenId', 'posten'); ohneWaisen('gespraeche', 'angebotId', 'angebote');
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

/* ---------- Altersstufen für Kinder ----------
   Gemeinsame Grenzen in den Einstellungen (stufe1 … stufe3: „bis … Jahre“), am Preis mit eigeneStufen und s1 … s3 änderbar.
   Wer älter ist als die letzte Grenze, zählt als erwachsen. */
const STUFEN_STANDARD = [3, 12];
function grenzen(s) {
  const roh = s && s.eigeneStufen ? [s.s1, s.s2, s.s3] : [einst('stufe1'), einst('stufe2'), einst('stufe3')];
  const l = [...new Set(roh.filter(n => n != null))].sort((a, b) => a - b);
  return l.length ? l : s && s.eigeneStufen ? grenzen() : STUFEN_STANDARD;
}
const stufenNamen = g => g.map((bis, i) => `${i ? g[i - 1] + 1 : 0} bis ${bis} Jahre`);
function alterAm(geburt, tag) {
  const [j, m, t] = geburt.split('-').map(Number), [j2, m2, t2] = tag.split('-').map(Number);
  return j2 - j - (m2 < m || (m2 === m && t2 < t) ? 1 : 0);
}
/* Alter am Hochzeitstag: Geburtsdatum geht vor, sonst das eingetragene Alter */
const alterVon = p => istDatum(p.geburt) ? Math.max(0, alterAm(p.geburt, hochzeitsDatum() || heute())) : p.alter ?? null;
/* Index der Altersstufe oder -1 für Erwachsene. Kinder ohne Alter zählen vorsichtig zur höchsten Stufe. */
function stufeVon(p, g = grenzen()) {
  const a = alterVon(p);
  return a == null ? (p.art === 'kind' ? g.length - 1 : -1) : g.findIndex(bis => a <= bis);
}
const istKind = p => stufeVon(p) >= 0;

/* Personen, mit denen Kosten pro Gast gerechnet werden. null = es gilt die geschätzte Zahl */
function gezaehlte(b) {
  const basis = basisVon(b);
  if (basis === 'schaetzung') return null;
  const ok = basis === 'zugesagt' ? ['zugesagt'] : ['geplant', 'eingeladen', 'zugesagt'];
  const l = daten.personen.filter(p => ok.includes(gastStatus(p, b)));
  return basis === 'erwartet' && !l.length ? null : l;
}
/* { erw, kinder: [je Stufe], ges } */
function stufenZahlen(b, g) {
  const l = gezaehlte(b), kinder = g.map(() => 0);
  if (!l) { const n = einst('schaetz_' + b) || 0; return { erw: n, kinder, ges: n }; }
  let erw = 0;
  l.forEach(p => { const i = stufeVon(p, g); i < 0 ? erw++ : kinder[i]++; });
  return { erw, kinder, ges: l.length };
}
function anzahl(b) {
  const z = stufenZahlen(b, grenzen());
  return { erw: z.erw, kind: z.ges - z.erw, ges: z.ges, geschaetzt: !gezaehlte(b) };
}

/* ---------- Kosten ----------
   art 'fest': preis + grund
   art 'gast': grund + proGast × Erwachsene + proK1 … proK3 × Kinder je Stufe, mindestens mindest (€) bzw. mindestPers (Personen)
   grund sind die freiwilligen Fixkosten. Dazu zusatz (weitere feste Kosten) und extraFix/extraGast (nötige Extras aus der Leistungsliste). netto: Mehrwertsteuer kommt dazu.
   Leerer Kinderpreis = Preis pro Gast. proKind ist das alte Feld vor den Altersstufen. */
const PREISFELDER = ['art', 'preis', 'proGast', 'proKind', 'proK1', 'proK2', 'proK3', 'grund', 'mindest', 'mindestPers', 'zusatz', 'netto', 'mwst', 'eigeneStufen', 's1', 's2', 's3', 'extraFix', 'extraGast'];
const preisWie = s => Object.fromEntries(PREISFELDER.map(k => [k, s[k] === false ? null : s[k] ?? null]));
/* wer: nichts = Gästeliste · Zahl = so viele Erwachsene · { plus: n } = Gästeliste und n Erwachsene mehr oder weniger */
function rechnung(s, wer) {
  const g = grenzen(s), n = typeof wer === 'number' ? { erw: wer, kinder: g.map(() => 0), ges: wer } : stufenZahlen(s.bereich, g);
  if (wer && wer.plus) { const plus = Math.max(-n.erw, wer.plus); n.erw += plus; n.ges += plus; }
  let summe, mindestGreift = false;
  if (s.art === 'gast') {
    if (s.proGast == null && s.grund == null) return null;
    const voll = s.proGast ?? 0;
    summe = (s.grund ?? 0) + voll * n.erw + n.kinder.reduce((x, k, i) => x + k * (s['proK' + (i + 1)] ?? s.proKind ?? voll), 0);
    if (s.mindestPers > n.ges) { summe += (s.mindestPers - n.ges) * voll; mindestGreift = true; }
    if (s.mindest > summe) { summe = s.mindest; mindestGreift = true; }
  } else {
    if (s.preis == null && s.grund == null) return null;
    summe = (s.preis ?? 0) + (s.grund ?? 0);
  }
  summe += (s.zusatz ?? 0) + (s.extraFix ?? 0) + (s.extraGast ?? 0) * n.ges;
  if (s.netto) summe *= 1 + (s.mwst ?? 19) / 100;
  return { summe: cent(summe), mindestGreift };
}
const kosten = (s, wer) => rechnung(s, wer)?.summe ?? null;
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
/* Gespräche zu einem Angebot, neueste zuerst. zusage: wurde zugesagt · vertrag: steht so im Vertrag */
const gespraecheVon = id => daten.gespraeche.filter(g => g.angebotId === id).sort((x, y) => (y.am || '').localeCompare(x.am || '') || juengste(y) - juengste(x));
const offeneZusagen = id => gespraecheVon(id).filter(g => g.zusage && !g.vertrag);
/* Nachricht wurde verschickt: Stand nachziehen und im Verlauf festhalten. Zusagen wird getrennt gebucht. */
const VERSCHICKT = { anfrage: 'Anfrage geschickt', nachfragen: 'Nachgefragt', rueckfragen: 'Rückfragen geschickt', zusagen: 'Zusage geschickt', absagen: 'Absage geschickt' };
function verschickt(id, art, weg = 'mail') {
  const a = finde('angebote', id);
  if (art === 'anfrage') felderSetzen(a, { angefragtAm: heute(), nachfassenAm: null, ...(a.status === 'anfragen' ? { status: 'angefragt' } : {}) });
  if (art === 'nachfragen') felderSetzen(a, { nachfassenAm: plusTage(heute(), NACHFASSEN_TAGE) });
  if (art === 'absagen') felderSetzen(a, { status: 'abgelehnt' });
  setze('gespraeche', null, { angebotId: id, am: heute(), art: weg, text: VERSCHICKT[art] });
}
/* ---------- Leistungen: Muss und Wunsch ----------
   Liste je Bereich und Kategorie. Am Angebot stehen dazu l_<id> (STAND), lb_<id> (Betrag) und lg_<id> (Betrag gilt pro Gast). */
const leistungenVon = (b, kat) => daten.leistungen.filter(l => l.bereich === b && l.kategorie === kat)
  .sort((x, y) => Object.keys(PRIO).indexOf(x.prio) - Object.keys(PRIO).indexOf(y.prio) || String(x.name).localeCompare(String(y.name), 'de'));
/* Offen ist auch ein Extra ohne Betrag */
const leistungStand = (a, l) => { const s = STAND[a['l_' + l.id]] ? a['l_' + l.id] : 'offen'; return s === 'extra' && a['lb_' + l.id] == null ? 'offen' : s; };
/* Nötige Extras zählen zum Endpreis, Wünsche nur als Aufpreis */
function extrasVon(a) {
  let fix = 0, gast = 0;
  leistungenVon(a.bereich, a.kategorie).filter(l => l.prio === 'muss' && leistungStand(a, l) === 'extra').forEach(l => a['lg_' + l.id] ? gast += a['lb_' + l.id] : fix += a['lb_' + l.id]);
  return { extraFix: cent(fix) || null, extraGast: cent(gast) || null };
}
/* Preis an einem Wunschtermin: tp_<terminId> ersetzt Betrag bzw. Preis pro Gast, tf_<terminId> die Fixkosten. Ohne Angabe gilt der normale Preis. */
function mitTermin(a, terminId = einst('terminId')) {
  if (a.bereich !== 'h' || !terminId) return a;
  const p = a['tp_' + terminId], f = a['tf_' + terminId], gast = a.art === 'gast';
  return { ...a, ...(p == null ? {} : { [gast ? 'proGast' : 'preis']: p }), ...(f != null ? { grund: f } : {}) };
}
const preisFuerPosten = (a, terminId) => ({ ...preisWie(mitTermin(a, terminId)), ...extrasVon(a) });
const endpreis = (a, wer, terminId) => kosten({ ...mitTermin(a, terminId), ...extrasVon(a) }, wer);
/* Aufpreis eines einzelnen Extras für die aktuelle Gästezahl, mit Mehrwertsteuer */
const aufpreis = (a, l) => cent(a['lb_' + l.id] * (a['lg_' + l.id] ? anzahl(a.bereich).ges : 1) * (a.netto ? 1 + (a.mwst ?? 19) / 100 : 1));
function bewertung(a) {
  const l = leistungenVon(a.bereich, a.kategorie), mit = (p, s) => l.filter(x => x.prio === p && leistungStand(a, x) === s);
  const r = { fehlt: mit('muss', 'nein'), offen: mit('muss', 'offen'), wuensche: l.filter(x => x.prio === 'wunsch').length, drin: mit('wunsch', 'drin'), extra: mit('wunsch', 'extra'), wunschOffen: mit('wunsch', 'offen') };
  r.ok = !r.fehlt.length && !r.offen.length;
  return r;
}
/* Angebote, die für den Vergleich taugen: mit Preis, nicht abgelehnt, am gewählten Termin nicht belegt */
const belegtAm = (a, terminId) => a.bereich === 'h' && a['frei_' + terminId] === 'belegt';
function vergleichbare(b, kat, terminId = einst('terminId')) {
  return daten.angebote.filter(a => a.bereich === b && a.kategorie === kat && a.status !== 'abgelehnt' && !belegtAm(a, terminId) && endpreis(a, null, terminId) != null);
}
/* Ab wie vielen Erwachsenen a und b die Rangfolge tauschen, von n aus gesehen: { unter, ab } oder null */
function wechsel(a, b, n) {
  const vorn = x => Math.sign(endpreis(a, x) - endpreis(b, x)), jetzt = vorn(n), r = { unter: null, ab: null };
  if (!jetzt) return null;
  for (let x = n + 1; x <= 400 && r.ab == null; x++) if (vorn(x) === -jetzt) r.ab = x;
  for (let x = n - 1; x > 0 && r.unter == null; x--) if (vorn(x) === -jetzt) r.unter = x;
  return r.ab == null && r.unter == null ? null : r;
}
/* id des günstigsten Angebots, das alles Nötige bietet. Erst ab zwei vergleichbaren Angeboten; offene Muss-Punkte zählen nicht als erfüllt. */
function guenstigstes(b, kat) {
  const l = vergleichbare(b, kat), gut = l.filter(a => bewertung(a).ok);
  return l.length < 2 || !gut.length ? null : gut.reduce((m, a) => endpreis(a) < endpreis(m) ? a : m).id;
}
/* Angebot buchen: Preis in einen vorhandenen Posten übernehmen oder neuen Posten anlegen */
function buchen(angebotId, postenId) {
  const a = finde('angebote', angebotId);
  felderSetzen(a, { status: 'gebucht' });
  const p = postenId && finde('posten', postenId);
  /* Angebot ohne Preis lässt einen schon eingetragenen Preis stehen */
  const werte = { ...(endpreis(a) == null && p && kosten(p) != null ? {} : preisFuerPosten(a)), angebotId };
  if (!postenId) Object.assign(werte, { bereich: a.bereich, kategorie: a.kategorie, name: a.anbieter });
  return setze('posten', postenId, werte);
}
/* Ändert sich der Endpreis eines gebuchten Angebots, zieht der Posten mit, solange sein Preis nicht von Hand angepasst wurde */
const gleich = (p, a) => JSON.stringify(preisWie(p)) === JSON.stringify(preisFuerPosten(a));
function mitPreisabgleich(tun) {
  const folgt = daten.posten.filter(p => { const a = p.angebotId && finde('angebote', p.angebotId); return a && gleich(p, a); }).map(p => p.id);
  const r = tun();
  folgt.forEach(id => { const p = finde('posten', id), a = p && finde('angebote', p.angebotId); if (a && !gleich(p, a)) felderSetzen(p, preisFuerPosten(a)); });
  return r;
}
const angebotSpeichern = (id, werte) => mitPreisabgleich(() => setze('angebote', id, werte));

/* ---------- Kostenstand ----------
   Was das Fest nach heutigem Wissen kostet, Posten für Posten, für einen Wunschtermin und eine Gästezahl.
   art: fest (gebucht oder Preis eingetragen), angebot (günstigstes offenes Angebot), plan (nur geschätzt), fehlt (kein Betrag).
   Je Kategorie ersetzt ein offenes Angebot den größten Posten ohne Preis, damit nichts doppelt zählt. */
function kostenStand(b, terminId = einst('terminId'), wer = null) {
  const zeilen = [], verknuepft = new Set(daten.posten.map(p => p.angebotId).filter(Boolean));
  const zeile = (key, name, kategorie, art, betrag, mehr = {}) => zeilen.push({ key, name, kategorie, art, betrag: cent(betrag), hoch: cent(betrag), ...mehr });
  Object.keys(KATEGORIEN).forEach(k => {
    const posten = daten.posten.filter(p => p.bereich === b && kat(p.kategorie) === KATEGORIEN[k]), frei = [];
    posten.forEach(p => {
      const a = p.angebotId && finde('angebote', p.angebotId), s = a && gleich(p, a) ? { ...p, ...preisFuerPosten(a, terminId) } : p, n = kosten(s, wer);
      if (n == null && !a) { frei.push(p); return; }
      const bezahlt = postenZahlen(p).bezahlt;
      zeile(p.id, p.name, k, n != null ? 'fest' : p.plan != null ? 'plan' : 'fehlt', Math.max(n ?? p.plan ?? 0, bezahlt), a ? { anbieter: a.anbieter, belegt: belegtAm(a, terminId) } : {});
    });
    frei.sort((x, y) => (y.plan ?? -1) - (x.plan ?? -1) || (x.id < y.id ? -1 : 1));
    const nimm = () => { const p = frei.shift(); return p ? [p.id, p.name, postenZahlen(p).bezahlt] : ['k_' + k, kat(k)[0], 0]; };
    /* Gebucht, aber keinem Posten zugeordnet */
    const gebucht = daten.angebote.filter(a => a.bereich === b && kat(a.kategorie) === KATEGORIEN[k] && a.status === 'gebucht' && !verknuepft.has(a.id) && endpreis(a, wer, terminId) != null);
    gebucht.forEach(a => { const [key, name, bezahlt] = frei.length ? nimm() : [a.id, a.anbieter, 0]; zeile(key, name, k, 'fest', Math.max(endpreis(a, wer, terminId), bezahlt), { anbieter: a.anbieter, belegt: belegtAm(a, terminId) }); });
    const alle = vergleichbare(b, k, terminId).filter(a => a.status !== 'gebucht'), gut = alle.filter(a => bewertung(a).ok);
    const pool = (gut.length ? gut : alle).map(a => [a, endpreis(a, wer, terminId)]).sort((x, y) => x[1] - y[1]);
    if (pool.length && (frei.length || (!posten.length && !gebucht.length))) {
      const [key, name, bezahlt] = nimm();
      zeile(key, name, k, 'angebot', Math.max(pool[0][1], bezahlt), { hoch: cent(Math.max(pool.at(-1)[1], bezahlt)), anbieter: pool[0][0].anbieter });
    }
    frei.forEach(p => zeile(p.id, p.name, k, p.plan == null ? 'fehlt' : 'plan', Math.max(p.plan ?? 0, postenZahlen(p).bezahlt)));
  });
  const summe = (...arten) => cent(zeilen.filter(z => !arten.length || arten.includes(z.art)).reduce((s, z) => s + z.betrag, 0));
  return { zeilen, summe: summe(), fest: summe('fest'), angebot: summe('angebot'), plan: summe('plan', 'fehlt'), hoch: cent(zeilen.reduce((s, z) => s + z.hoch, 0)), fehlt: zeilen.filter(z => z.art === 'fehlt') };
}
/* Wunschtermine mit Kosten. luecken: Hier ist kein Anbieter frei oder mit Preis, an einem anderen Termin schon. Solche Termine sähen sonst zu günstig aus. */
function terminVergleich() {
  const akt = einst('terminId'), l = daten.termine.filter(t => istDatum(t.datum) && (t.datum >= heute() || t.id === akt)).sort((x, y) => x.datum.localeCompare(y.datum));
  const r = l.map(t => ({ t, ...kostenStand('h', t.id) })), echt = new Map();
  r.forEach(x => x.zeilen.forEach(z => { if (z.art === 'fest' || z.art === 'angebot') echt.set(z.key, z); }));
  r.forEach(x => {
    x.luecken = [...echt.values()].filter(z => !x.zeilen.some(y => y.key === z.key && (y.art === 'fest' || y.art === 'angebot')));
    x.belegt = x.zeilen.filter(z => z.belegt); x.ok = !x.luecken.length && !x.belegt.length;
  });
  const gut = r.filter(x => x.ok), min = gut.length ? Math.min(...gut.map(x => x.summe)) : null;
  return { l: r, min, guenstig: min == null ? [] : gut.filter(x => x.summe === min) };
}
/* Was ein weiterer erwachsener Gast kostet und die Summen bei anderen Gästezahlen */
const gastMehr = b => cent(kostenStand(b, undefined, { plus: 1 }).summe - kostenStand(b).summe);
function gaesteStufen(b) {
  const n = anzahl(b), rund = Math.round(n.ges / 10) * 10, eigene = [1, 2, 3].map(i => einst('gz' + i + '_' + b)).filter(x => x > 0);
  return [...new Set(eigene.length ? eigene : [rund - 20, rund, rund + 20])].filter(x => x > 0 && x >= n.kind).sort((x, y) => x - y).map(x => ({ n: x, summe: kostenStand(b, undefined, { plus: x - n.ges }).summe }));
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

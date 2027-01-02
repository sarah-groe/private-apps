/* Hochzeitsplaner – Ansichten. Jede Funktion liefert HTML; alle Eingaben laufen durch esc(). */
const ui = { seite: 'start', polter: 'ueberblick', filter: 'alle', suche: '', offen: new Set(), fertige: false, angebotKat: '', wahl: null };
/* ui.wahl: null oder Set mit ids, solange in der Gästeliste mehrere Personen ausgewählt werden */

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = n => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const kachel = (n, f, klein = 'klein') => `<span class="kachel ${klein} f-${f}">${ic(n)}</span>`;
const symbolKachel = (titel, gewaehlt, ersatz) => { const s = symbolFuer(titel, gewaehlt, ersatz); return kachel(s[1], s[2]); };
const titelMit = (sym, f, titel) => `<div class="kartentitel">${kachel(sym, f)}<h2>${esc(titel)}</h2></div>`;
const knopf = (a, text, sym, klasse = '', daten = {}) => `<button type="button" class="${klasse}" data-a="${a}"${attr(daten)}>${sym ? ic(sym) : ''}${esc(text)}</button>`;
const attr = d => Object.keys(d).map(k => d[k] == null ? '' : ` data-${k}="${esc(d[k])}"`).join('');
const haken = (a, id, an, name) => `<button type="button" class="haken" role="checkbox" aria-checked="${!!an}" aria-label="${esc(name)}" data-a="${a}" data-id="${esc(id)}"><i>${ic('check')}</i></button>`;

const euroF = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });
const euroG = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const euro = n => n == null ? '–' : (Number.isInteger(n) ? euroG : euroF).format(n);
const datumT = (s, opt = { day: 'numeric', month: 'short', year: 'numeric' }) => istDatum(s) ? vonIso(s).toLocaleDateString('de-DE', opt) : '';
const terminText = t => t.nurMonat ? datumT(t.datum, { month: 'long', year: 'numeric' }) : datumT(t.datum, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
function wann(s) {
  const t = tageBis(s);
  return t === 0 ? 'heute' : t === 1 ? 'morgen' : t > 1 ? `in ${t} Tagen` : t === -1 ? 'seit gestern' : `seit ${-t} Tagen`;
}
const fristText = s => `<span class="${tageBis(s) < 0 ? 'spaet' : ''}">${datumT(s)} (${wann(s)})</span>`;
const teile = (...t) => t.filter(Boolean).join(' · ');
const wert = (zahl, name, ueber) => `<div class="wert${ueber ? ' ueber' : ''}"><b>${esc(zahl)}</b><span>${esc(name)}</span></div>`;
const leerText = t => `<p class="leer">${esc(t)}</p>`;
const optionen = (obj, wahl) => Object.entries(obj).map(([k, v]) => `<option value="${esc(k)}"${k === wahl ? ' selected' : ''}>${esc(v)}</option>`).join('');
const seiteName = s => s === '1' ? einst('name1') || 'Partner:in 1' : s === '2' ? einst('name2') || 'Partner:in 2' : s === 'b' ? 'Beide' : '';
const mehrzahl = (n, ein, viele) => `${n} ${n === 1 ? ein : viele}`;
function linkHtml(u) {
  if (!u) return '';
  try { const x = new URL(/^[a-z]+:/i.test(u) ? u : 'https://' + u); return /^https?:$/.test(x.protocol) ? `<a href="${esc(x.href)}" target="_blank" rel="noopener noreferrer">${esc(x.hostname)}</a>` : ''; } catch { return ''; }
}

/* ---------- Seiten ---------- */
/* Schlüssel: [Titel, Symbol, Farbe f-0 … f-5]. Die Farbe gilt für die Kachel in der Übersicht und die Seite selbst. */
const SEITEN = {
  start: ['Hochzeitsplaner', 'start', 0], aufgaben: ['Aufgaben', 'liste', 0], gaeste: ['Gäste', 'gaeste', 2], budget: ['Budget', 'euro', 3], angebote: ['Angebote', 'brief', 1],
  polter: ['Polterabend', 'scherben', 1], termine: ['Termin', 'kalender', 0], ablauf: ['Tagesablauf', 'uhr', 4], tische: ['Sitzplan', 'tisch', 3],
  geschenke: ['Geschenke', 'geschenk', 5], notizen: ['Notizen und Ideen', 'notiz', 2], daten: ['Einstellungen und Sicherung', 'regler', 0]
};
const NAV = ['start', 'aufgaben', 'gaeste', 'budget', 'angebote'];
const POLTER = { ueberblick: 'Überblick', gaeste: 'Gäste', budget: 'Budget', aufgaben: 'Aufgaben', mitbringen: 'Mitbringen', angebote: 'Angebote', ablauf: 'Ablauf' };
const bereich = () => ui.seite === 'polter' ? 'p' : 'h';

function render() {
  const [titel, sym, farbe] = SEITEN[ui.seite], inNav = NAV.includes(ui.seite);
  /* Übersicht behält das Blau der App, jede andere Seite bekommt ihre Kachelfarbe (CSS: --seite, --seite-text) */
  if (ui.seite === 'start') delete document.body.dataset.farbe; else document.body.dataset.farbe = farbe;
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.body).getPropertyValue('--seite').trim();
  document.getElementById('kopf').innerHTML = (inNav ? '' : `<button type="button" data-a="seite" data-id="start" aria-label="Zurück zur Übersicht">${ic('back')}</button>`) + `<span class="logo">${ic(ui.seite === 'start' ? 'ring' : sym)}</span>` + `<h1>${esc(titel)}</h1>`;
  document.getElementById('nav').innerHTML = NAV.map(s => `<button type="button" data-a="seite" data-id="${s}"${s === ui.seite || (!inNav && s === 'start') ? ' aria-current="page"' : ''}>${ic(SEITEN[s][1])}${s === 'start' ? 'Übersicht' : SEITEN[s][0]}</button>`).join('');
  const fokus = document.activeElement, id = fokus && fokus.id, pos = id === 'suche' ? fokus.selectionStart : 0;
  const chips = document.querySelector('#main .chips'), links = chips ? chips.scrollLeft : 0;
  document.getElementById('main').innerHTML = ANSICHT[ui.seite](bereich());
  const neu = document.querySelector('#main .chips'); if (neu) neu.scrollLeft = links;
  if (id === 'suche') { const s = document.getElementById('suche'); if (s) { s.focus(); s.setSelectionRange(pos, pos); } }
}

/* ---------- Übersicht ---------- */
function countdown() {
  const t = hochzeitsTermin();
  if (!t) return `<div class="karte"><div class="countdown">${kachel('kalender', 0, '')}<div><b>Noch kein Termin</b><div class="leise">${daten.termine.length ? mehrzahl(daten.termine.length, 'Wunschtermin', 'Wunschtermine') + ' gesammelt. Wähle einen zum Planen aus.' : 'Sammelt Wunschtermine. Sobald ihr mit einem plant, bekommen alle Aufgaben eine Frist.'}</div></div></div>${knopf('seite', 'Termine ansehen', 'kalender', 'primaer voll', { id: 'termine' }).replace('class="', 'style="margin-top:12px" class="')}</div>`;
  const n = tageBis(hochzeitsDatum()), fest = einst('terminFix') && !t.nurMonat;
  const text = n > 0 ? (n === 1 ? 'Tag bis zur Hochzeit' : 'Tage bis zur Hochzeit') : n === 0 ? 'Heute ist es so weit' : n === -1 ? 'Tag verheiratet' : 'Tage verheiratet';
  return `<div class="karte"><div class="countdown">${kachel('herz', 0, '')}<div style="flex:1">${n ? `<span class="zahlgross">${t.nurMonat ? 'ca. ' : ''}${Math.abs(n)}</span> ` : ''}${text}<div class="leise">${esc(terminText(t))} <span class="marke ${fest ? 'gut' : 'f-5'}">${fest ? 'Fest' : 'Vorläufig'}</span></div></div><button type="button" class="nackt" data-a="seite" data-id="termine" aria-label="Termin ändern">${ic('edit')}</button></div></div>`;
}
const ANSTEHEND = { aufgabe: ['liste', 0], zahlung: ['euro', 3], nachfassen: ['brief', 1], angebot: ['achtung', 5], treffen: ['kalender', 4] };
function anstehendHtml(liste, mitBereich) {
  if (!liste.length) return leerText(hochzeitsDatum() ? 'In den nächsten 14 Tagen steht nichts an.' : 'Ohne Termin gibt es noch keine Fristen. Eure Liste findet ihr unter „Aufgaben“.');
  const zeigen = ui.offen.has('anstehend') ? liste : liste.slice(0, 6);
  return zeigen.map(x => `<div class="z">${x.art === 'aufgabe' ? haken('erledigen', x.id, false, x.titel + ' erledigt') : x.art === 'zahlung' ? haken('bezahlen', x.id, false, x.titel + ' bezahlt') : kachel(...ANSTEHEND[x.art])}<button type="button" class="text" data-a="zeigen" data-art="${x.art}" data-id="${esc(x.id)}">${esc(x.titel)}<small>${teile(mitBereich && x.bereich === 'p' ? 'Polterabend' : '', fristText(x.datum), x.art === 'zahlung' ? euro(x.extra) : esc(x.extra))}</small></button></div>`).join('')
    + (liste.length > zeigen.length ? knopf('klappen', `Alle ${liste.length} anzeigen`, '', 'klein voll', { id: 'anstehend' }) : '');
}
function vStart() {
  const g = gaesteZahlen('h'), b = budgetZahlen('h'), p = polterDatum();
  const auf = daten.aufgaben.filter(a => a.bereich === 'h'), fertig = auf.filter(a => a.erledigt).length;
  const teil = (id, info) => `<button type="button" data-a="seite" data-id="${id}">${kachel(SEITEN[id][1], SEITEN[id][2])}<span>${id === 'daten' ? 'Sichern und teilen' : esc(SEITEN[id][0])}<small>${esc(info)}</small></span></button>`;
  const anst = [...anstehend('h'), ...anstehend('p')].sort(nachDringlichkeit);
  return countdown() + `<div class="zahlen">${wert(g.zugesagt + (g.gesamt ? ' von ' + g.gesamt : ''), 'Gäste zugesagt')}${b.rest == null ? wert(euro(b.gebraucht), 'Kosten erwartet') : wert(euro(Math.abs(b.rest)), b.rest < 0 ? 'über dem Budget' : 'Budget übrig', b.rest < 0)}${wert(fertig + ' von ' + auf.length, 'Aufgaben erledigt')}</div>
  <div class="karte"><h2>Steht an</h2>${!daten.aufgaben.length ? `<p class="leise">Startet mit einer fertigen Aufgabenliste von „Budget festlegen“ bis „Danksagungen verschicken“.</p>${knopf('vorschlag', 'Aufgaben-Vorschläge übernehmen', 'plus', 'primaer voll', { liste: 'aufgaben', b: 'h' })}` : anstehendHtml(anst, true)}</div>
  <h2>Weitere Bereiche</h2><div class="bereiche">
  ${teil('polter', p ? datumT(p, { day: 'numeric', month: 'long' }) : 'Noch kein Datum')}${teil('termine', daten.termine.length ? mehrzahl(daten.termine.length, 'Wunschtermin', 'Wunschtermine') : 'Wunschtermine sammeln')}
  ${teil('ablauf', mehrzahl(ablaufVon('h').length, 'Programmpunkt', 'Programmpunkte'))}${teil('tische', mehrzahl(daten.tische.length, 'Tisch', 'Tische') + ', ' + ohneTisch().length + ' ohne Platz')}
  ${teil('geschenke', mehrzahl(daten.geschenke.length, 'Geschenk', 'Geschenke'))}${teil('notizen', mehrzahl(daten.notizen.length, 'Notiz', 'Notizen'))}${teil('daten', 'Namen, Export, Import')}</div>`;
}

/* ---------- Termine ---------- */
function vTermine() {
  const akt = einst('terminId'), l = daten.termine.filter(t => istDatum(t.datum)).sort((a, b) => a.datum.localeCompare(b.datum));
  const fix = einst('terminFix');
  return `<p class="leise">Euer Datum darf offen bleiben. Sammelt Wunschtermine und plant vorläufig mit einem davon. Wechselt ihr ihn, rechnen sich alle Fristen neu.</p>
  ${l.map(t => {
    const an = daten.angebote.filter(a => a.status !== 'abgelehnt'), frei = an.filter(a => a['frei_' + t.id] === 'frei'), belegt = an.filter(a => a['frei_' + t.id] === 'belegt');
    return `<div class="karte"><div class="z" style="padding-top:0">${kachel('kalender', t.id === akt ? 3 : 0)}<button type="button" class="text" data-a="form" data-liste="termine" data-id="${esc(t.id)}"><b>${esc(terminText(t))}</b><small>${teile(t.nurMonat ? 'Tag noch offen' : wann(t.datum), esc(t.notiz))}</small></button>${t.id === akt ? `<span class="marke ${fix && !t.nurMonat ? 'gut' : 'f-5'}">${fix && !t.nurMonat ? 'Fest' : 'Vorläufig'}</span>` : ''}</div>
    ${frei.length || belegt.length ? `<p class="leise">${frei.length ? 'Frei: ' + esc(frei.map(a => a.anbieter).join(', ')) : ''}${frei.length && belegt.length ? '<br>' : ''}${belegt.length ? '<span class="spaet">Belegt: ' + esc(belegt.map(a => a.anbieter).join(', ')) + '</span>' : ''}</p>` : ''}
    <div class="knoepfe" style="margin-bottom:0">${t.id !== akt ? knopf('termin', 'Damit planen', 'check', 'klein', { id: t.id }) : t.nurMonat ? '' : fix ? knopf('terminfix', 'Doch wieder offen', 'refresh', 'klein') : knopf('terminfix', 'Termin steht fest', 'check', 'klein')}</div></div>`;
  }).join('') || leerText('Noch keine Wunschtermine.')}
  ${l.length > 1 ? knopf('terminvergleich', 'Termine vergleichen', 'table', 'voll') : ''}
  ${knopf('form', 'Wunschtermin hinzufügen', 'plus', 'primaer voll', { liste: 'termine' })}`;
}

function terminVergleichHtml() {
  const { l, min, guenstig } = terminVergleich(), budget = einst('budget_h'), n = anzahl('h'), keys = new Map();
  l.forEach(x => x.zeilen.forEach(z => keys.set(z.key, z)));
  const zeile = (name, f, kl = '') => `<tr class="${kl}"><th scope="row">${name}</th>${l.map(x => `<td>${f(x)}</td>`).join('')}</tr>`;
  const anbieter = daten.angebote.filter(a => a.bereich === 'h' && a.status !== 'abgelehnt'), wer = (x, s) => esc(anbieter.filter(a => (a['frei_' + x.t.id] || '') === s).map(a => a.anbieter).join(', '));
  const echt = x => x.summe ? Math.round((x.fest + x.angebot) / x.summe * 100) + ' %' : '–', gleich = guenstig.length === l.length;
  const zelle = (x, key) => { const z = x.zeilen.find(y => y.key === key); return !z || z.art === 'fehlt' ? '<span class="leise">fehlt</span>' : `${euro(z.betrag)}<small class="${z.belegt ? 'spaet' : 'leise'}">${z.belegt ? 'gebucht, aber belegt' : z.art === 'plan' ? 'geschätzt' : esc(z.anbieter || 'fester Preis')}</small>`; };
  return `<p class="leise">Gerechnet mit ${mehrzahl(n.ges, 'Person', 'Personen')}, ohne Polterabend. Je Kategorie zählt das gebuchte oder das günstigste freie Angebot, sonst euer geplanter Betrag.</p>
  ${!l.some(x => x.summe) ? '<div class="hinweis">Es gibt noch keine Beträge. Tragt Angebote oder geplante Kosten ein.</div>' : min == null ? '<div class="hinweis">An jedem Termin fehlt noch etwas. Ein fairer Vergleich geht erst, wenn für einen Termin alle Anbieter frei sind.</div>'
    : gleich ? `<div class="hinweis">Nach heutigem Stand kosten alle Termine gleich viel: ${euro(min)}. Tragt beim Angebot ein, was ein anderer Termin kostet und ob er frei ist.</div>` : `<div class="ergebnis">Am günstigsten nach heutigem Stand: ${guenstig.map(x => esc(terminText(x.t))).join(' und ')}, ${euro(min)}</div>`}
  <div class="tabelle"><table><thead><tr><th></th>${l.map(x => `<th scope="col">${esc(x.t.nurMonat ? datumT(x.t.datum, { month: 'short', year: 'numeric' }) : datumT(x.t.datum, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))}${x.t.id === einst('terminId') ? '<br><span class="marke f-0">geplant</span>' : ''}</th>`).join('')}</tr></thead><tbody>
  ${zeile('Kosten', x => `<b>${euro(x.summe)}</b>`, 'gruen')}${min == null || gleich ? '' : zeile('Unterschied', x => !x.ok ? '<span class="spaet">unvollständig</span>' : x.summe === min ? '–' : '+ ' + euro(cent(x.summe - min)))}
  ${budget == null ? '' : zeile('Vom Budget übrig', x => x.summe > budget ? `<span class="spaet">${euro(cent(x.summe - budget))} zu viel</span>` : euro(cent(budget - x.summe)))}${zeile('Echte Preise', echt)}${zeile('Zeit bis dahin', x => x.t.datum < heute() ? 'vorbei' : mehrzahl(Math.round(tageBis(x.t.datum) / 30.4), 'Monat', 'Monate'))}
  ${l.some(x => x.luecken.length) ? zeile('Kein Anbieter frei', x => x.luecken.length ? `<span class="spaet">${esc(x.luecken.map(z => z.name).join(', '))}</span>` : '–') : ''}
  <tr><th class="zwischen">Anbieter</th><td colspan="${l.length}"></td></tr>${zeile('Frei', x => wer(x, 'frei') || '–')}${zeile('Belegt', x => wer(x, 'belegt') || '–')}${zeile('Noch fragen', x => wer(x, '') || '–')}
  <tr><th class="zwischen">Einzeln</th><td colspan="${l.length}"></td></tr>${[...keys.values()].filter(z => l.some(x => x.zeilen.some(y => y.key === z.key && y.art !== 'fehlt'))).map(z => zeile(esc(z.name), x => zelle(x, z.key))).join('')}</tbody></table></div>
  <p class="leise">„Echte Preise“ zeigt, wie viel der Summe aus Angeboten oder festen Preisen stammt. Der Rest ist geschätzt.</p>`;
}

/* ---------- Aufgaben ---------- */
function vAufgaben(b) {
  const alle = daten.aufgaben.filter(a => a.bereich === b), offen = alle.filter(a => !a.erledigt), fertig = alle.length - offen.length;
  const zeigen = ui.fertige ? alle : offen, gruppen = new Map();
  zeigen.sort((x, y) => phase(x) - phase(y) || (frist(x) || '9').localeCompare(frist(y) || '9') || (x.tage ?? 1e5) - (y.tage ?? 1e5) || String(x.titel).localeCompare(String(y.titel), 'de'))
    .forEach(a => { const p = phase(a); gruppen.set(p, [...(gruppen.get(p) || []), a]); });
  return `${alle.length ? `<div class="zahlen">${wert(offen.length, 'offen')}${wert(fertig, 'erledigt')}${datumVon(b) ? wert(offen.filter(a => frist(a) && frist(a) < heute()).length, 'überfällig', offen.some(a => frist(a) && frist(a) < heute())) : ''}</div>` : ''}
  ${!datumVon(b) && alle.length ? `<div class="hinweis">Ohne Termin gibt es noch keine Fristen. ${b === 'h' ? 'Wählt unter „Termin“ ein vorläufiges Datum.' : 'Legt im Überblick ein Datum fest oder wählt einen Hochzeitstermin.'}</div>` : ''}
  <div class="knoepfe">${knopf('form', 'Aufgabe', 'plus', 'primaer', { liste: 'aufgaben', b })}${knopf('vorschlag', 'Vorschläge', 'liste', '', { liste: 'aufgaben', b })}${fertig ? knopf('fertige', ui.fertige ? 'Erledigte ausblenden' : 'Erledigte zeigen', '', '') : ''}</div>
  ${[...gruppen].map(([p, l]) => `<h3>${esc(phaseName(p))}</h3><div class="karte">${l.map(a => {
    const f = frist(a);
    return `<div class="z${a.erledigt ? ' erledigt' : ''}">${haken('erledigen', a.id, a.erledigt, a.titel + ' erledigt')}<button type="button" class="text" data-a="form" data-liste="aufgaben" data-id="${esc(a.id)}">${esc(a.titel)}<small>${teile(a.erledigt ? '' : f ? fristText(f) : '', esc(a.wer), esc(a.notiz))}</small></button>${symbolKachel(a.titel, null, 'liste')}</div>`;
  }).join('')}</div>`).join('') || leerText(alle.length ? 'Alles erledigt.' : 'Noch keine Aufgaben. Die Vorschläge sind ein guter Anfang.')}`;
}

/* ---------- Gäste ---------- */
const FILTER = { alle: 'Alle', offen: 'Offen', zugesagt: 'Zugesagt', abgesagt: 'Abgesagt', nein: 'Nicht eingeladen' };
/* Personen passend zu Filter und Suche */
function gaesteSichtbar(b) {
  const q = ui.suche.trim().toLowerCase();
  return daten.personen.filter(p => { const s = gastStatus(p, b); return (ui.filter === 'alle' || (ui.filter === 'offen' ? s === 'geplant' || s === 'eingeladen' : s === ui.filter)) && (!q || [p.name, p.gruppe, p.notiz, p.rolle].join(' ').toLowerCase().includes(q)); })
    .sort((x, y) => String(x.gruppe || 'zzz').localeCompare(String(y.gruppe || 'zzz'), 'de') || String(x.name).localeCompare(String(y.name), 'de'));
}
const kindText = p => !istKind(p) ? '' : alterVon(p) == null ? 'Kind' : 'Kind, ' + mehrzahl(alterVon(p), 'Jahr', 'Jahre');
const gruppeVon = p => p.gruppe || 'Ohne Gruppe';
function auswahlLeiste(sichtbar) {
  const n = ui.wahl.size, da = new Set(sichtbar.map(p => p.id)), weg = [...ui.wahl].filter(id => !da.has(id)).length;
  return `<div class="auswahl"><div><b>${n} ausgewählt</b>${weg ? `<div class="leise">davon ${weg} gerade ausgeblendet</div>` : ''}</div>${n ? knopf('wahlaendern', 'Ändern', 'edit', 'klein primaer') + `<button type="button" class="nackt warn" data-a="wahlloeschen" aria-label="Ausgewählte löschen">${ic('trash')}</button>` : ''}</div>`;
}
function vGaeste(b) {
  const z = gaesteZahlen(b), f = statusFeld(b), zahl = { alle: daten.personen.length, ...z }, l = gaesteSichtbar(b), w = ui.wahl;
  const gruppen = new Map(); l.forEach(p => { const g = gruppeVon(p); gruppen.set(g, [...(gruppen.get(g) || []), p]); });
  const zu = daten.personen.filter(p => gastStatus(p, b) === 'zugesagt'), kinder = zu.filter(istKind).length, g = grenzen(), jeStufe = stufenNamen(g).map((n, i) => [n, zu.filter(p => stufeVon(p) === i).length]).filter(x => x[1]), ohneAlter = zu.filter(p => istKind(p) && alterVon(p) == null).length;
  const kost = new Map(); zu.forEach(p => { if (p.kost) kost.set(p.kost, (kost.get(p.kost) || 0) + 1); });
  const allergien = zu.filter(p => p.allergien), schlaf = b === 'h' ? zu.filter(p => p.uebernachtung).length : 0;
  return `<div class="zahlen">${wert(z.zugesagt, 'zugesagt')}${wert(z.offen, 'offen')}${wert(z.abgesagt, 'abgesagt')}</div>
  ${zu.length ? `<details class="karte"><summary>Zusagen im Detail</summary><p class="leise">${teile(mehrzahl(zu.length - kinder, 'Erwachsener', 'Erwachsene'), mehrzahl(kinder, 'Kind', 'Kinder') + (jeStufe.length ? ` (${jeStufe.map(x => x[1] + ' × ' + x[0]).join(', ')})` : '') + (ohneAlter ? `, davon ${ohneAlter} ohne Alter` : ''), ...[...kost].map(([k, n]) => n + ' × ' + esc(k)), schlaf ? schlaf + ' brauchen Übernachtung' : '')}${allergien.length ? '<br>Allergien: ' + allergien.map(p => esc(p.name + ' (' + p.allergien + ')')).join(', ') : ''}</p></details>` : ''}
  <div class="knoepfe">${w ? knopf('wahlalle', l.length && l.every(p => w.has(p.id)) ? 'Keine auswählen' : `Alle ${l.length} auswählen`, 'liste') + knopf('wahlaus', 'Abbrechen', 'x') + '</div>' : `${knopf('form', 'Person', 'plus', 'primaer', { liste: 'personen', b })}${knopf('mehrere', 'Mehrere hinzufügen', 'gaeste', '', { b })}${daten.personen.length ? knopf('wahlan', 'Mehrere ändern', 'edit') : ''}${b === 'p' && daten.personen.length ? knopf('gaesteuebernehmen', 'Hochzeitsgäste übernehmen', 'copy') : ''}</div>`}
  ${daten.personen.length ? `<input id="suche" type="search" placeholder="Name oder Gruppe suchen" aria-label="Gäste suchen" value="${esc(ui.suche)}" style="margin-bottom:10px">
  <div class="chips">${Object.keys(FILTER).map(k => `<button type="button" data-a="filter" data-id="${k}" aria-pressed="${ui.filter === k}">${FILTER[k]} ${zahl[k]}</button>`).join('')}</div>` : ''}
  ${[...gruppen].map(([g, ps]) => `${w ? `<div class="kopfzeile"><h3>${esc(g)} (${ps.length})</h3>${knopf('wahlgruppe', ps.every(p => w.has(p.id)) ? 'Gruppe abwählen' : 'Gruppe auswählen', '', 'nackt klein', { id: g })}</div>` : `<h3>${esc(g)} (${ps.length})</h3>`}<div class="karte">${ps.map(p => { const s = gastStatus(p, b);
    if (w) return `<div class="z">${haken('wahl', p.id, w.has(p.id), p.name + ' auswählen')}<button type="button" class="text" data-a="wahl" data-id="${esc(p.id)}" tabindex="-1">${esc(p.name)}<small>${teile(GAST[s], kindText(p), esc(seiteName(p.seite)), esc(p.kost))}</small></button></div>`;
    return `<div class="z">${istKind(p) ? kachel('person', 3) : kachel('person', { 1: 0, 2: 4, b: 2 }[p.seite] ?? 1)}<button type="button" class="text" data-a="form" data-liste="personen" data-id="${esc(p.id)}">${esc(p.name)}<small>${teile(kindText(p), esc(p.rolle), esc(seiteName(p.seite)), esc(p.kost), esc(p.allergien))}</small></button><select class="status s-${s}" data-c="status" data-id="${esc(p.id)}" data-feld="${f}" aria-label="Status von ${esc(p.name)}">${optionen(GAST, s)}</select></div>`; }).join('')}</div>`).join('')
    || leerText(daten.personen.length ? 'Niemand passt zu diesem Filter.' : 'Noch keine Personen. Mit „Mehrere hinzufügen“ könnt ihr eine ganze Namensliste einfügen.')}${w ? auswahlLeiste(l) : ''}`;
}

/* ---------- Budget ---------- */
function vBudget(b) {
  const z = budgetZahlen(b), n = anzahl(b), alle = daten.posten.filter(p => p.bereich === b), zahler = jeZahler(b);
  const max = Math.max(z.budget || 0, z.gebraucht, 1), ueber = z.rest != null && z.rest < 0;
  const reihe = Object.keys(KATEGORIEN);
  alle.sort((x, y) => reihe.indexOf(x.kategorie) - reihe.indexOf(y.kategorie) || String(x.name).localeCompare(String(y.name), 'de'));
  return `<div class="karte"><div class="kopfzeile"><h2>${z.budget == null ? 'Budget noch offen' : 'Budget ' + euro(z.budget)}</h2>${knopf('budget', z.budget == null ? 'Festlegen' : 'Ändern', 'edit', 'klein', { b })}</div>
  <div class="balken${ueber ? ' ueber' : ''}" aria-hidden="true"><i style="width:${z.bezahlt / max * 100}%"></i><i style="width:${z.offen / max * 100}%"></i></div>
  <p class="leise" style="margin:0 0 10px">Dunkel: bezahlt. Hell: noch zu zahlen.</p>
  <div class="zahlen vier" style="margin:0">${wert(euro(z.gebraucht), 'erwartete Kosten')}${wert(euro(z.bezahlt), 'bezahlt')}${wert(euro(z.offen), 'noch zu zahlen')}${z.rest == null ? wert(euro(z.plan), 'eingeplant') : wert(euro(Math.abs(z.rest)), ueber ? 'über dem Budget' : 'übrig', ueber)}</div></div>
  <div class="karte"><div class="kopfzeile"><div>Kosten pro Gast rechnen mit <b>${mehrzahl(n.ges, 'Person', 'Personen')}</b><div class="leise">${n.geschaetzt ? 'Geschätzte Zahl' : BASIS[basisVon(b)] + (n.kind ? `, davon ${mehrzahl(n.kind, 'Kind', 'Kinder')}` : '')}</div></div>${knopf('budget', 'Ändern', 'edit', 'klein', { b })}</div></div>
  ${kostenStandHtml(b)}
  <div class="knoepfe">${knopf('form', 'Posten', 'plus', 'primaer', { liste: 'posten', b })}${knopf('vorschlag', 'Vorschläge', 'liste', '', { liste: 'posten', b })}</div>
  ${alle.map(postenHtml).join('') || leerText('Noch keine Posten. Die Vorschläge legen die üblichen Posten ohne Beträge an.')}
  ${zahler.length ? `<div class="karte"><h2>Wer bezahlt</h2>${zahler.map(w => `<div class="z">${kachel('person', 3)}<span class="text">${esc(w.wer)}<small>${teile('bezahlt ' + euro(w.bezahlt), w.offen ? 'offen ' + euro(w.offen) : '')}</small></span><span class="betrag">${euro(cent(w.bezahlt + w.offen))}</span></div>`).join('')}</div>` : ''}`;
}
/* Zwei Karten zum Aufklappen: wie sicher die Summe ist und was die Gästezahl ausmacht */
function kostenStandHtml(b) {
  const s = kostenStand(b), n = anzahl(b), budget = einst('budget_' + b);
  if (!s.summe) return '';
  const klapp = (id, sym, f, titel, kurz, inhalt) => `<details class="karte posten" data-klapp="${id}"${ui.offen.has(id) ? ' open' : ''}><summary>${kachel(sym, f)}<span class="text" style="flex:1;min-width:0">${titel}<small class="leise" style="display:block">${kurz}</small></span></summary>${inhalt}</details>`;
  const z = (name, hilfe, betrag) => `<div class="z"><span class="text">${name}<small>${hilfe}</small></span><span class="betrag">${euro(betrag)}</span></div>`;
  const spanne = s.hoch > s.summe, reicht = budget == null ? '' : s.hoch <= budget ? `<div class="ergebnis">Euer Budget reicht${spanne ? ' auch mit den teuersten offenen Angeboten' : ''}.</div>` : s.summe <= budget ? `<div class="hinweis">Mit den günstigsten Angeboten reicht das Budget, mit den teuersten fehlen ${euro(cent(s.hoch - budget))}.</div>` : `<div class="hinweis">Nach heutigem Stand fehlen ${euro(cent(s.summe - budget))}.</div>`;
  const mehr = n.ges ? gastMehr(b) : 0;
  return klapp('sicher_' + b, 'check', 3, 'Wie sicher ist die Summe?', `${Math.round((s.fest + s.angebot) / s.summe * 100)} % echte Preise`,
    `${reicht}${z('Steht fest', 'gebucht oder Preis eingetragen', s.fest)}${z('Angebot liegt vor', 'günstigstes offenes Angebot', s.angebot)}${z('Nur geschätzt', 'euer geplanter Betrag', s.plan)}${z('<b>Zusammen</b>', spanne ? `mit den teuersten offenen Angeboten ${euro(s.hoch)}` : '', s.summe)}
    ${s.fehlt.length ? `<p class="leise">Noch ohne Betrag: ${esc(s.fehlt.map(x => x.name).join(', '))}</p>` : ''}`)
  + (n.ges ? klapp('gast_' + b, 'gaeste', 2, 'Was kostet ein Gast mehr?', mehr ? `etwa ${euro(mehr)}` : 'derzeit nichts zusätzlich',
    `${mehr ? '' : '<p class="leise">Es ist nichts pro Gast eingetragen, oder ein Mindestbetrag gilt noch.</p>'}${gaesteStufen(b).map(x => z(mehrzahl(x.n, 'Person', 'Personen'), x.n === n.ges ? 'so viele sind es jetzt' : budget == null ? '' : x.summe > budget ? `<span class="spaet">${euro(cent(x.summe - budget))} über dem Budget</span>` : euro(cent(budget - x.summe)) + ' übrig', x.summe)).join('')}
    <p class="leise">Kinder bleiben gleich, es ändert sich nur die Zahl der Erwachsenen.</p>${knopf('gaestezahlen', 'Gästezahlen ändern', 'edit', 'klein', { b })}`) : '');
}
/* Wie sich ein Preis zusammensetzt, für Angebot und Posten */
function preisText(s) {
  const r = rechnung(s), gast = s.art === 'gast';
  return teile(gast && s.proGast != null ? euro(s.proGast) + ' pro Gast' : '', !gast && s.grund && s.preis != null ? euro(s.preis) + ' Festpreis' : '', s.grund ? euro(s.grund) + ' Fixkosten' : '', s.zusatz ? euro(s.zusatz) + ' Nebenkosten' : '',
    s.extraFix || s.extraGast ? 'nötige Extras ' + [s.extraFix ? euro(s.extraFix) : '', s.extraGast ? euro(s.extraGast) + ' pro Gast' : ''].filter(Boolean).join(' und ') : '',
    s.netto ? `plus ${s.mwst ?? 19} % MwSt.` : '', r && r.mindestGreift ? '<span class="spaet">Mindestbetrag gilt</span>' : '');
}
function postenHtml(p) {
  const z = postenZahlen(p), k = kat(p.kategorie), a = p.angebotId && finde('angebote', p.angebotId);
  const verplant = cent(z.zahlungen.filter(x => !x.bezahlt).reduce((s, x) => s + (x.betrag || 0), 0));
  return `<details class="karte posten" data-klapp="${esc(p.id)}"${ui.offen.has(p.id) ? ' open' : ''}><summary>${kachel(k[1], k[2])}<span class="text" style="flex:1;min-width:0">${esc(p.name)}<small class="leise" style="display:block">${teile(z.kosten == null ? (p.plan == null ? 'noch kein Betrag' : 'geplant') : p.plan == null ? '' : z.kosten > p.plan ? `<span class="spaet">${euro(cent(z.kosten - p.plan))} über Plan</span>` : 'im Plan', z.bezahlt ? euro(z.bezahlt) + ' bezahlt' : '')}</small></span><b style="white-space:nowrap">${z.kosten == null && p.plan == null ? '–' : euro(z.erwartet)}</b></summary>
  <p class="leise">${teile('Geplant ' + euro(p.plan), 'Kosten ' + euro(z.kosten), preisText(p), 'Noch zu zahlen ' + euro(z.offen))}${z.zuviel ? `<br><span class="spaet">${euro(z.zuviel)} mehr bezahlt als erwartet</span>` : ''}${a ? '<br>Gebucht bei ' + esc(a.anbieter) : ''}${p.notiz ? '<br>' + esc(p.notiz) : ''}</p>
  ${z.zahlungen.sort((x, y) => (x.faellig || '9').localeCompare(y.faellig || '9')).map(x => `<div class="z">${haken('bezahlen', x.id, x.bezahlt, (x.name || 'Zahlung') + ' bezahlt')}<button type="button" class="text" data-a="form" data-liste="zahlungen" data-id="${esc(x.id)}">${esc(x.name || 'Zahlung')}<small>${teile(x.bezahlt ? 'bezahlt' + (istDatum(x.bezahltAm) ? ' am ' + datumT(x.bezahltAm) : '') : istDatum(x.faellig) ? 'fällig ' + fristText(x.faellig) : 'ohne Fälligkeit', esc(x.wer))}</small></button><span class="betrag">${euro(x.betrag)}</span></div>`).join('')}
  ${z.zahlungen.length && z.offen > verplant ? `<p class="leise">${euro(cent(z.offen - verplant))} sind noch keiner Zahlung zugeordnet.</p>` : ''}
  <div class="knoepfe" style="margin-bottom:0">${knopf('form', 'Zahlung', 'plus', 'klein', { liste: 'zahlungen', posten: p.id })}${knopf('form', 'Bearbeiten', 'edit', 'klein', { liste: 'posten', id: p.id })}</div></details>`;
}

/* ---------- Angebote ---------- */
const MARKE = { anfragen: 'f-0', angefragt: 'f-5', erhalten: 'f-2', gebucht: 'gut', abgelehnt: '' };
const sterne = n => n ? `<span class="sterne" role="img" aria-label="${n} von 5 Sternen">${[1, 2, 3, 4, 5].map(i => `<svg class="ic${i <= n ? ' an' : ''}" aria-hidden="true"><use href="#i-stern"/></svg>`).join('')}</span>` : '';
function vAngebote(b) {
  const alle = daten.angebote.filter(a => a.bereich === b), kats = Object.keys(KATEGORIEN).filter(k => alle.some(a => a.kategorie === k));
  const wahl = kats.includes(ui.angebotKat) ? ui.angebotKat : '', st = s => alle.filter(a => a.status === s).length;
  const nach = alle.filter(a => nachfassen(a) && nachfassen(a) <= heute());
  const ordnung = ['gebucht', 'erhalten', 'angefragt', 'anfragen', 'abgelehnt'];
  return `${alle.length ? `<div class="zahlen">${wert(st('angefragt'), 'warten auf Antwort')}${wert(st('erhalten'), 'Angebote da')}${wert(st('gebucht'), 'gebucht')}</div>` : ''}
  ${nach.length ? `<div class="hinweis"><b>Nachfragen:</b> ${esc(nach.map(a => a.anbieter).join(', '))}</div>` : ''}
  <div class="knoepfe">${knopf('form', 'Anbieter oder Angebot', 'plus', 'primaer', { liste: 'angebote', b })}</div>
  ${kats.length > 1 ? `<div class="chips"><button type="button" data-a="angebotkat" data-id="" aria-pressed="${!wahl}">Alle</button>${kats.map(k => `<button type="button" data-a="angebotkat" data-id="${k}" aria-pressed="${wahl === k}">${esc(kat(k)[0])}</button>`).join('')}</div>` : ''}
  ${kats.filter(k => !wahl || k === wahl).map(k => {
    const l = alle.filter(a => a.kategorie === k).sort((x, y) => ordnung.indexOf(x.status) - ordnung.indexOf(y.status) || (endpreis(x) ?? 1e12) - (endpreis(y) ?? 1e12)), g = guenstigstes(b, k);
    return `<div class="karte"><div class="z" style="padding-top:0">${kachel(kat(k)[1], kat(k)[2])}<h2 class="text" style="margin:0">${esc(kat(k)[0])}</h2></div><div class="knoepfe paar">${knopf('leistungen', 'Muss und Wunsch', 'liste', 'klein', { b, k })}${l.filter(a => a.status !== 'abgelehnt').length > 1 ? knopf('vergleich', 'Vergleichen', 'table', 'klein', { b, k }) : ''}</div>${l.map(a => angebotHtml(a, a.id === g)).join('')}</div>`;
  }).join('') || leerText('Noch keine Anbieter. Tragt ein, wen ihr anfragen wollt, dann behaltet ihr Antworten, Preise und Fristen im Blick.')}`;
}
function angebotHtml(a, billig) {
  const k = endpreis(a), t = hochzeitsTermin(), frei = t && a['frei_' + t.id], n = nachfassen(a), hatListe = leistungenVon(a.bereich, a.kategorie).length > 0;
  const abgelaufen = a.status === 'erhalten' && istDatum(a.gueltigBis) && a.gueltigBis < heute();
  return `<div class="z" style="align-items:flex-start;flex-wrap:wrap"><button type="button" class="text" data-a="form" data-liste="angebote" data-id="${esc(a.id)}"><b>${esc(a.anbieter)}</b> ${sterne(a.sterne)}<small>${teile(
    a.status === 'angefragt' && istDatum(a.angefragtAm) ? 'angefragt am ' + datumT(a.angefragtAm) : '', n ? 'nachfragen ' + fristText(n) : '',
    a.status === 'erhalten' && istDatum(a.gueltigBis) ? `<span class="${abgelaufen ? 'spaet' : ''}">gültig bis ${datumT(a.gueltigBis)}</span>` : '', istDatum(a.terminAm) ? 'Termin vor Ort ' + datumT(a.terminAm) : '',
    preisText({ ...mitTermin(a), ...extrasVon(a) }), frei === 'frei' && a.status !== 'abgelehnt' ? 'an eurem Termin frei' : frei === 'belegt' ? '<span class="spaet">an eurem Termin belegt</span>' : '', esc(a.leistung))}</small>${hatListe && a.status !== 'abgelehnt' ? `<small>${bewertungText(a)}</small>` : ''}</button>
  <span class="betrag">${k == null ? '' : euro(k)}${billig ? '<br><span class="marke gut">Günstigstes</span>' : ''}</span>
  <div style="flex-basis:100%;display:flex;flex-wrap:wrap;gap:8px;align-items:center"><span class="marke ${MARKE[a.status] ?? ''}">${esc(ANGEBOT[a.status] || a.status)}</span>
  ${a.status === 'anfragen' ? knopf('schreiben', 'Anfrage schreiben', 'brief', 'klein primaer', { id: a.id }) + knopf('angefragt', 'Heute angefragt', 'check', 'klein', { id: a.id }) : a.status === 'angefragt' ? knopf('form', 'Angebot eintragen', 'edit', 'klein', { liste: 'angebote', id: a.id, status: 'erhalten' }) : a.status === 'erhalten' ? knopf('buchen', 'Buchen', 'check', 'klein primaer', { id: a.id }) : ''}${hatListe && a.status !== 'abgelehnt' ? knopf('leistungenangebot', 'Leistungen', 'check', 'klein', { id: a.id }) : ''}${a.status === 'anfragen' ? '' : knopf('schreiben', 'Schreiben', 'brief', 'klein', { id: a.id })}${knopf('gespraeche', 'Gespräche' + (gespraecheVon(a.id).length ? ` (${gespraecheVon(a.id).length})` : ''), 'notiz', 'klein', { id: a.id })}
  <span class="leise">${teile(a.tel ? `<a href="tel:${esc(String(a.tel).replace(/[^\d+]/g, ''))}">Anrufen</a>` : '', mailOk(a.mail) ? `<a href="mailto:${esc(a.mail)}">E-Mail</a>` : '', linkHtml(a.web))}</span></div></div>`;
}

const namen = l => esc(l.map(x => x.name).join(', '));
function bewertungText(a) {
  const w = bewertung(a);
  return teile(w.fehlt.length ? `<span class="spaet">Nötiges fehlt: ${namen(w.fehlt)}</span>` : '', w.offen.length ? `<span class="spaet">Noch klären: ${namen(w.offen)}</span>` : '', w.ok && leistungenVon(a.bereich, a.kategorie).some(l => l.prio === 'muss') ? 'alles Nötige dabei' : '',
    w.wuensche ? `${w.drin.length} von ${mehrzahl(w.wuensche, 'Wunsch', 'Wünschen')} enthalten` : '', w.extra.length ? 'dazu möglich: ' + w.extra.map(l => `${esc(l.name)} für ${euro(aufpreis(a, l))}`).join(', ') : '');
}
function gespraecheHtml(id) {
  const l = gespraecheVon(id), offen = offeneZusagen(id).length;
  return `${offen ? `<div class="hinweis">${offen === 1 ? 'Eine Zusage steht' : offen + ' Zusagen stehen'} noch nicht im Vertrag. Vor der Unterschrift abgleichen.</div>` : ''}
  ${l.map(g => `<div class="z" style="align-items:flex-start"><button type="button" class="text" data-a="form" data-liste="gespraeche" data-id="${esc(g.id)}"><small>${teile(datumT(g.am), esc(GESPRAECH[g.art] || g.art), esc(g.wer), g.zusage ? '<b>Zusage</b>' : '')}</small><span class="mehrzeilig">${esc(g.text)}</span></button>
  ${g.zusage ? `<button type="button" class="klein" aria-pressed="${!!g.vertrag}" data-a="imvertrag" data-id="${esc(g.id)}">${g.vertrag ? ic('check') + 'Im Vertrag' : 'Im Vertrag?'}</button>` : ''}</div>`).join('') || leerText('Noch keine Gespräche. Haltet fest, was ihr besprochen habt und was euch zugesagt wurde.')}`;
}
/* Tabelle aller Angebote einer Kategorie, günstigstes zuerst */
function vergleichHtml(b, k) {
  const taugt = new Set(vergleichbare(b, k).map(a => a.id)), g = guenstigstes(b, k), liste = leistungenVon(b, k), n = anzahl(b);
  const l = daten.angebote.filter(a => a.bereich === b && a.kategorie === k && a.status !== 'abgelehnt').sort((x, y) => (y.id === g) - (x.id === g) || (endpreis(x) ?? 1e12) - (endpreis(y) ?? 1e12));
  const beste = l.find(a => a.id === g), basis = beste && endpreis(beste);
  const zeile = (name, f, kl = '') => `<tr class="${kl}"><th scope="row">${name}</th>${l.map(a => `<td>${f(a)}</td>`).join('')}</tr>`;
  const zelle = (a, x) => ({ drin: `<span class="ja">${ic('check')}<span class="nur-vorlesen">enthalten</span></span>`, extra: `+ ${euro(aufpreis(a, x))}`, nein: `<span class="${x.prio === 'muss' ? 'spaet' : ''}">nein</span>`, offen: `<span class="${x.prio === 'muss' ? 'spaet' : 'leise'}">offen</span>` })[leistungStand(a, x)];
  const gruppe = p => { const x = liste.filter(y => y.prio === p); return x.length ? `<tr><th class="zwischen">${PRIO[p]}</th><td colspan="${l.length}"></td></tr>` + x.map(y => zeile(esc(y.name), a => zelle(a, y))).join('') : ''; };
  const kippt = beste && n.ges ? l.filter(a => a !== beste && taugt.has(a.id) && bewertung(a).ok).map(a => { const w = wechsel(beste, a, n.ges); return w ? `<li>${esc(a.anbieter)} wird günstiger ${[w.unter ? 'bei ' + w.unter + ' Personen oder weniger' : '', w.ab ? 'ab ' + w.ab + ' Personen' : ''].filter(Boolean).join(' und ')}.</li>` : ''; }).join('') : '';
  const fragen = l.map(a => [a, [...bewertung(a).offen, ...bewertung(a).wunschOffen]]).filter(x => x[1].length);
  return `<p class="leise">Endpreise mit Nebenkosten und nötigen Extras, gerechnet mit ${mehrzahl(n.ges, 'Person', 'Personen')}.</p>
  ${beste ? `<div class="ergebnis">${liste.some(x => x.prio === 'muss') ? 'Günstigstes Angebot mit allem Nötigen' : 'Günstigstes Angebot'}: ${esc(beste.anbieter)}, ${euro(basis)}</div>` : `<div class="hinweis">${taugt.size < 2 ? 'Für einen Vergleich braucht es mindestens zwei Angebote mit Preis.' : 'Noch kein Angebot erfüllt alles Nötige. Klärt zuerst die offenen Punkte.'}</div>`}
  <div class="tabelle"><table><thead><tr><th></th>${l.map(a => `<th scope="col">${esc(a.anbieter)}</th>`).join('')}</tr></thead><tbody>
  ${zeile('Endpreis', a => `<b>${euro(endpreis(a))}</b>`, 'gruen')}${beste ? zeile('Unterschied', a => a === beste || endpreis(a) == null ? '–' : (endpreis(a) < basis ? '− ' : '+ ') + euro(Math.abs(cent(endpreis(a) - basis)))) : ''}${n.ges ? zeile('Je Person', a => endpreis(a) == null ? '–' : euro(cent(endpreis(a) / n.ges))) : ''}
  ${hochzeitsTermin() && b === 'h' ? zeile('Euer Termin', a => ({ frei: 'frei', belegt: '<span class="spaet">belegt</span>' })[a['frei_' + einst('terminId')]] || '<span class="leise">offen</span>') : ''}${zeile('Eindruck', a => a.sterne ? a.sterne + ' von 5' : '–')}${gruppe('muss')}${gruppe('wunsch')}</tbody></table></div>
  ${kippt ? `<h3>Wenn sich die Gästezahl ändert</h3><ul class="punkte">${kippt}</ul><p class="leise">Gerechnet, als wären alle Gäste erwachsen.</p>` : ''}
  ${fragen.length ? `<h3>Noch zu klären</h3><ul class="punkte">${fragen.map(([a, x]) => `<li><b>${esc(a.anbieter)}:</b> ${namen(x)}</li>`).join('')}</ul>` : ''}
  ${liste.length ? '' : `<p class="leise">Legt unter „Muss und Wunsch“ fest, was ihr braucht. Dann zählt nicht nur der Preis.</p>`}`;
}

/* ---------- Tagesablauf ---------- */
function vAblauf(b) {
  const l = ablaufVon(b);
  return `<div class="knoepfe">${knopf('form', 'Programmpunkt', 'plus', 'primaer', { liste: 'ablauf', b })}${knopf('vorschlag', 'Vorschläge', 'liste', '', { liste: 'ablauf', b })}</div>
  ${l.length ? `<div class="karte">${l.map(x => `<div class="z"><b style="width:52px;font-variant-numeric:tabular-nums">${esc(x.zeit || '–')}</b>${symbolKachel(x.titel, x.symbol, 'uhr')}<button type="button" class="text" data-a="form" data-liste="ablauf" data-id="${esc(x.id)}">${esc(x.titel)}<small>${teile(esc(x.ort), esc(x.wer), esc(x.notiz))}</small></button></div>`).join('')}</div>${b === 'h' ? '<p class="leise">Zeiten vor 5 Uhr stehen am Ende, sie gehören noch zur Feier.</p>' : ''}` : leerText('Noch kein Ablauf. Die Vorschläge geben ein Gerüst vor, Zeiten könnt ihr ändern.')}`;
}

/* ---------- Sitzplan ---------- */
function vTische() {
  const ohne = ohneTisch(), plaetze = daten.tische.reduce((s, t) => s + (t.plaetze || 0), 0), zu = mitZusage();
  const tische = [...daten.tische].sort((x, y) => String(x.name).localeCompare(String(y.name), 'de', { numeric: true }));
  const wahl = p => `<select class="status" data-c="tisch" data-id="${esc(p.id)}" aria-label="Tisch für ${esc(p.name)}"><option value="">Kein Tisch</option>${tische.map(t => `<option value="${esc(t.id)}"${t.id === p.tischId ? ' selected' : ''}>${esc(t.name)} (${amTisch(t.id).length}/${t.plaetze || 0})</option>`).join('')}</select>`;
  const zeile = p => `<div class="z">${kachel('person', istKind(p) ? 3 : 2)}<span class="text">${esc(p.name)}<small>${teile(kindText(p), esc(p.gruppe))}</small></span>${wahl(p)}</div>`;
  return `<div class="zahlen">${wert(zu.length, 'mit Zusage')}${wert(plaetze, 'Plätze')}${wert(ohne.length, 'ohne Tisch', tische.length && ohne.length)}</div>
  <div class="knoepfe">${knopf('form', 'Tisch', 'plus', 'primaer', { liste: 'tische' })}</div>
  ${tische.map(t => { const l = amTisch(t.id), frei = (t.plaetze || 0) - l.length; return `<div class="karte"><div class="z" style="padding-top:0">${kachel('tisch', 3)}<button type="button" class="text" data-a="form" data-liste="tische" data-id="${esc(t.id)}"><b>${esc(t.name)}</b><small>${esc(t.notiz)}</small></button><span class="marke ${frei < 0 ? 'warn' : 'gut'}">${frei < 0 ? -frei + ' zu viel' : frei + ' frei'}</span></div>${l.map(zeile).join('')}</div>`; }).join('')}
  ${ohne.length ? `<h3>Noch ohne Tisch</h3><div class="karte">${tische.length ? ohne.map(zeile).join('') : leerText('Legt zuerst einen Tisch an.')}</div>` : ''}
  ${!zu.length ? leerText('Sobald Gäste zugesagt haben, könnt ihr sie hier auf Tische verteilen.') : ''}`;
}

/* ---------- Geschenke ---------- */
function vGeschenke() {
  const l = [...daten.geschenke].sort((x, y) => !!x.dank - !!y.dank || String(x.von).localeCompare(String(y.von), 'de'));
  return `${l.length ? `<div class="zahlen">${wert(euro(cent(l.reduce((s, g) => s + (g.betrag || 0), 0))), 'Geldgeschenke')}${wert(l.length, 'Geschenke')}${wert(l.filter(g => !g.dank).length, 'Dank offen')}</div>` : ''}
  <div class="knoepfe">${knopf('form', 'Geschenk', 'plus', 'primaer', { liste: 'geschenke' })}</div>
  ${l.length ? `<div class="karte"><p class="leise" style="margin:0">Haken setzen, sobald die Danksagung raus ist.</p>${l.map(g => `<div class="z">${haken('dank', g.id, g.dank, 'Danksagung an ' + g.von + ' verschickt')}<button type="button" class="text" data-a="form" data-liste="geschenke" data-id="${esc(g.id)}">${esc(g.von)}<small>${teile(esc(g.was), g.dank ? 'Dank verschickt' : '')}</small></button><span class="betrag">${g.betrag == null ? '' : euro(g.betrag)}</span>${g.betrag == null ? kachel('geschenk', 5) : kachel('euro', 3)}</div>`).join('')}</div>` : leerText('Noch keine Geschenke eingetragen.')}`;
}

/* ---------- Notizen ---------- */
function vNotizen() {
  const l = [...daten.notizen].sort((x, y) => juengste(y) - juengste(x));
  return `<div class="knoepfe">${knopf('form', 'Notiz', 'plus', 'primaer', { liste: 'notizen' })}</div>
  ${l.map(n => `<div class="karte"><div class="z" style="padding:0">${kachel('notiz', 2)}<button type="button" class="text" data-a="form" data-liste="notizen" data-id="${esc(n.id)}"><b>${esc(n.titel)}</b></button></div>${n.text ? `<p style="white-space:pre-wrap;overflow-wrap:anywhere;margin:8px 0 0">${esc(n.text)}</p>` : ''}${linkHtml(n.link) ? `<p style="margin:8px 0 0">${linkHtml(n.link)}</p>` : ''}</div>`).join('') || leerText('Platz für Ideen: Deko, Musikwünsche, Kleider, Links.')}`;
}

/* ---------- Polterabend ---------- */
function vMitbringen() {
  const l = [...daten.mitbringen].sort((x, y) => !!x.erledigt - !!y.erledigt || String(x.titel).localeCompare(String(y.titel), 'de'));
  return `${l.length ? `<div class="zahlen">${wert(l.filter(x => !x.wer).length, 'noch zu vergeben')}${wert(l.filter(x => x.erledigt).length + ' von ' + l.length, 'da')}</div>` : ''}
  <div class="knoepfe">${knopf('form', 'Eintrag', 'plus', 'primaer', { liste: 'mitbringen' })}</div>
  ${l.length ? `<div class="karte">${l.map(x => `<div class="z${x.erledigt ? ' erledigt' : ''}">${haken('mitgebracht', x.id, x.erledigt, x.titel + ' ist da')}<button type="button" class="text" data-a="form" data-liste="mitbringen" data-id="${esc(x.id)}">${esc(teile(x.menge, x.titel))}<small>${x.wer ? esc(x.wer) : '<span class="spaet">noch zu vergeben</span>'}</small></button>${symbolKachel(x.titel, null, 'sonstiges')}</div>`).join('')}</div>` : leerText('Wer bringt Salat, Kuchen, Bierbänke? Hier festhalten.')}`;
}
function vPolterUeberblick() {
  const d = polterDatum(), eigen = istDatum(einst('polterDatum')), g = gaesteZahlen('p'), b = budgetZahlen('p'), n = einst('polterTage') ?? 1;
  return `<div class="karte"><div class="countdown">${kachel('scherben', 1, '')}<div style="flex:1"><b>${d ? datumT(d, { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }) : 'Noch kein Datum'}</b><div class="leise">${teile(d ? wann(d) : 'Ergibt sich aus dem Hochzeitstermin oder wird fest eingetragen', eigen ? '' : `${mehrzahl(n, 'Tag', 'Tage')} vor der Hochzeit`, esc(einst('polterOrt')))}</div></div><button type="button" class="nackt" data-a="polterdaten" aria-label="Datum und Ort ändern">${ic('edit')}</button></div>${einst('polterNotiz') ? `<p class="leise" style="white-space:pre-wrap">${esc(einst('polterNotiz'))}</p>` : ''}</div>
  <div class="zahlen">${wert(g.zugesagt + (g.gesamt ? ' von ' + g.gesamt : ''), 'Gäste zugesagt')}${b.rest == null ? wert(euro(b.gebraucht), 'Kosten erwartet') : wert(euro(Math.abs(b.rest)), b.rest < 0 ? 'über dem Budget' : 'Budget übrig', b.rest < 0)}${wert(daten.mitbringen.filter(x => !x.wer).length, 'Mitbringsel offen')}</div>
  <div class="karte"><h2>Steht an</h2>${daten.aufgaben.some(a => a.bereich === 'p') ? anstehendHtml(anstehend('p')) : knopf('vorschlag', 'Aufgaben-Vorschläge übernehmen', 'plus', 'primaer voll', { liste: 'aufgaben', b: 'p' })}</div>`;
}
function vPolter() {
  const t = { ueberblick: vPolterUeberblick, gaeste: vGaeste, budget: vBudget, aufgaben: vAufgaben, mitbringen: vMitbringen, angebote: vAngebote, ablauf: vAblauf }[ui.polter];
  /* Reiter als eigene Klasse, damit Filter-Chips in der Unterseite daneben Platz haben */
  return `<div class="chips reiter">${Object.keys(POLTER).map(k => `<button type="button" data-a="polter" data-id="${k}" aria-pressed="${ui.polter === k}">${POLTER[k]}</button>`).join('')}</div>${t('p')}`;
}

/* ---------- Einstellungen und Sicherung ---------- */
function vDaten() {
  return `<div class="karte">${titelMit('herz', 0, 'Eure Namen')}<p class="leise">${esc(seiteName('1'))} und ${esc(seiteName('2'))}. Damit seht ihr, zu wem ein Gast gehört.</p>${knopf('namen', 'Namen ändern', 'edit')}</div>
  <div class="karte">${titelMit('person', 3, 'Altersstufen für Kinder')}<p class="leise">${stufenNamen(grenzen()).join(', ')}. Wer älter ist, zählt als erwachsen. Am einzelnen Angebot könnt ihr andere Grenzen eintragen.</p>${knopf('stufen', 'Stufen ändern', 'edit')}</div>
  <div class="karte">${titelMit('share', 2, 'Zu zweit planen')}<p class="leise">Jeder hat die App auf dem eigenen Handy. Schickt euch den Stand als Datei und importiert sie. Beim Zusammenführen gewinnt je Feld die neuere Änderung.</p>
  <div class="knoepfe">${knopf('senden', 'Stand senden', 'share', 'primaer')}${knopf('import', 'Stand holen', 'upload')}</div></div>
  <div class="karte">${titelMit('download', 3, 'Daten sichern')}<p class="leise">Die Daten liegen nur auf diesem Gerät. Exportiert sie regelmäßig als Sicherung.</p>
  <div class="knoepfe">${knopf('export', 'Export (JSON)', 'download')}${knopf('import', 'Import', 'upload')}</div></div>
  <div class="karte">${titelMit('table', 4, 'Für Excel (CSV)')}<div class="knoepfe">${knopf('csv', 'Gäste', 'table', '', { id: 'gaeste' })}${knopf('csv', 'Budget', 'table', '', { id: 'budget' })}${knopf('csv', 'Angebote', 'table', '', { id: 'angebote' })}</div></div>
  <div class="karte">${titelMit('trash', 1, 'Von vorn beginnen')}<p class="leise">Löscht alle Daten auf diesem Gerät. Vorher am besten exportieren.</p>${knopf('allesloeschen', 'Alles löschen', 'trash', 'warn')}</div>`;
}

const ANSICHT = { start: vStart, termine: vTermine, aufgaben: vAufgaben, gaeste: vGaeste, budget: vBudget, angebote: vAngebote, polter: vPolter, ablauf: vAblauf, tische: vTische, geschenke: vGeschenke, notizen: vNotizen, daten: vDaten };

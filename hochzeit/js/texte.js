/* Hochzeitsplaner – Texte an Anbieter. Feste Bausteine, kein Internet, kein KI-Dienst.
   Budget, Preise anderer Anbieter und Gästenamen kommen nie in den Text. Was fehlt, steht in [eckigen Klammern]. */
const MAILART = { anfrage: 'Anfrage', nachfragen: 'Nachfragen, weil keine Antwort kam', rueckfragen: 'Rückfragen zum Angebot', zusagen: 'Zusagen', absagen: 'Absagen' };
const SUCHE = {
  location: 'eine Location für die Feier', essen: 'ein Catering', torte: 'eine Torte', foto: 'eine Begleitung für Fotos oder Film', musik: 'Musik für die Feier',
  trauung: 'jemanden, der unsere Trauung gestaltet', kleidung: 'passende Kleidung', ringe: 'unsere Trauringe', styling: 'jemanden für Haare und Make-up', blumen: 'Blumenschmuck',
  deko: 'Dekoration', papier: 'Einladungen und weitere Drucksachen', fahrt: '[Fahrzeug oder Zimmer]', kinder: 'eine Kinderbetreuung', technik: '[Zelt, Technik oder Toilettenwagen] zum Mieten', sonstiges: '[was ihr braucht]'
};
/* Hier spielt die Gästezahl keine Rolle bzw. wird kein Tag reserviert */
const OHNE_GAESTE = ['kleidung', 'ringe', 'styling', 'papier', 'reise'], OHNE_BUCHUNGSTAG = ['kleidung', 'ringe', 'papier', 'reise'];

const mailArtFuer = a => ({ anfragen: 'anfrage', angefragt: 'nachfragen', abgelehnt: 'absagen' })[a.status] || 'rueckfragen';
const mailOk = m => /^[^\s@?&]+@[^\s@?&]+$/.test(m || '');
const tagLang = s => datumT(s, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const monatLang = s => datumT(s, { month: 'long', year: 'numeric' });
const punkte = l => l.map(x => '- ' + x).join('\n');

/* Termine, die für diesen Anbieter infrage kommen: [{ text, monat }] · fest: true, wenn nur noch einer gilt */
function mailTermine(a) {
  if (a.bereich === 'p') {
    const d = polterDatum(), monat = !istDatum(einst('polterDatum')) && !!hochzeitsTermin()?.nurMonat;
    return { fest: !!d && !monat && (istDatum(einst('polterDatum')) || !!einst('terminFix')), l: d ? [{ text: monat ? monatLang(d) : tagLang(d), kurz: datumT(d, { day: 'numeric', month: 'long', year: 'numeric' }), monat }] : [] };
  }
  const t = hochzeitsTermin(), fest = !!t && !!einst('terminFix') && !t.nurMonat;
  const l = fest ? [t] : daten.termine.filter(x => istDatum(x.datum) && x.datum >= heute() && a['frei_' + x.id] !== 'belegt').sort((x, y) => x.datum.localeCompare(y.datum));
  return { fest, l: l.map(x => ({ text: x.nurMonat ? monatLang(x.datum) : tagLang(x.datum), kurz: datumT(x.datum, { day: 'numeric', month: 'long', year: 'numeric' }), monat: !!x.nurMonat })) };
}
function terminAbsatz(a) {
  const { fest, l } = mailTermine(a), frage = !OHNE_BUCHUNGSTAG.includes(a.kategorie), fest_ = a.bereich === 'p' ? 'Der Polterabend' : 'Die Hochzeit';
  if (!l.length) return 'Der Termin steht noch nicht fest.' + (frage ? ' Welche Termine sind bei Ihnen noch frei?' : '');
  if (l.length === 1) return `${fest_} ist ${fest ? '' : 'voraussichtlich '}${l[0].monat ? 'im' : 'am'} ${l[0].text}.` + (frage ? l[0].monat ? ' Welche Tage sind bei Ihnen noch frei?' : ' Haben Sie an diesem Tag noch Zeit?' : '');
  return 'Diese Termine kommen für uns infrage:\n' + punkte(l.map(x => x.text + (x.monat ? ' (Tag noch offen)' : ''))) + (frage ? '\nWelche davon sind bei Ihnen noch frei? Falls sich der Preis je nach Termin unterscheidet, geben Sie das bitte mit an.' : '');
}
function gaesteSatz(b) {
  const g = grenzen(), n = stufenZahlen(b, g), kinder = n.ges - n.erw;
  if (!n.ges) return '';
  return `Wir rechnen mit etwa ${mehrzahl(n.ges, 'Person', 'Personen')}` + (kinder ? `, davon ${mehrzahl(kinder, 'Kind', 'Kinder')} (${stufenNamen(g).map((name, i) => n.kinder[i] ? `${n.kinder[i]} im Alter von ${name.replace('Jahre', 'Jahren')}` : '').filter(Boolean).join(', ')})` : '') + '.';
}
function ortSatz(a) {
  if (a.kategorie === 'location' || OHNE_BUCHUNGSTAG.includes(a.kategorie)) return '';
  const ort = a.bereich === 'p' ? einst('polterOrt') : daten.angebote.find(x => x.bereich === 'h' && x.kategorie === 'location' && x.status === 'gebucht')?.anbieter;
  return ort ? `Gefeiert wird hier: ${ort}.` : '';
}
/* Was zum Preis gefragt wird, damit die Antworten vergleichbar sind */
function preisFragen(a) {
  const gast = ['location', 'essen'].includes(a.kategorie), n = anzahl(a.bereich);
  return ['Endpreis inklusive Mehrwertsteuer', 'Mögliche Zusatzkosten' + (OHNE_BUCHUNGSTAG.includes(a.kategorie) ? '' : ', zum Beispiel für Anfahrt, Personal oder Reinigung'),
    gast ? 'Mindestumsatz oder Mindestzahl an Personen' : '', gast && n.kind ? 'Preise für Kinder nach Alter' : '', 'Höhe der Anzahlung und wann sie fällig ist', 'Stornofristen und Stornokosten', 'Wie lange das Angebot gilt'].filter(Boolean);
}
/* Offene Punkte zu einem Angebot als Fragen */
function rueckfragen(a) {
  const l = leistungenVon(a.bereich, a.kategorie).filter(x => x.prio !== 'egal' && leistungStand(a, x) === 'offen'), t = hochzeitsTermin();
  return [...l.map(x => a['l_' + x.id] === 'extra' ? `${x.name}: Wie hoch ist der Aufpreis?` : `${x.name}: Ist das enthalten, kostet es extra oder ist es nicht möglich?`),
    a.bereich === 'h' && t && !t.nurMonat && a['frei_' + t.id] == null && !OHNE_BUCHUNGSTAG.includes(a.kategorie) ? `Ist der ${tagLang(t.datum)} bei Ihnen noch frei?` : '',
    endpreis(a) == null ? 'Wie hoch ist der Endpreis inklusive Mehrwertsteuer?' : ''].filter(Boolean);
}
/* { betreff, text } */
function mailText(a, art) {
  const reise = a.kategorie === 'reise', fest = reise ? 'unsere Hochzeitsreise' : a.bereich === 'p' ? 'unseren Polterabend' : 'unsere Hochzeit', fest3 = fest.replace('unsere ', 'unserer ').replace('unseren', 'unserem');
  const { l } = mailTermine(a), am = !reise && l.length === 1 ? (l[0].monat ? ' im ' + l[0].text : ' am ' + l[0].kurz) : '';
  const gruss = 'Viele Grüße\n' + ([einst('name1'), einst('name2')].filter(Boolean).join(' und ') || '[Eure Namen]');
  const bau = (betreff, ...absaetze) => ({ betreff, text: [`Guten Tag${a.kontakt ? ' ' + a.kontakt : ''},`, ...absaetze, gruss].filter(Boolean).join('\n\n') });
  const leistungen = leistungenVon(a.bereich, a.kategorie), mit = p => leistungen.filter(x => x.prio === p).map(x => x.name);
  if (art === 'nachfragen') return bau(`Nachfrage zu ${fest3}${am}`,
    `${istDatum(a.angefragtAm) ? 'am ' + datumT(a.angefragtAm, { day: 'numeric', month: 'long' }) : 'vor einiger Zeit'} haben wir Ihnen eine Anfrage für ${fest}${am} geschickt. Ist sie bei Ihnen angekommen?`,
    'Wir freuen uns über eine kurze Antwort. Auch eine Absage hilft uns beim Planen.');
  if (art === 'rueckfragen') { const f = rueckfragen(a); return bau(`Rückfragen zu ${fest3}${am}`,
    a.status === 'gebucht' ? `zu unserer Buchung für ${fest}${am} haben wir noch Fragen:` : 'vielen Dank für Ihr Angebot. Bevor wir uns entscheiden, haben wir noch Fragen:', f.length ? punkte(f) : '- [Eure Frage]', 'Vielen Dank im Voraus.'); }
  if (art === 'zusagen') { const drin = leistungen.filter(x => leistungStand(a, x) === 'drin'), extra = leistungen.filter(x => x.prio === 'muss' && leistungStand(a, x) === 'extra'); return bau(`Zusage für ${fest}${am}`,
    `vielen Dank für Ihr Angebot. Wir möchten Sie gern für ${fest}${am} buchen.`, drin.length || extra.length ? 'Nach unserem Stand gehört dazu:\n' + punkte([...drin.map(x => x.name), ...extra.map(x => x.name + ' (gegen Aufpreis)')]) : '',
    'Bitte schicken Sie uns den Vertrag oder eine schriftliche Bestätigung mit allen Leistungen, dem Endpreis, der Anzahlung und den Stornofristen.'); }
  if (art === 'absagen') return bau(`Absage zu ${fest3}${am}`, a.status === 'anfragen' || a.status === 'angefragt' ? `wir haben inzwischen anders geplant und ziehen unsere Anfrage für ${fest}${am} zurück.` : `vielen Dank für Ihr Angebot und Ihre Mühe. Wir haben uns für einen anderen Weg entschieden.`, 'Alles Gute für Sie.');
  const muss = mit('muss'), wunsch = mit('wunsch');
  return bau(`Anfrage für ${fest}${am}`,
    reise ? 'wir planen unsere Hochzeitsreise zu zweit und bitten Sie um ein Angebot.\n\nReiseziel und Zeitraum: [bitte ergänzen]' : `wir ${a.bereich === 'p' ? 'planen unseren Polterabend' : 'heiraten'} und suchen ${SUCHE[a.kategorie] || SUCHE.sonstiges}.`,
    reise ? '' : terminAbsatz(a), OHNE_GAESTE.includes(a.kategorie) ? '' : [gaesteSatz(a.bereich), ortSatz(a)].filter(Boolean).join(' '),
    muss.length ? 'Das brauchen wir auf jeden Fall:\n' + punkte(muss) : '', wunsch.length ? (muss.length ? 'Schön wäre außerdem:\n' : 'Das wünschen wir uns:\n') + punkte(wunsch) : '',
    muss.length || wunsch.length ? 'Bitte schreiben Sie uns zu jedem Punkt, ob er enthalten ist, extra kostet oder nicht möglich ist.' : '', 'Wir freuen uns über ein Angebot mit diesen Angaben:\n' + punkte(preisFragen(a)));
}
const mailLink = (an, betreff, text) => `mailto:${encodeURIComponent(an).replace('%40', '@')}?subject=${encodeURIComponent(betreff)}&body=${encodeURIComponent(text.replace(/\r?\n/g, '\r\n'))}`;

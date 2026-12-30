// Reiter „Nachweis“: Arbeitsgänge je Feld, bearbeitete Fläche, CSV, Druck, Jahresabschluss.
// Jeder Arbeitsgang trägt Feldumriss und gefahrene Abschnitte selbst bei sich, damit der Nachweis auch ohne die Ebenen bestehen bleibt.
window.ARBEITEN = { starten(o) {
  const { $, esc, ic, option, toast, neueId, zahlFormat, herunterladen, karte } = o;
  const GANG = { boden: 'Bodenbearbeitung', saat: 'Saat', duengung: 'Düngung', psm: 'Pflanzenschutz', ernte: 'Ernte', andere: 'Andere Arbeit' };
  const ERKENNEN = [['duengung', /g[uü]lle|d[uü]e?ng|streu|\bkas\b|mist|g[aä]rrest/i], ['psm', /spritz|pflanzensch|herbizid|fungizid|insektizid|\bpsm\b/i], ['saat', /saat|s[aä]e|drill|legen/i], ['boden', /grubber|pflug|pfl[uü]g|egge|fr[aä]s|boden|scheibe|mulch|striegel/i], ['ernte', /ernte|drusch|m[aä]h|h[aä]cks|ballen|schwad/i]];
  const EINHEITEN = ['kg', 'l', 't', 'm³', 'Stück'];
  const JE = { kg: 'kg je 100 kg (%)', l: 'kg je 100 l', t: 'kg je t', 'm³': 'kg je m³' };
  const zahl = s => { const z = LESEN.zahl(String(s ?? '').trim()); return Number.isFinite(z) ? z : null; };
  const ha = z => zahlFormat(z, 2) + ' ha';
  const datumText = d => /^\d{4}-\d\d-\d\d$/.test(d || '') ? d.slice(8) + '.' + d.slice(5, 7) + '.' + d.slice(0, 4) : 'ohne Datum';
  const arbeiten = () => { const d = o.daten(); return Array.isArray(d.arbeiten) ? d.arbeiten : (d.arbeiten = []); };
  const geaendert = () => { o.daten().arbeitenStand = new Date().toISOString(); };
  const mitLinien = e => !e.spurVon && !e.refVon && e.art !== 'spurlinie' && e.features.some(f => f.geometry && /Line/.test(f.geometry.type) && !['spurlinie', 'spur', 'wende', 'vorgewende'].includes(f.properties.art));
  const linienSpur = new WeakMap();
  // Aufzeichnung einer Ebene: vom Terminal (spur) oder eine gefahrene Linie, z. B. GPX
  function spurVon(e) {
    if (e.spur && Array.isArray(e.spur.abschnitte)) return e.spur;
    if (!mitLinien(e)) return null;
    if (!linienSpur.has(e.features)) linienSpur.set(e.features, { linie: true, schalter: false, breite: 0, auftrag: e.name, feld: '', maschine: '', von: String((e.features.find(f => f.properties.datum) || { properties: {} }).properties.datum || '').slice(0, 16), bis: '',
      abschnitte: e.features.filter(f => f.geometry && /Line/.test(f.geometry.type)).flatMap(f => f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates).filter(k => k.length > 1).map(k => ({ k, b: 0 })) });
    return linienSpur.get(e.features);
  }
  const aufzeichnungen = () => o.daten().ebenen.map(e => ({ e, spur: spurVon(e) })).filter(x => x.spur && x.spur.abschnitte.length);

  // ---------- Feld und Grenze ----------
  const istFiona = x => (x.e.format === 'Amtlich' && !/^LGL/.test(x.e.quelle)) || 'geo_id' in x.f.properties;
  // Liegen für ein Feld mehrere fast gleiche Umrisse vor, gilt für den Nachweis der aus dem Antrag
  const feldListe = () => o.feldListe().map(x => { const v = x.varianten.find(istFiona); return v ? Object.assign({}, x, { e: v.e, f: v.f, poly: v.poly }) : x; });
  const grenzeVon = x => istFiona(x) ? 'FIONA' : x.e.format === 'Gezeichnet' ? 'selbst gezeichnet' : x.e.format === 'Amtlich' ? 'Flurstück' : x.f.properties.art === 'schlag' ? 'Grenze aus dem Schlepper oder der Datei' : 'Grenze aus der Datei';
  const boxGleich = (a, b) => { const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); if (w <= 0 || h <= 0) return false; const f = q => (q[2] - q[0]) * (q[3] - q[1]); return w * h / (f(a) + f(b) - w * h) > 0.6; };
  const boxVon = poly => { const x = poly[0].map(c => c[0]), y = poly[0].map(c => c[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
  const zuFeld = (a, x) => boxGleich(boxVon(a.umriss), x.box);
  const laengen = new WeakMap();
  function laenge(spur, x) {
    if (!laengen.has(spur)) laengen.set(spur, new WeakMap());
    const m = laengen.get(spur); if (!m.has(x.poly)) m.set(x.poly, NACHWEIS.laengeIn(spur.abschnitte, x.poly));
    return m.get(x.poly);
  }
  // Welche Felder berührt eine Aufzeichnung? Liegt dasselbe Feld zweimal vor, gilt die FIONA-Grenze.
  function felderZu(spur) {
    const l = feldListe().map(x => ({ x, m: laenge(spur, x) })).filter(y => y.m > 100), max = Math.max(0, ...l.map(y => y.m));
    const gut = l.filter(y => y.m >= max * 0.05).sort((a, b) => istFiona(b.x) - istFiona(a.x) || b.m - a.m), aus = [];
    for (const y of gut) if (!aus.some(q => boxGleich(q.x.box, y.x.box))) aus.push(y);
    return aus.sort((a, b) => b.m - a.m).map(y => y.x);
  }
  const vorschlaege = () => aufzeichnungen().filter(a => !a.spur.linie).flatMap(({ e, spur }) => {
    const l = felderZu(spur).filter(x => !arbeiten().some(a => (a.quellen || []).includes(e.id) && zuFeld(a, x)));
    return l.map(x => ({ e, spur, x }));
  });

  // ---------- Berechnen ----------
  // Füllt a.ergebnis; gibt bei einer Aufzeichnung das Raster fürs Bild zurück
  function auswerten(a) {
    const soll = o.flaecheHa({ type: 'Polygon', coordinates: a.umriss }) || 0;
    if (a.grundlage !== 'aufz') {
      const fertig = a.grundlage === 'ganz' ? soll : Math.min(soll, a.haHand || 0);
      a.ergebnis = { soll, fertig, doppelt: null, aussen: null, gefahren: a.grundlage === 'ganz' ? soll : a.haHand || 0 };
      return null;
    }
    const r = NACHWEIS.rechnen({ poly: a.umriss, abschnitte: a.abschnitte, breite: a.breite, fest: a.fest }), f = r.soll ? soll / r.soll : 1;
    a.ergebnis = { soll, fertig: Math.min(soll, r.fertig * f), doppelt: r.doppelt, aussen: r.aussen, gefahren: r.gefahren, kg: r.kg, l: r.l };
    a.abschnitte = r.benutzt;
    return r.raster;
  }
  const offenHa = a => Math.max(0, a.ergebnis.soll - a.ergebnis.fertig);
  // Ausgebrachte Menge samt Überlappung
  const gesamt = (a, m) => m.menge === null || m.menge === undefined ? null : m.je === 'gesamt' ? m.menge : m.menge * a.ergebnis.gefahren;
  const naehr = (a, m, k) => { const g = gesamt(a, m); return g === null || m[k] === null || m[k] === undefined || !JE[m.einheit] ? null : g * m[k] * (m.einheit === 'kg' || m.einheit === 'l' ? 0.01 : 1); };
  const mengeText = (a, m) => { const g = gesamt(a, m), n = naehr(a, m, 'n'), p = naehr(a, m, 'p'); return [m.name || 'ohne Namen', m.zulassung ? 'Zul.-Nr. ' + m.zulassung : '', m.menge !== null && m.je === 'ha' ? zahlFormat(m.menge, 3) + ' ' + m.einheit + '/ha' : '', g !== null ? 'gesamt ' + zahlFormat(g, 1) + ' ' + m.einheit : 'Menge fehlt', n !== null ? zahlFormat(n, 1) + ' kg N' : '', p !== null ? zahlFormat(p, 1) + ' kg Phosphat' : ''].filter(Boolean).join(' · '); };
  const artText = a => a.grundlage === 'aufz' ? 'berechnet aus der Aufzeichnung' + (a.geschaetzt ? ' (Schätzung: Gerät ein/aus fehlt)' : '') : 'von Hand eingetragen';
  const fehlt = a => {
    const l = []; if (!a.datum) l.push('Datum');
    if (a.gang === 'psm' || a.gang === 'duengung') { if (!a.mittel.length) l.push('Mittel und Menge'); else { if (a.mittel.some(m => !m.name)) l.push('Name des Mittels'); if (a.mittel.some(m => m.menge === null)) l.push('Menge'); } }
    if (a.gang === 'psm') { if (a.mittel.some(m => !m.zulassung)) l.push('Zulassungsnummer'); if (!a.anwender) l.push('Ausgeführt von'); if (!a.kultur) l.push('Kultur'); }
    if (a.gang === 'duengung' && a.mittel.some(m => m.n === null || m.p === null)) l.push('Stickstoff- oder Phosphatgehalt');
    return l;
  };

  // ---------- Liste ----------
  let gezeigt = null; // Arbeitsgang, der auf der Karte liegt
  function gefiltert() {
    const x = o.feldAktiv() && feldListe().find(y => y.id === o.feldAktiv());
    return arbeiten().filter(a => (!x || zuFeld(a, x)) && (!$('nwJahr').value || (a.datum || '').slice(0, 4) === $('nwJahr').value) && (!$('nwGang').value || a.gang === $('nwGang').value))
      .sort((a, b) => a.feld.localeCompare(b.feld, 'de', { numeric: true }) || (a.datum || '').localeCompare(b.datum || '') || (a.von || '').localeCompare(b.von || ''));
  }
  const nachFeld = l => { const m = new Map(); for (const a of l) { const k = a.feld + '|' + boxVon(a.umriss).map(v => v.toFixed(4)); if (!m.has(k)) m.set(k, []); m.get(k).push(a); } return [...m.values()]; };
  const farbe = (k, t) => '<span class="nw-legende"><span class="nw-farbe" style="background:rgb(' + NACHWEIS.FARBEN[k].join(',') + ')"></span>' + t + '</span>';
  const legende = () => farbe('fertig', 'bearbeitet') + farbe('doppelt', 'mehrfach') + farbe('offen', 'offen') + farbe('aussen', 'außerhalb oder im Hindernis') + farbe('hindernis', 'Hindernis');
  function zeigen() {
    const felder = feldListe(), alle = arbeiten(), v = vorschlaege();
    $('nwLeer').hidden = felder.length > 0 || alle.length > 0;
    $('nwNeuZeile').hidden = !felder.length;
    $('nwOffen').hidden = !v.length; $('nwOffen').textContent = v.length;
    $('nwVorschlaege').innerHTML = v.length ? '<h3>Aufzeichnungen, noch ohne Nachweis</h3>' : '';
    for (const { e, spur, x } of v) {
      const b = document.createElement('button'); b.className = 'seite'; b.dataset.nw = 'vorschlag';
      b.innerHTML = ic('i-plus') + '<span>' + esc(x.name + (x.zusatz ? ' (' + x.zusatz + ')' : '')) + '<small>' + esc(spur.auftrag || e.name) + (spur.von ? ' · ' + datumText(spur.von.slice(0, 10)) : '') + ' · ' + zahlFormat(laenge(spur, x) / 1000, 1) + ' km im Feld</small></span>';
      b.onclick = () => dialog(null, { e, x });
      $('nwVorschlaege').append(b);
    }
    $('nwInhalt').hidden = !alle.length;
    const auswahl = (id, werte, text) => { const w = $(id).value; $(id).innerHTML = option('', text) + werte.map(([k, t]) => option(k, t)).join(''); $(id).value = werte.some(q => q[0] === w) ? w : ''; };
    auswahl('nwJahr', [...new Set(alle.map(a => (a.datum || '').slice(0, 4)).filter(Boolean))].sort().reverse().map(j => [j, j]), 'Alle Jahre');
    auswahl('nwGang', Object.entries(GANG).filter(([k]) => alle.some(a => a.gang === k)), 'Alle Arbeitsgänge');
    if (gezeigt && !alle.includes(gezeigt)) { gezeigt = null; karte.ueberlagern(null); }
    const l = gefiltert(), s = k => l.reduce((z, a) => z + (typeof k === 'function' ? k(a) : a.ergebnis[k] || 0), 0);
    $('nwSumme').textContent = l.length ? l.length + (l.length === 1 ? ' Arbeitsgang' : ' Arbeitsgänge') + ' · bearbeitet ' + ha(s('fertig')) + ' · offen ' + ha(s(offenHa)) : 'Für diese Auswahl gibt es keinen Arbeitsgang.';
    const box = $('nwListe'); box.innerHTML = '';
    for (const g of nachFeld(l)) {
      const h = document.createElement('h3'); h.textContent = g[0].feld + ' · ' + ha(g[g.length - 1].ergebnis.soll); box.append(h);
      const ul = document.createElement('ul'); ul.className = 'ebenen'; box.append(ul);
      for (const a of g) {
        const e = a.ergebnis, li = document.createElement('li'), an = a === gezeigt, f = fehlt(a);
        li.innerHTML = '<div class="ebene-kopf"><div class="text"><b>' + esc(GANG[a.gang]) + ' · ' + datumText(a.datum) + '</b><span>' + ha(e.fertig) + ' bearbeitet · ' + ha(offenHa(a)) + ' offen' + (e.doppelt ? ' · ' + ha(e.doppelt) + ' mehrfach' : '') + (e.aussen >= 0.005 ? ' · ' + ha(e.aussen) + ' außerhalb' : '') +
          '<br>' + esc(artText(a)) + a.mittel.map(m => '<br>' + esc(mengeText(a, m))).join('') + (f.length ? '<br>Noch leer: ' + esc(f.join(', ')) : '') + '</span><div class="nw-anteil"><i style="width:' + (e.soll ? e.fertig / e.soll * 100 : 0) + '%"></i></div></div>' +
          '<button class="nur-ic" data-a="karte" aria-pressed="' + an + '" aria-label="Auf der Karte zeigen">' + ic(an ? 'i-auge' : 'i-karte') + '</button><button class="nur-ic" data-a="bearb" aria-label="Bearbeiten">' + ic('i-edit') + '</button></div>';
        li.querySelector('[data-a=karte]').onclick = () => { an ? ausblenden() : aufKarte(a); zeigen(); };
        li.querySelector('[data-a=bearb]').onclick = li.querySelector('.text').onclick = () => dialog(a);
        ul.append(li);
      }
    }
    $('nwLegende').hidden = !gezeigt; $('nwLegende').innerHTML = gezeigt ? 'Auf der Karte: ' + legende() : '';
    const d = o.daten(), ges = d.gesichert || '';
    $('nwSicherung').innerHTML = alle.length && (d.arbeitenStand || '') > ges ? '<li>' + (ges ? 'Seit der letzten Sicherung am ' + datumText(ges.slice(0, 10)) + ' wurde etwas geändert.' : 'Der Nachweis ist noch nicht gesichert.') + ' Er liegt nur in diesem Browser. Bitte unter „Sichern“ exportieren.</li>' : '';
  }
  // Raster zum Zeichnen; bei Einträgen von Hand das ganze Feld
  function raster(a) {
    if (a.grundlage === 'aufz') return auswerten(a);
    const r = NACHWEIS.rechnen({ poly: a.umriss, abschnitte: [], breite: 1 }).raster;
    if (a.grundlage === 'ganz') r.drin.forEach((d, i) => { if (d === 1) r.oft[i] = 1; });
    return r;
  }
  function aufKarte(a) {
    gezeigt = a;
    if (a.grundlage === 'ha') { toast('Von Hand eingetragen: Welche Stelle bearbeitet wurde, ist nicht bekannt'); karte.ueberlagern(null); } else { const r = raster(a); karte.ueberlagern(NACHWEIS.bild(r, 1600), r.box); }
    karte.zeigeBox(boxVon(a.umriss));
  }
  function ausblenden() { gezeigt = null; karte.ueberlagern(null); }

  // ---------- Dialog ----------
  let alt = null;
  const mittelStamm = () => { const d = o.daten(); return Array.isArray(d.mittel) ? d.mittel : (d.mittel = []); };
  function mittelZeile(m) {
    const d = document.createElement('div'); d.className = 'mittel';
    const feld = (k, t, w, zus) => '<div data-f="' + k + '"><label>' + '<span>' + t + '</span><input type="text" data-k="' + k + '" value="' + esc(w === null || w === undefined ? '' : typeof w === 'number' ? String(w).replace('.', ',') : w) + '" autocomplete="off" ' + (zus || '') + '></label></div>';
    const dez = 'inputmode="decimal"';
    d.innerHTML = feld('name', 'Name', m.name, 'list="nwMittelListe" maxlength="80"') +
      '<div class="zwei">' + feld('menge', 'Menge', m.menge, dez) + '<div><label>Einheit<select data-k="einheit">' + EINHEITEN.map(e => option(e, e, e === m.einheit)).join('') + '</select></label></div></div>' +
      '<label>Die Menge gilt<select data-k="je">' + option('ha', 'je Hektar', m.je !== 'gesamt') + option('gesamt', 'insgesamt', m.je === 'gesamt') + '</select></label>' +
      feld('zulassung', 'Zulassungsnummer', m.zulassung, 'maxlength="30"') + '<div class="zwei">' + feld('n', 'Gesamt-Stickstoff', m.n, dez) + feld('p', 'Phosphat', m.p, dez) + '</div>' +
      '<button type="button" class="klein" data-k="weg" style="margin-top:10px">' + ic('i-trash') + 'Mittel entfernen</button>';
    const q = k => d.querySelector('[data-k=' + k + ']');
    q('weg').onclick = () => d.remove();
    q('einheit').onchange = () => mittelFelder();
    // Bekanntes Mittel: gespeicherte Angaben ergänzen
    q('name').onchange = () => { const s = mittelStamm().find(x => x.name.toLowerCase() === q('name').value.trim().toLowerCase()); if (!s) return; q('einheit').value = s.einheit; for (const k of ['zulassung', 'n', 'p']) if (!q(k).value && s[k] !== null && s[k] !== undefined) q(k).value = String(s[k]).replace('.', ','); mittelFelder(); };
    $('nwMittel').append(d); mittelFelder();
  }
  function mittelFelder() {
    const g = $('nwArt').value;
    $('nwMittelBox').hidden = !['saat', 'duengung', 'psm', 'andere'].includes(g);
    for (const d of $('nwMittel').children) {
      const e = d.querySelector('[data-k=einheit]').value;
      d.querySelector('[data-f=zulassung]').hidden = g !== 'psm';
      for (const [k, t] of [['n', 'Gesamt-Stickstoff'], ['p', 'Phosphat']]) { d.querySelector('[data-f=' + k + ']').hidden = g !== 'duengung' || !JE[e]; d.querySelector('[data-f=' + k + '] span').textContent = t + ', ' + (JE[e] || ''); }
    }
  }
  const feldGewaehlt = () => feldListe().find(x => x.id === $('nwFeld').value) || null;
  const gewaehlteAufz = () => [...$('nwAufz').querySelectorAll('input:checked')].map(i => aufzeichnungen().find(a => a.e.id === i.value)).filter(Boolean);
  function aufzListe(vorwahl) {
    const x = feldGewaehlt(), l = x ? aufzeichnungen().filter(a => laenge(a.spur, x) > 20) : [];
    const behalten = alt && alt.grundlage === 'aufz';
    $('nwAufz').innerHTML = (behalten ? '<div class="klein-text">Gespeichert mit: ' + esc((alt.quellNamen || []).join(', ')) + '. Nur zum Ändern neu anhaken.</div>' : '') + l.map(a => '<label class="haken"><input type="checkbox" value="' + esc(a.e.id) + '"' + (vorwahl.includes(a.e.id) ? ' checked' : '') + '><span>' + esc(a.e.name) + (a.spur.von ? ' · ' + datumText(a.spur.von.slice(0, 10)) : '') + ' · ' + zahlFormat(laenge(a.spur, x) / 1000, 1) + ' km im Feld' + (a.spur.linie ? ' (nur Linie, ohne Gerätedaten)' : '') + '</span></label>').join('') + (!l.length && !behalten ? '<div class="klein-text">Für dieses Feld ist keine Aufzeichnung eingelesen. Den kompletten Ordner TASKDATA vom Terminal einlesen oder die Fläche selbst eintragen.</div>' : '');
    $('nwAufz').querySelectorAll('input').forEach(i => { i.onchange = () => ausAufzeichnung(true); });
  }
  // Angaben aus der Aufzeichnung vorschlagen; Eingetragenes bleibt
  let vorgeschlagen = {};
  function ausAufzeichnung(ueber) {
    const l = gewaehlteAufz(), setze = (id, v) => { if (v && (!$(id).value || (ueber && $(id).value === vorgeschlagen[id]))) { $(id).value = v; vorgeschlagen[id] = $(id).value; } };
    if (l.length) {
      const von = l.map(a => a.spur.von).filter(Boolean).sort()[0] || '', bis = l.map(a => a.spur.bis).filter(Boolean).sort().pop() || '', b = Math.max(...l.map(a => a.spur.breite || 0));
      setze('nwDatum', von.slice(0, 10)); setze('nwVon', von.slice(11, 16)); setze('nwBis', bis.slice(11, 16));
      const fz = o.fahrzeugGewaehlt(), breite = b || (fz ? fz.breite : 0);
      setze('nwBreite', breite ? String(breite).replace('.', ',') : '');
      setze('nwMaschine', l.map(a => a.spur.maschine).find(Boolean) || '');
      if (!$('nwArt').value) { const t = l.map(a => a.spur.auftrag + ' ' + a.spur.maschine).join(' '), g = ERKENNEN.find(([, re]) => re.test(t)); if (g) { $('nwArt').value = g[0]; mittelFelder(); } }
      $('nwBreiteText').textContent = (b ? 'Aus der Aufzeichnung.' : 'Die Aufzeichnung enthält keine Arbeitsbreite' + (breite ? ', Wert vom gewählten Fahrzeug.' : '. Bitte eintragen.')) + (l.some(a => !a.spur.schalter) ? ' Ob das Gerät ein- oder ausgeschaltet war, steht nicht darin: Die Fläche ist eine Schätzung.' : '') + (l.some(a => a.spur.teilbreiten) ? ' Einzeln abgeschaltete Teilbreiten werden nicht abgezogen, die Fläche ist dort etwas zu groß.' : '');
    } else $('nwBreiteText').textContent = '';
  }
  function grundlageZeigen() { const g = $('nwGrundlage').value; $('nwAufzBox').hidden = g !== 'aufz'; $('nwHaBox').hidden = g !== 'ha'; }
  function dialog(a, vor) {
    alt = a || null; vorgeschlagen = {};
    $('nwTitel').textContent = a ? 'Arbeitsgang bearbeiten' : 'Arbeitsgang eintragen';
    const felder = feldListe(), passend = a ? felder.find(x => x.id === a.feldId && zuFeld(a, x)) || felder.find(x => zuFeld(a, x)) : null;
    $('nwFeld').innerHTML = (a && !passend ? option('', a.feld + ' (gespeicherter Umriss)') : '') + o.feldOptionen(felder);
    $('nwFeld').value = a ? (passend ? passend.id : '') : vor ? vor.x.id : o.feldAktiv() || (felder[0] ? felder[0].id : '');
    $('nwArt').innerHTML = option('', 'Bitte wählen') + Object.entries(GANG).map(([k, t]) => option(k, t)).join('');
    const w = a || { gang: '', datum: '', von: '', bis: '', kultur: '', maschine: '', anwender: '', kunde: '', notiz: '', mittel: [], breite: null };
    $('nwArt').value = w.gang;
    for (const [id, k] of [['nwDatum', 'datum'], ['nwVon', 'von'], ['nwBis', 'bis'], ['nwKultur', 'kultur'], ['nwMaschine', 'maschine'], ['nwAnwender', 'anwender'], ['nwKunde', 'kunde'], ['nwNotiz', 'notiz']]) $(id).value = w[k] || '';
    $('nwBreite').value = w.breite ? String(w.breite).replace('.', ',') : ''; $('nwHa').value = a && a.haHand ? String(a.haHand).replace('.', ',') : '';
    $('nwBreiteText').textContent = '';
    $('nwMittel').innerHTML = ''; w.mittel.forEach(mittelZeile);
    $('nwMittelListe').innerHTML = mittelStamm().map(m => '<option value="' + esc(m.name) + '">').join('');
    const x = feldGewaehlt();
    $('nwGrundlage').value = a ? a.grundlage : vor || (x && aufzeichnungen().some(q => laenge(q.spur, x) > 100)) ? 'aufz' : 'ganz';
    if (!a && x) { const k = x.f.properties.kultur; if (k) { $('nwKultur').value = k; vorgeschlagen.nwKultur = $('nwKultur').value; } }
    if (!a && !vor) $('nwDatum').value = '';
    aufzListe(vor ? [vor.e.id] : []); if (vor) ausAufzeichnung();
    grundlageZeigen(); mittelFelder();
    $('nwFehler').textContent = ''; $('nwLoeschen').hidden = !a;
    $('nwDialog').showModal(); $('nwDialog').scrollTop = 0;
  }
  $('nwNeu').onclick = () => dialog(null);
  $('nwGrundlage').onchange = grundlageZeigen;
  $('nwArt').onchange = mittelFelder;
  $('nwFeld').onchange = () => { const x = feldGewaehlt(), k = x && x.f.properties.kultur; if (x && (!$('nwKultur').value || $('nwKultur').value === vorgeschlagen.nwKultur)) { $('nwKultur').value = k || ''; vorgeschlagen.nwKultur = $('nwKultur').value; } aufzListe(gewaehlteAufz().map(a => a.e.id)); };
  $('nwMittelNeu').onclick = () => mittelZeile({ name: '', menge: null, einheit: $('nwArt').value === 'psm' ? 'l' : 'kg', je: 'ha', zulassung: '', n: null, p: null });
  $('nwAbbrechen').onclick = () => $('nwDialog').close();
  $('nwForm').onsubmit = ev => {
    ev.preventDefault();
    const fehler = (id, t) => { $('nwFehler').textContent = t; const el = typeof id === 'string' ? $(id) : id; el.focus(); };
    const x = feldGewaehlt(), t = id => $(id).value.trim(), grundlage = $('nwGrundlage').value;
    if (!x && !alt) return fehler('nwFeld', 'Bitte ein Feld wählen.');
    if (!t('nwArt')) return fehler('nwArt', 'Bitte den Arbeitsgang wählen.');
    const a = Object.assign({}, alt || { id: neueId() }, { gang: t('nwArt'), datum: t('nwDatum'), von: t('nwVon'), bis: t('nwBis'), kultur: t('nwKultur'), maschine: t('nwMaschine'), anwender: t('nwAnwender'), kunde: t('nwKunde'), notiz: t('nwNotiz'), grundlage });
    if (x) Object.assign(a, { feld: x.name + (x.zusatz ? ' (' + x.zusatz + ')' : ''), feldId: x.id, schlagNr: x.f.properties.schlag_nr ?? '', grenze: grenzeVon(x), umriss: o.mitHindernissen(x.poly).map(r => r.map(c => [c[0], c[1]])) });
    if (grundlage === 'aufz') {
      const l = gewaehlteAufz(), breite = zahl($('nwBreite').value);
      if (!l.length && !(alt && alt.grundlage === 'aufz')) return fehler('nwGrundlage', 'Bitte eine Aufzeichnung anhaken oder die Fläche von Hand eintragen.');
      if (!(breite >= 0.5 && breite <= 100)) return fehler('nwBreite', 'Bitte die Arbeitsbreite eingeben (0,5 bis 100 m).');
      if (l.length) Object.assign(a, { quellen: l.map(q => q.e.id), quellNamen: l.map(q => q.e.name), abschnitte: l.flatMap(q => q.spur.abschnitte), breiteDatei: Math.max(...l.map(q => q.spur.breite || 0)), geschaetzt: l.some(q => !q.spur.schalter), teilbreiten: l.some(q => q.spur.teilbreiten) });
      a.breite = breite; a.fest = Math.abs(breite - (a.breiteDatei || 0)) > 0.001;
      delete a.haHand;
    } else {
      for (const k of ['quellen', 'quellNamen', 'abschnitte', 'breiteDatei', 'geschaetzt', 'teilbreiten', 'fest', 'haHand']) delete a[k];
      a.breite = null;
      if (grundlage === 'ha') { a.haHand = zahl($('nwHa').value); if (!(a.haHand > 0)) return fehler('nwHa', 'Bitte die bearbeiteten Hektar eingeben.'); }
    }
    a.mittel = [];
    if (!$('nwMittelBox').hidden) for (const d of $('nwMittel').children) {
      const q = k => d.querySelector('[data-k=' + k + ']'), m = { name: q('name').value.trim(), einheit: q('einheit').value, je: q('je').value, zulassung: a.gang === 'psm' ? q('zulassung').value.trim() : '' };
      for (const k of ['menge', 'n', 'p']) { const s = k !== 'menge' && a.gang !== 'duengung' ? '' : q(k).value.trim(); m[k] = zahl(s); if (s && !(m[k] >= 0)) return fehler(q(k), 'Bitte eine Zahl eingeben oder das Feld leer lassen.'); if (!s) m[k] = null; }
      if (m.name || m.menge !== null) a.mittel.push(m);
    }
    auswerten(a);
    if (grundlage === 'aufz' && !a.abschnitte.length) return fehler('nwFeld', 'Diese Aufzeichnung liegt nicht in dem gewählten Feld.');
    // Kennzahlen des Mittels für das nächste Mal merken
    for (const m of a.mittel) if (m.name) { const s = mittelStamm().find(y => y.name.toLowerCase() === m.name.toLowerCase()), neu = { name: m.name, einheit: m.einheit, zulassung: m.zulassung || (s && s.zulassung) || '', n: m.n ?? (s ? s.n : null), p: m.p ?? (s ? s.p : null) }; if (s) Object.assign(s, neu); else mittelStamm().push(neu); }
    if (alt) arbeiten().splice(arbeiten().indexOf(alt), 1, a); else arbeiten().push(a);
    geaendert(); $('nwDialog').close(); aufKarte(a);
    // Filter lösen, wenn der neue Eintrag sonst nicht zu sehen wäre
    zeigen(); if (!gefiltert().includes(a)) { $('nwJahr').value = $('nwGang').value = ''; zeigen(); }
    o.speichern();
  };
  $('nwLoeschen').onclick = () => { if (!alt || !confirm('Diesen Arbeitsgang löschen?')) return; arbeiten().splice(arbeiten().indexOf(alt), 1); geaendert(); $('nwDialog').close(); zeigen(); o.speichern(); };
  $('nwJahr').onchange = $('nwGang').onchange = zeigen;

  // ---------- Ausgeben ----------
  function csv(l) {
    const kopf = ['Feld', 'Schlagnummer', 'Grenze', 'Größe (ha)', 'Arbeitsgang', 'Datum', 'Beginn', 'Ende', 'Bearbeitet (ha)', 'Nicht bearbeitet (ha)', 'Mehrfach bearbeitet (ha)', 'Außerhalb der Grenze oder im Hindernis (ha)', 'Ermittelt', 'Arbeitsbreite (m)', 'Kultur', 'Mittel', 'Zulassungsnummer', 'Menge je ha', 'Menge gesamt', 'Einheit', 'Stickstoff gesamt (kg)', 'Phosphat gesamt (kg)', 'Maschine', 'Ausgeführt von', 'Kunde', 'Notiz'];
    const r = (z, n) => z === null || z === undefined ? '' : Math.round(z * 10 ** n) / 10 ** n, zeilen = [];
    for (const a of l) for (const m of a.mittel.length ? a.mittel : [null]) { // eine Zeile je Mittel
      const e = a.ergebnis, g = m ? gesamt(a, m) : null;
      zeilen.push([a.feld, a.schlagNr, a.grenze, r(e.soll, 4), GANG[a.gang], a.datum ? datumText(a.datum) : '', a.von, a.bis, r(e.fertig, 4), r(offenHa(a), 4), r(e.doppelt, 4), r(e.aussen, 4), artText(a), a.breite || '', a.kultur, m ? m.name : '', m ? m.zulassung : '', m && m.menge !== null ? (m.je === 'ha' ? m.menge : e.gefahren ? r(m.menge / e.gefahren, 3) : '') : '', r(g, 3), m ? m.einheit : '', m ? r(naehr(a, m, 'n'), 2) : '', m ? r(naehr(a, m, 'p'), 2) : '', a.maschine, a.anwender, a.kunde, a.notiz]);
    }
    // Text, der wie eine Formel beginnt, für Excel entschärfen
    const zelle = w => typeof w === 'number' ? String(w).replace('.', ',') : '"' + String(w ?? '').replace(/^([=+\-@])/, "'$1").replace(/"/g, '""') + '"';
    return '\ufeff' + [kopf, ...zeilen].map(z => z.map(zelle).join(';')).join('\r\n');
  }
  const heute = () => new Date().toISOString().slice(0, 10);
  $('nwCsv').onclick = () => { const l = gefiltert(); if (!l.length) return toast('Keine Arbeitsgänge in dieser Auswahl'); herunterladen(new Blob([csv(l)], { type: 'text/csv' }), 'nachweis-' + ($('nwJahr').value || heute()) + '.csv'); };
  $('nwAbschluss').onclick = () => {
    const j = $('nwJahr').value; if (!j) { $('nwJahr').focus(); return toast('Bitte zuerst oben ein Jahr wählen'); }
    const l = arbeiten().filter(a => (a.datum || '').slice(0, 4) === j);
    const paket = { format: 'feldforst', version: 1, exportiert: new Date().toISOString(), ebenen: [], fahrzeuge: [], arbeiten: l, mittel: mittelStamm() };
    herunterladen(ZIP.schreiben([{ name: 'nachweis-' + j + '.csv', daten: csv(l) }, { name: 'nachweis-' + j + '.json', daten: JSON.stringify(paket) }]), 'jahresabschluss-' + j + '.zip');
    toast(l.length + (l.length === 1 ? ' Arbeitsgang' : ' Arbeitsgänge') + ' aus ' + j + ' gesichert');
  };
  function druckHtml(l) {
    return nachFeld(l).map(g => {
      const a0 = g[g.length - 1];
      return '<section><h1>Flächennachweis: ' + esc(a0.feld) + '</h1><p>' + [a0.schlagNr !== '' && a0.schlagNr !== undefined ? 'Schlag ' + a0.schlagNr : '', 'Größe ' + ha(a0.ergebnis.soll), 'Grenze: ' + a0.grenze + (a0.grenze === 'FIONA' ? '' : ' (nicht die FIONA-Grenze)'), a0.kunde ? 'Kunde: ' + a0.kunde : ''].filter(Boolean).map(esc).join(' · ') + '</p>' +
        g.map(a => {
          const e = a.ergebnis, z = [['Bearbeitet', ha(e.fertig)], ['Nicht bearbeitet', ha(offenHa(a))], ['Mehrfach bearbeitet', e.doppelt === null ? 'nicht bekannt' : ha(e.doppelt)], ['Außerhalb der Grenze oder im Hindernis', e.aussen === null ? 'nicht bekannt' : ha(e.aussen)], ['Ermittelt', artText(a)], ['Zeit', [a.von, a.bis].filter(Boolean).join(' bis ')], ['Arbeitsbreite', a.breite ? zahlFormat(a.breite, 2) + ' m' : ''], ['Kultur', a.kultur], ['Mittel', a.mittel.map(m => mengeText(a, m)).join('\n')], ['Maschine und Gerät', a.maschine], ['Ausgeführt von', a.anwender], ['Notiz', a.notiz], ['Noch leer', fehlt(a).join(', ')]];
          const r = a.grundlage === 'ha' ? null : raster(a);
          return '<article><h2>' + esc(GANG[a.gang]) + ', ' + datumText(a.datum) + '</h2><table>' + z.filter(q => q[1]).map(([k, t]) => '<tr><th>' + k + '</th><td>' + esc(t).replace(/\n/g, '<br>') + '</td></tr>').join('') + '</table>' + (r ? '<img alt="Bearbeitete Fläche" src="' + NACHWEIS.bild(r, 900).toDataURL() + '"><div>' + legende() + ' · Norden ist oben</div>' : '') + '</article>';
        }).join('') + '<p>Erstellt am ' + datumText(heute()) + ' mit Feld &amp; Forst. Mengen gelten für die tatsächlich gefahrene Fläche samt Überlappung.' + (g.some(a => a.teilbreiten) ? ' Einzeln abgeschaltete Teilbreiten sind nicht abgezogen.' : '') + '</p></section>';
    }).join('');
  }
  $('nwDruck').onclick = async () => {
    const l = gefiltert(); if (!l.length) return toast('Keine Arbeitsgänge in dieser Auswahl');
    $('druck').innerHTML = druckHtml(l);
    await Promise.all([...$('druck').querySelectorAll('img')].map(i => i.decode().catch(() => {})));
    window.print();
  };

  // Aus einer Sicherung: ersetzen oder dazunehmen. Nur Einträge mit brauchbarem Umriss.
  function uebernehmen(j, dazu) {
    const ring = r => Array.isArray(r) && r.length > 3 && r.every(c => Array.isArray(c) && Number.isFinite(c[0]) && Number.isFinite(c[1])), text = v => typeof v === 'string' || typeof v === 'number' ? String(v) : '', nz = v => typeof v === 'number' && Number.isFinite(v) ? v : null;
    const gut = (Array.isArray(j.arbeiten) ? j.arbeiten : []).filter(a => a && typeof a.id === 'string' && GANG[a.gang] && Array.isArray(a.umriss) && a.umriss.length && a.umriss.every(ring)).map(a => {
      const n = Object.assign({}, a); for (const k of ['feld', 'feldId', 'schlagNr', 'grenze', 'datum', 'von', 'bis', 'kultur', 'maschine', 'anwender', 'kunde', 'notiz']) n[k] = text(a[k]);
      n.mittel = (Array.isArray(a.mittel) ? a.mittel : []).map(m => ({ name: text(m.name), einheit: EINHEITEN.includes(m.einheit) ? m.einheit : 'kg', je: m.je === 'gesamt' ? 'gesamt' : 'ha', zulassung: text(m.zulassung), menge: nz(m.menge), n: nz(m.n), p: nz(m.p) }));
      n.abschnitte = (Array.isArray(a.abschnitte) ? a.abschnitte : []).filter(s => s && Array.isArray(s.k) && s.k.length > 1); n.haHand = nz(a.haHand); n.breite = nz(a.breite);
      if (!['aufz', 'ganz', 'ha'].includes(n.grundlage)) n.grundlage = 'ganz';
      auswerten(n); return n;
    });
    const d = o.daten();
    if (dazu) { const da = new Set(arbeiten().map(a => a.id)); arbeiten().push(...gut.filter(a => !da.has(a.id))); } else d.arbeiten = gut;
    for (const m of Array.isArray(j.mittel) ? j.mittel : []) if (m && typeof m.name === 'string' && m.name && !mittelStamm().some(x => x.name.toLowerCase() === m.name.toLowerCase())) mittelStamm().push({ name: m.name, einheit: EINHEITEN.includes(m.einheit) ? m.einheit : 'kg', zulassung: text(m.zulassung), n: nz(m.n), p: nz(m.p) });
    if (gut.length) geaendert();
    ausblenden();
  }
  return { zeigen, arbeiten, uebernehmen, csv: () => csv(gefiltert()), druckHtml: () => druckHtml(gefiltert()), vorschlaege };
} };

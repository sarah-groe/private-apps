// Feld & Forst – Oberfläche, gemeinsames Datenformat, Speichern (IndexedDB), Export/Import.
(function () {
  const $ = id => document.getElementById(id);
  const FORMAT = 'feldforst';
  const FARBEN = ['#2f6b3a', '#b5651d', '#3f6fa0', '#8a6d1d', '#6b4a8a', '#1f7a72', '#9a3b2e', '#4f5d2f'];
  const GEMEINSAM = ['name', 'art', 'flaeche_ha', 'wert', 'einheit', 'groesse', 'kultur', 'datum', 'quelle'];
  const ARTEN = {
    schlag: ['Schlag', 'i-feld', 0], bestand: ['Waldbestand', 'i-baum', 3], teilflaeche: ['Teilfläche (Applikation)', 'i-tropfen', 2],
    flaeche: ['Fläche', 'i-feld', 0], messpunkt: ['Messpunkt', 'i-punkte', 1], stamm: ['Stamm', 'i-baum', 5], polter: ['Polter', 'i-polter', 5],
    punkt: ['Punkt', 'i-pin', 4], rueckegasse: ['Rückegasse', 'i-route', 5], fahrgasse: ['Fahrgasse', 'i-route', 4], weg: ['Weg', 'i-route', 1],
    spurlinie: ['Spurlinie', 'i-route', 4], spur: ['Spur (berechnet)', 'i-route', 4], wende: ['Wende (berechnet)', 'i-route', 4], linie: ['Linie', 'i-route', 4], hindernis: ['Hindernis', 'i-info', 1], vorgewende: ['Vorgewende', 'i-feld', 2],
  };
  const artInfo = a => ARTEN[a] || [a ? a[0].toUpperCase() + a.slice(1) : 'Objekt', 'i-info', 1];
  const ZIELE_KBS = {
    geojson: [4326, 25832, 25833], antrag: [25832, 25833], shape: [25832, 25833, 4326, 31467, 31468, 4647], isoxml: [4326], csv: [4326, 25832, 25833, 31467, 31468],
  };
  const KBS_EIN = ['auto', 4326, 25832, 25833, 4647, 5650, 31466, 31467, 31468, 31469, 3857];

  let daten = { format: FORMAT, version: 1, ebenen: [] };
  let NW = null; // Nachweis, wird unten gestartet
  let geladen = false, offen = null;
  const aufgeklappt = new Set(); // Gruppen in der Ebenenliste

  // ---------- Speichern (IndexedDB, sonst localStorage) ----------
  // Testmodus (tests.html lädt index.html?test): eigene Datenbank, der echte Arbeitsstand bleibt unberührt
  const TESTMODUS = new URLSearchParams(location.search).has('test');
  const DBNAME = TESTMODUS ? 'feldforst-test' : 'feldforst';
  // Kennung des Schutzes, mit dem ein Stand gespeichert ist ('' = ohne Passwort)
  const kennung = p => TRESOR.istVerschluesselt(p) ? p.salz : '';
  const DB = {
    db: null,
    async oeffnen() {
      if (!window.indexedDB) return null;
      return this.db || (this.db = await new Promise((ok, nein) => {
        const r = indexedDB.open(DBNAME, 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => ok(r.result); r.onerror = () => nein(r.error);
      }));
    },
    async holen(k) { const db = await this.oeffnen(); if (!db) return JSON.parse(localStorage.getItem(DBNAME + '-' + k) || 'null'); return new Promise((ok, nein) => { const r = db.transaction('kv').objectStore('kv').get(k); r.onsuccess = () => ok(r.result); r.onerror = () => nein(r.error); }); },
    // Schreibt nur, wenn der gespeicherte Stand noch denselben Schutz hat. So kann ein zweiter Tab
    // einen verschlüsselten Stand nie mit Klartext überschreiben.
    async setzen(k, v, erwartet) {
      const db = await this.oeffnen();
      const fremd = () => Object.assign(new Error('Der gespeicherte Stand wurde in einem anderen Tab geändert. Bitte die Seite neu laden.'), { fremd: true });
      if (!db) { if (kennung(await this.holen(k)) !== erwartet) throw fremd(); localStorage.setItem(DBNAME + '-' + k, JSON.stringify(v)); return; }
      return new Promise((ok, nein) => {
        const t = db.transaction('kv', 'readwrite'), st = t.objectStore('kv'), r = st.get(k);
        let fehler = null;
        r.onsuccess = () => { if (kennung(r.result) !== erwartet) { fehler = fremd(); t.abort(); } else st.put(v, k); };
        t.oncomplete = () => ok(); t.onabort = t.onerror = () => nein(fehler || t.error || new Error('Speichern abgebrochen'));
      });
    },
    async loeschen(k) { const db = await this.oeffnen(); if (!db) { localStorage.removeItem(DBNAME + '-' + k); return; } return new Promise((ok, nein) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').delete(k); t.oncomplete = () => ok(); t.onerror = () => nein(t.error); }); },
  };
  let gespeichertMit = '';    // Kennung des zuletzt geladenen/gespeicherten Stands
  let speicherTimer = null, kette = Promise.resolve();
  const stand = () => ({ format: FORMAT, version: 1, fahrzeuge: fahrzeuge(), fahrzeug: daten.fahrzeug || '', arbeiten: NW.arbeiten(), mittel: daten.mittel || [], gesichert: daten.gesichert || '', arbeitenStand: daten.arbeitenStand || '', ebenen: daten.ebenen.map(sauber) });
  // Nacheinander schreiben, damit ein älterer Stand nie einen neueren überholt
  function schreiben() {
    const lauf = kette.then(async () => { await DB.setzen('daten', stand(), gespeichertMit); gespeichertMit = ''; });
    kette = lauf.catch(() => {});
    return lauf;
  }
  function speicherFehler(e) { if (e.fremd) geladen = false; toast(e.fremd ? e.message : 'Speichern fehlgeschlagen: ' + e.message); }
  function speichern() {
    if (!geladen) return;
    clearTimeout(speicherTimer);
    speicherTimer = setTimeout(() => { speicherTimer = null; schreiben().catch(speicherFehler); }, 400);
  }
  function sofortSpeichern() { clearTimeout(speicherTimer); speicherTimer = null; return geladen ? schreiben() : Promise.resolve(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden && speicherTimer) sofortSpeichern().catch(speicherFehler); });
  const sauber = e => ({ id: e.id, name: e.name, quelle: e.quelle, format: e.format, art: e.art, farbe: e.farbe, sichtbar: e.sichtbar, ausgewaehlt: e.ausgewaehlt, farbeNach: e.farbeNach || '', spurVon: e.spurVon, refVon: e.refVon, spur: e.spur, features: e.features });

  // ---------- Hilfen ----------
  const zahlFormat = (z, nk = 2) => Number(z).toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: nk });
  const esc = s => String(s === null || s === undefined ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let toastTimer;
  function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('zeigen'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('zeigen'), 3500); }
  function herunterladen(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  const ic = (id, kl) => '<svg class="ic' + (kl ? ' ' + kl : '') + '" aria-hidden="true"><use href="#' + id + '"/></svg>';
  const neueId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  // ---------- Gemeinsames Datenformat ----------
  const KANDIDATEN = {
    name: /^(name|bezeichnung|bez|schlagname|schlag|feldname|field_?name|designation|titel|title|label|abteilung|bestand)$/i,
    wert: /^(wert|menge|sollmenge|rate|rx|target|target_?rate|value|amount|dosis|applikation|ertrag|yield|tgt_?rate)$/i,
    einheit: /^(einheit|unit|units|einh)$/i,
    kultur: /^(kultur|crop|frucht|fruchtart|nutzung|nutzungsart|baumart|species|hauptbaumart|sorte|variety)$/i,
    datum: /^(datum|date|time|zeit|zeitpunkt|timestamp|erstellt)$/i,
  };
  function flaecheHa(g) {
    if (!g || !/Polygon/.test(g.type)) return null;
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    let s = 0;
    for (const p of polys) p.forEach((r, i) => { if (r.length > 2) { const a = Math.abs(KBS.ringFlaeche(r, r[0][0])); s += i ? -a : a; } });
    return Math.round(s) / 10000; // ha mit 4 Stellen (auf 1 m² genau)
  }
  function normalisieren(e, quelleName) {
    const schl = new Set();
    for (const f of e.features) for (const k of Object.keys(f.properties || {})) schl.add(k);
    const passend = {};
    for (const [z, re] of Object.entries(KANDIDATEN)) {
      if (schl.has(z)) continue;
      const k = [...schl].find(s => re.test(s));
      if (k) passend[z] = k;
    }
    for (const f of e.features) {
      const p = f.properties || {};
      const n = {};
      for (const z of ['name', 'wert', 'einheit', 'kultur', 'datum']) {
        const v = p[z] !== undefined ? p[z] : passend[z] ? p[passend[z]] : undefined;
        if (v !== undefined && v !== null && v !== '') n[z] = z === 'wert' && typeof v === 'string' && !isNaN(LESEN.zahl(v)) ? LESEN.zahl(v) : v;
      }
      // FIONA-Export: Nutzcode in Klartext. Nur dort, weil andere Länder eigene Codes haben.
      if (n.kultur === undefined && p.nutz_code && (schl.has('geo_id') || schl.has('schlag_nr')) && NUTZCODE[+p.nutz_code]) n.kultur = NUTZCODE[+p.nutz_code];
      const g = f.geometry ? f.geometry.type : '';
      n.art = p.art || (/Polygon/.test(g) ? 'flaeche' : /Line/.test(g) ? 'linie' : 'punkt');
      const fl = flaecheHa(f.geometry);
      if (fl !== null) n.flaeche_ha = fl;
      if (p.groesse) n.groesse = p.groesse;
      n.quelle = p.quelle || quelleName || e.quelle || '';
      const rest = {};
      for (const [k, v] of Object.entries(p)) if (!(k in n) && !GEMEINSAM.includes(k)) rest[k] = v;
      const sortiert = {};
      for (const k of GEMEINSAM) if (n[k] !== undefined) sortiert[k] = n[k];
      f.properties = Object.assign(sortiert, rest);
    }
    e.art = e.features.some(f => f.properties.art === 'spurlinie') && !e.features.some(f => /Polygon/.test(f.geometry && f.geometry.type)) ? 'spurlinie' : haeufigsteArt(e);
    if (!e.farbeNach && e.features.some(f => typeof f.properties.wert === 'number') && ['teilflaeche', 'messpunkt', 'stamm'].includes(e.art)) e.farbeNach = 'wert';
    return e;
  }
  function haeufigsteArt(e) {
    const z = {};
    for (const f of e.features) z[f.properties.art] = (z[f.properties.art] || 0) + 1;
    return Object.entries(z).sort((a, b) => b[1] - a[1])[0]?.[0] || 'flaeche';
  }
  function statistik(features) {
    let fl = 0, flN = 0, li = 0, pu = 0, ha = 0;
    for (const f of features) {
      const t = f.geometry ? f.geometry.type : '';
      if (/Polygon/.test(t)) { flN++; ha += f.properties.flaeche_ha || 0; } else if (/Line/.test(t)) li++; else pu++;
    }
    const teile = [];
    if (flN) teile.push(zahlFormat(flN, 0) + (flN === 1 ? ' Fläche' : ' Flächen'));
    if (li) teile.push(zahlFormat(li, 0) + (li === 1 ? ' Linie' : ' Linien'));
    if (pu) teile.push(zahlFormat(pu, 0) + (pu === 1 ? ' Punkt' : ' Punkte'));
    return { text: teile.join(' · ') || 'leer', ha, flN };
  }

  // ---------- Karte ----------
  const karte = KARTE.erstellen($('kartenbox'), { onTipp: a => { zeigeInfo(a); feldAntippen(a); }, onFeld: id => feldZeigen(id) });
  function zeigeInfo(a) {
    const box = $('info');
    if (!a) { box.style.display = 'none'; return; }
    const p = a.feature.properties || {};
    box.innerHTML = '<div style="display:flex;align-items:center;gap:10px;margin-bottom:4px"><span class="kachel klein f-' + artInfo(p.art)[2] + '">' + ic(artInfo(p.art)[1]) + '</span><b style="flex:1">' + esc(p.name || artInfo(p.art)[0]) + '</b><button class="nur-ic" id="infoZu" aria-label="Schließen">' + ic('i-x') + '</button></div>' +
      '<div class="klein-text" style="margin-bottom:6px">Ebene: ' + esc(a.ebene.name) + '</div>' +
      (p.flaeche_ha !== undefined ? '<div class="ergebnis" style="margin:6px 0">' + zahlFormat(p.flaeche_ha, 4) + ' ha' + (p.wert !== undefined ? ' · ' + zahlFormat(p.wert, 3) + ' ' + esc(p.einheit || '') : '') + '</div>' : p.wert !== undefined ? '<div class="ergebnis" style="margin:6px 0">' + zahlFormat(p.wert, 3) + ' ' + esc(p.einheit || '') + '</div>' : '') +
      '<table>' + Object.entries(p).map(([k, v]) => '<tr><th>' + esc(k) + '</th><td>' + esc(typeof v === 'number' ? zahlFormat(v, 6) : v) + '</td></tr>').join('') + '</table>';
    box.style.display = 'block';
    $('infoZu').onclick = () => { box.style.display = 'none'; karte.auswaehlen(null); };
  }
  function legende() {
    const e = [...daten.ebenen].reverse().find(x => x.sichtbar && x.farbeNach && x._bereich);
    const box = $('legende');
    if (!e) { box.style.display = 'none'; return; }
    const st = [0, .25, .5, .75, 1].map(t => KARTE.rampe(t)).join(',');
    box.innerHTML = '<b>' + esc(e.name) + '</b>: ' + esc(e.farbeNach) + '<div class="verlauf" style="background:linear-gradient(90deg,' + st + ')"></div><div class="enden"><span>' + zahlFormat(e._bereich[0], 2) + '</span><span>' + zahlFormat(e._bereich[1], 2) + '</span></div>';
    box.style.display = 'block';
  }

  // ---------- Feld zeichnen, amtliche Flächen holen ----------
  const EIGENE = ['Gezeichnet', 'Amtlich'];
  const imRing = (p, r) => { let d = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) d = !d; return d; };
  // Hindernisse, die ganz im Feld liegen, werden für die Spuren zu Löchern
  function mitHindernissen(poly) {
    const neu = [...poly];
    for (const e of daten.ebenen) for (const f of e.features) {
      if (f.properties.art !== 'hindernis' || !f.geometry || !/Polygon/.test(f.geometry.type)) continue;
      for (const p of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) {
        const r = p[0];
        if (r.every(c => imRing(c, poly[0])) && !neu.slice(1).some(l => r.some(c => imRing(c, l)) || l.some(c => imRing(c, r)))) neu.push(r);
      }
    }
    return neu;
  }
  function schneidetSich(r) { // r ohne doppelten Endpunkt
    const n = r.length, o = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
    for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const a = r[i], b = r[i + 1], c = r[j], d = r[(j + 1) % n];
      if (o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b)) return true;
    }
    return false;
  }
  let wz = null, hgVorher = null, amtLauf = 0;
  const inM2 = ha => zahlFormat(Math.round(ha * 10000), 0) + ' m²';
  let ortLauf = 0;
  function wzOeffnen(art, titel) {
    if (!geladen) return false;
    if (wz) wzSchliessen();
    wz = { art };
    // Zum Erkennen der Grenzen das Luftbild zeigen, danach wieder den vorigen Hintergrund
    hgVorher = $('hintergrund').value; $('hintergrund').value = 'luftbild'; karte.hintergrund('luftbild');
    document.body.classList.add('werkzeug-an');
    $('werkzeug').hidden = false; $('wzTitel').textContent = titel;
    const amt = art === 'amt';
    $('wzOrtBox').hidden = art === 'hindernis'; $('wzTreffer').innerHTML = ''; $('wzOrt').value = ''; $('wzOrtSuchen').disabled = false; ortLauf++; ortText();
    $('wzAmt').hidden = $('wzSuchen').hidden = !amt; $('wzZeichnen').hidden = $('wzZurueck').hidden = amt;
    $('info').style.display = 'none';
    $('kartenKarte').scrollIntoView({ block: 'start' });
    return true;
  }
  function wzSchliessen() {
    if (!wz) return;
    wz = null; amtLauf++;
    document.body.classList.remove('werkzeug-an');
    karte.werkzeugEnde(); $('werkzeug').hidden = true;
    if ($('hintergrund').value === 'luftbild') { $('hintergrund').value = hgVorher; karte.hintergrund(hgVorher); }
    quellenZeigen(); anzeigen();
  }
  function quellenZeigen() {
    karte.zusatzQuelle([...new Set([...daten.ebenen.filter(e => e.format === 'Amtlich' && e.sichtbar).map(e => /^LGL/.test(e.quelle) ? 'LGL-BW' : 'MLR'), ...(wz && wz.art === 'amt' ? [$('wzQuelle').value === 'fiona' ? 'MLR' : 'LGL-BW'] : [])])].map(q => q + ', dl-de/by-2-0').join(' · '));
  }
  function zeichnenStart(art, vorhanden) {
    const hin = art === 'hindernis';
    if (!wzOeffnen(art, vorhanden ? 'Umriss ändern' : hin ? 'Hindernis zeichnen' : 'Feld zeichnen')) return;
    wz.ebene = vorhanden || null;
    $('wzNameLabel').textContent = hin ? 'Bezeichnung' : 'Name des Felds';
    $('wzName').placeholder = hin ? 'z. B. Strommast' : 'z. B. Hinterm Haus';
    $('wzName').value = vorhanden ? vorhanden.name : '';
    karte.zeichnen(vorhanden ? vorhanden.features[0].geometry.coordinates[0].slice(0, -1) : [], zeichnenText);
    if (vorhanden) karte.zeigeAlles(vorhanden);
    zeichnenText();
  }
  function zeichnenText() {
    const r = karte.ecken();
    $('wzText').textContent = !r.length ? 'Karte an die richtige Stelle schieben und heranzoomen, dann die Ecken der Reihe nach antippen.'
      : r.length < 3 ? r.length + (r.length === 1 ? ' Ecke' : ' Ecken') + ' gesetzt, mindestens 3 sind nötig.'
      : r.length + ' Ecken · ' + (flaecheHa({ type: 'Polygon', coordinates: [[...r, r[0]]] }) >= 0.1 ? zahlFormat(flaecheHa({ type: 'Polygon', coordinates: [[...r, r[0]]] }), 2) + ' ha' : inM2(flaecheHa({ type: 'Polygon', coordinates: [[...r, r[0]]] }))) + '. Ecken lassen sich ziehen, die kleinen Punkte dazwischen auch.';
    $('wzZurueck').disabled = !r.length; $('wzFertig').disabled = r.length < 3; $('wzFertig').textContent = 'Fertig';
  }
  function zeichnenFertig() {
    const r = karte.ecken(), hin = wz.art === 'hindernis';
    if (r.length < 3) return;
    if (schneidetSich(r)) { toast('Der Umriss überschneidet sich. Bitte die Ecken zurechtziehen.'); return; }
    const ring = [...r, r[0]], imFeld = spurFelder().some(x => r.every(c => imRing(c, x.poly[0])));
    const zahl = daten.ebenen.filter(e => e.format === 'Gezeichnet' && (e.art === 'hindernis') === hin).length + 1;
    const name = $('wzName').value.trim() || (hin ? 'Hindernis ' : 'Feld ') + zahl;
    let e = wz.ebene && daten.ebenen.includes(wz.ebene) ? wz.ebene : null;
    if (e) { e.name = name; e.features = [{ type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring] }, properties: Object.assign({}, e.features[0].properties, { name }) }]; normalisieren(e, e.quelle); }
    else { e = eigeneEbene(name, 'Gezeichnet', 'Auf der Karte gezeichnet', ring && [ring], { art: hin ? 'hindernis' : 'schlag' }); if (hin) e.farbe = '#9a3b2e'; daten.ebenen.push(e); }
    wzSchliessen(); aktualisieren();
    if (hin) toast(imFeld ? 'Hindernis gespeichert. Die Spuren bitte neu berechnen.' : 'Hindernis gespeichert. Es liegt nicht ganz in einem Feld und zählt deshalb nicht für die Spuren.');
    else { ansichtWaehlen([e]); $('weiter').hidden = false; toast('Feld gespeichert'); }
  }
  function eigeneEbene(name, format, quelle, koord, eig) {
    const e = { id: neueId(), name, quelle, format, farbe: FARBEN[daten.ebenen.length % FARBEN.length], sichtbar: true, ausgewaehlt: true, features: [{ type: 'Feature', geometry: { type: 'Polygon', coordinates: koord }, properties: Object.assign({ name }, eig) }] };
    return normalisieren(e, quelle);
  }
  // Amtliche Flächen: Ausschnitt abfragen, antippen, übernehmen
  $('wzQuelle').innerHTML = Object.entries(AMT.QUELLEN).map(([k, q]) => option(k, q.name)).join('');
  $('wzJahr').innerHTML = AMT.QUELLEN.fiona.jahre.map(j => option(j, j)).join('');
  function amtStart() {
    if (!wzOeffnen('amt', 'Amtliche Fläche holen')) return;
    karte.waehlen([], amtText); amtText();
    $('wzText').textContent = 'Postleitzahl oder Ort eingeben. Oder die Karte selbst an dein Feld schieben, heranzoomen und „Hier suchen“ tippen.';
  }
  function amtText() {
    const g = karte.gewaehlt();
    $('wzJahrBox').hidden = $('wzQuelle').value !== 'fiona';
    $('wzFertig').disabled = !g.length; $('wzFertig').textContent = g.length ? g.length + ' übernehmen' : 'Übernehmen';
    if (g.length) $('wzText').textContent = g.length + (g.length === 1 ? ' Fläche' : ' Flächen') + ' gewählt: ' + zahlFormat(g.reduce((s, f) => s + flaecheHa(f.geometry), 0), 2) + ' ha (' + [...new Set(g.map(f => f.properties.kurz))].slice(0, 4).join(', ') + ')';
    else if (wz && wz.anzahl) $('wzText').textContent = wz.anzahl + (wz.mehr ? ' Flächen, es gibt noch mehr. Näher heranzoomen, wenn deine fehlt.' : ' Flächen gefunden.') + ' Deine Fläche antippen, mehrere sind möglich.';
  }
  // ---------- Ort suchen ----------
  function ortText() { $('wzOrt').placeholder = wz && wz.art === 'amt' && $('wzQuelle').value === 'flurstueck' ? 'z. B. 72636 oder Musterdorf 123/4' : 'z. B. 72636 oder Ort, Straße'; }
  // Karte auf einen Punkt oder Umriss stellen, aber nie weiter weg, als der Dienst des Landes abfragen lässt
  function ortZeigen(o) {
    $('wzTreffer').innerHTML = '';
    const amt = wz.art === 'amt', max = amt ? AMT.QUELLEN[$('wzQuelle').value].maxSeite : 3000;
    if (o.box) karte.zeigeBox(o.box); else { const [x, y] = o.mitte, h = max / 4, dx = h / (111320 * Math.cos(y * Math.PI / 180)), dy = h / 111320; karte.zeigeBox([x - dx, y - dy, x + dx, y + dy]); }
    if (o.box) karte.zoom(0.4);
    const b = karte.ausschnittGrad(), seite = Math.max((b[2] - b[0]) * 111320 * Math.cos(b[1] * Math.PI / 180), (b[3] - b[1]) * 111320);
    if (seite > max * 0.93) karte.zoom(seite / (max * 0.93));
    if (amt) amtSuchen(o.flurstueck ? f => f.properties.flurstueck === o.flurstueck && f.properties.gemarkung === o.gemarkung : null);
    else $('wzText').textContent = 'Karte steht bei: ' + o.name.split(', ').slice(0, 2).join(', ') + '. An dein Feld schieben, heranzoomen und die Ecken der Reihe nach antippen.';
  }
  async function ortSuchen() {
    const text = $('wzOrt').value.trim(), lauf = ++ortLauf, offen = wz;
    if (text.length < 2) { $('wzText').textContent = 'Bitte Postleitzahl oder Ort eingeben.'; $('wzOrt').focus(); return; }
    const amt = wz.art === 'amt', weg = () => lauf !== ortLauf || wz !== offen;
    $('wzOrtSuchen').disabled = true; $('wzTreffer').innerHTML = ''; $('wzText').textContent = 'Ort wird gesucht …';
    try {
      let l = [];
      if (amt && $('wzQuelle').value === 'flurstueck') l = await AMT.flurstueckSuchen(text).catch(() => []);
      if (!l.length) l = await AMT.ortSuchen(text);
      if (weg()) return;
      if (amt) { const bw = l.filter(o => o.box || /Baden-Württemberg/.test(o.name)); if (l.length && !bw.length) { $('wzText').textContent = 'Dieser Ort liegt nicht in Baden-Württemberg. Dort gibt es hier keine amtlichen Flächen, du kannst das Feld aber zeichnen.'; return; } l = bw; }
      if (!l.length) $('wzText').textContent = 'Nichts gefunden. Bitte die Schreibweise prüfen oder nur die Postleitzahl eingeben.';
      else if (l.length === 1) ortZeigen(l[0]);
      else {
        $('wzText').textContent = 'Mehrere Treffer, bitte auswählen:';
        for (const o of l) { const b = document.createElement('button'); b.className = 'seite klein'; b.textContent = o.name; b.onclick = () => ortZeigen(o); $('wzTreffer').append(b); }
      }
    } catch (e) { if (!weg()) $('wzText').textContent = 'Die Ortssuche antwortet gerade nicht. Karte bitte von Hand verschieben (' + e.message + ').'; }
    finally { if (lauf === ortLauf) $('wzOrtSuchen').disabled = false; }
  }
  $('wzOrtSuchen').onclick = ortSuchen;
  $('wzOrt').onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); if (!$('wzOrtSuchen').disabled) ortSuchen(); } };

  async function amtSuchen(vorwahl) {
    const lauf = ++amtLauf, art = $('wzQuelle').value, jahr = +$('wzJahr').value;
    $('wzSuchen').disabled = true; $('wzText').textContent = 'Wird gesucht …';
    try {
      const { features, mehr } = await AMT.laden(art, jahr, karte.ausschnittGrad());
      if (lauf !== amtLauf || !wz) return;
      Object.assign(wz, { quelle: art, jahr, anzahl: features.length, mehr });
      karte.waehlen(features, amtText, vorwahl ? features.map((f, i) => vorwahl(f) ? i : -1).filter(i => i >= 0) : []); quellenZeigen(); amtText();
      if (!features.length) $('wzText').textContent = 'Hier gibt es keine Flächen in dieser Quelle. ' + (art === 'fiona' ? 'Anderes Jahr oder Flurstücke probieren.' : 'Der Dienst deckt nur Baden-Württemberg ab.');
    } catch (e) { if (lauf === amtLauf && wz) $('wzText').textContent = e.message; }
    finally { $('wzSuchen').disabled = false; }
  }
  function amtFertig() {
    const g = karte.gewaehlt(), q = AMT.QUELLEN[wz.quelle], quelle = q.quelle(wz.jahr, new Date().getFullYear());
    if (!g.length) return;
    const vorhanden = daten.ebenen.map(e => e.name), neu = [];
    for (const f of g) {
      const p = Object.assign({}, f.properties), kurz = p.kurz; delete p.kurz;
      let name = kurz, n = 2; while (vorhanden.includes(name)) name = kurz + ' ' + n++;
      vorhanden.push(name);
      const e = eigeneEbene(name, 'Amtlich', quelle, f.geometry.coordinates, Object.assign({ art: 'schlag' }, p));
      daten.ebenen.push(e); neu.push(e);
    }
    wzSchliessen(); aktualisieren(); ansichtWaehlen(neu); $('weiter').hidden = false;
    toast(neu.length === 1 ? 'Fläche übernommen. Den Namen änderst du unter „Ebenen“ mit dem Stift.' : neu.length + ' Flächen übernommen. Namen änderst du unter „Ebenen“ mit dem Stift.');
  }
  document.querySelectorAll('[data-wz]').forEach(b => { b.onclick = () => b.dataset.wz === 'amt' ? amtStart() : zeichnenStart(b.dataset.wz); });
  $('wzAbbrechen').onclick = wzSchliessen;
  $('wzZurueck').onclick = () => karte.eckeZurueck();
  $('wzSuchen').onclick = () => amtSuchen();
  $('wzQuelle').onchange = $('wzJahr').onchange = () => { amtLauf++; $('wzSuchen').disabled = false; wz.anzahl = 0; karte.waehlen([], amtText); amtText(); ortText(); $('wzText').textContent = '„Hier suchen“ tippen.'; };
  $('wzFertig').onclick = () => wz && (wz.art === 'amt' ? amtFertig() : zeichnenFertig());
  $('standort').onclick = () => {
    if (!navigator.geolocation) { toast('Dieser Browser kennt keinen Standort'); return; }
    navigator.geolocation.getCurrentPosition(p => { const { longitude: x, latitude: y } = p.coords; karte.zeigeBox([x - .002, y - .0012, x + .002, y + .0012]); }, () => toast('Standort nicht verfügbar. Bitte im Browser erlauben.'), { enableHighAccuracy: true, timeout: 10000 });
  };

  // ---------- Mehrere Felder zusammen berechnen ----------
  const nichtMit = new Set(); // abgewählte Felder
  const linienVonFeld = feld => spurLinien().filter(x => { const z = feldZurLinie(x); return z && feld.ids.some(id => id.startsWith(z.e.id + '/' + z.e.features.indexOf(z.f) + '/')); });
  function umfangAnzeigen(felder) {
    $('umfangBox').hidden = felder.length < 2;
    const mehrere = felder.length > 1 && $('umfang').value === 'mehrere';
    $('mehrereBox').hidden = !mehrere;
    if (!mehrere) return false;
    $('spurRechnen').hidden = $('seitenBox').hidden = $('spurRefBox').hidden = $('spurErgebnis').hidden = true;
    $('mehrereListe').innerHTML = '';
    for (const [g, fs] of feldGruppen(felder)) {
      let kopf = null;
      const stand = () => { if (!kopf) return; const n = fs.filter(x => !nichtMit.has(x.id)).length; kopf.checked = n === fs.length; kopf.indeterminate = n > 0 && n < fs.length; };
      if (g) {
        const li = document.createElement('li');
        li.className = 'gruppe';
        li.innerHTML = '<label><input type="checkbox"><span>' + esc(g) + '</span>' + fs.length + (fs.length === 1 ? ' Feld' : ' Felder') + '</label>';
        kopf = li.querySelector('input');
        kopf.onchange = () => { fs.forEach(x => kopf.checked ? nichtMit.delete(x.id) : nichtMit.add(x.id)); umfangAnzeigen(felder); };
        $('mehrereListe').append(li);
      }
      for (const x of fs) {
        const li = document.createElement('li');
        li.innerHTML = '<label><input type="checkbox"' + (nichtMit.has(x.id) ? '' : ' checked') + '><span>' + esc(x.name + (x.zusatz ? ' (' + x.zusatz + ')' : '')) + '</span>' + zahlFormat(x.ha, 2) + ' ha</label>';
        li.querySelector('input').onchange = ev => { if (ev.target.checked) nichtMit.delete(x.id); else nichtMit.add(x.id); stand(); mehrereKnopf(felder); };
        $('mehrereListe').append(li);
      }
      stand();
    }
    mehrereKnopf(felder);
    return true;
  }
  function mehrereKnopf(felder) {
    const w = felder.filter(x => !nichtMit.has(x.id));
    $('mehrereRechnen').disabled = !w.length;
    $('mehrereRechnen').lastChild.textContent = w.length + (w.length === 1 ? ' Feld' : ' Felder') + ' berechnen (' + zahlFormat(w.reduce((s, x) => s + (x.f.properties.flaeche_ha || 0), 0), 2) + ' ha)';
    $('mehrereAlle').textContent = w.length === felder.length ? 'Keine auswählen' : 'Alle auswählen';
  }
  $('umfang').onchange = () => { $('mehrereErgebnis').innerHTML = ''; spurenAnzeigen(); };
  $('mehrereAlle').onclick = () => { const l = feldListe(), alle = l.every(x => !nichtMit.has(x.id)); l.forEach(x => alle ? nichtMit.add(x.id) : nichtMit.delete(x.id)); umfangAnzeigen(l); };
  $('mehrereRechnen').onclick = async () => {
    const breite = spurBreite(), o = breite && spurEingaben();
    if (!o) return;
    const liste = feldListe().filter(x => !nichtMit.has(x.id)), art = $('mehrereArt').value, zeilen = [], aus = $('mehrereErgebnis');
    const km = l => l.reduce((s, x) => s + x.laenge, 0) / 1000;
    $('mehrereRechnen').disabled = true;
    for (const [i, feld] of liste.entries()) {
      aus.textContent = 'Feld ' + (i + 1) + ' von ' + liste.length + ' wird berechnet: ' + feld.name;
      await new Promise(r => setTimeout(r, 20));
      try {
        let ref = art === 'behalten' ? linienVonFeld(feld).pop() : null;
        if (!ref) {
          const s = seitenVergleich(feld.poly, breite, o);
          if (!s.length) throw new Error('keine passende Feldseite');
          const alt = linienVonFeld(feld).map(x => x.id); // Spuren anderer Linien in diesem Feld ersetzen
          daten.ebenen = daten.ebenen.filter(e => !alt.includes(e.spurVon));
          const id = linieAnlegen(feld, (art === 'wenden' ? [...s].sort((a, b) => a.n - b.n || a.km - b.km) : s)[0].s, breite);
          ref = spurLinien().find(x => x.id === id);
        }
        const p = spurenAnlegen(ref, feld, breite, o);
        if (!p) throw new Error('keine Spur trifft das Feld');
        zeilen.push({ name: feld.name, ha: feld.f.properties.flaeche_ha || 0, wenden: p.wenden.length, km: km(p.spuren) + km(p.vorgewende) + km(p.wenden), aussen: p.ausserhalb || 0 });
      } catch (e) { zeilen.push({ name: feld.name, fehler: e.message }); }
    }
    feldMerken(''); aktualisieren();
    const gut = zeilen.filter(z => !z.fehler), summe = k => gut.reduce((s, z) => s + z[k], 0), aussen = summe('aussen');
    const zelle = z => '<tr><td>' + esc(z.name) + '</td>' + (z.fehler ? '<td colspan="3">' + esc('Nicht berechnet: ' + z.fehler) + '</td>' : '<td>' + zahlFormat(z.ha, 2) + '</td><td>' + z.wenden + '</td><td>' + zahlFormat(z.km, 2) + '</td>') + '</tr>';
    aus.innerHTML = '<div class="ergebnis">' + esc(gut.length + (gut.length === 1 ? ' Feld' : ' Felder') + ' berechnet: ' + zahlFormat(summe('ha'), 2) + ' ha · ' + (o.mitWenden ? summe('wenden') + ' Wenden · ' : '') + zahlFormat(summe('km'), 2) + ' km') + '</div>' +
      '<table><tr><th>Feld</th><th>ha</th><th>Wenden</th><th>km</th></tr>' + zeilen.map(zelle).join('') + '</table>' + (aussen ? '<div class="klein-text">' + aussen + (aussen === 1 ? ' Wende ragt' : ' Wenden ragen') + ' über eine Feldgrenze.</div>' : '');
    $('feldAnsicht').value = 'alle'; ansichtFiltern(feldListe());
    karte.zeigeBoxen(liste.map(x => x.box));
  };

  // ---------- Mehrere Felder ----------
  // „Nur dieses anzeigen“: das aktive Feld mit seinen Linien, Spuren und Hindernissen
  function ansichtFiltern(l) {
    const a = l.find(x => x.id === feldAktiv);
    $('feldAnsicht').disabled = !a;
    if (!a || $('feldAnsicht').value !== 'eins') { karte.nurZeigen(null); return; }
    const s = new Set(), refs = new Set(linienVonFeld(a).map(x => x.id));
    for (const x of spurFelder()) if (a.ids.includes(x.id)) s.add(x.f);
    const imKasten = c => c[0] >= a.box[0] - 1e-4 && c[0] <= a.box[2] + 1e-4 && c[1] >= a.box[1] - 1e-4 && c[1] <= a.box[3] + 1e-4;
    for (const e of daten.ebenen) e.features.forEach((f, i) => {
      if (e.spurVon) { if (refs.has(e.spurVon)) s.add(f); return; }
      if (f.properties.art === 'spurlinie') { if (refs.has(e.id + '/' + i)) s.add(f); return; }
      if (e.refVon) { if (a.ids.includes(e.refVon)) s.add(f); return; }
      if (istFeld(f) || !f.geometry) return;
      let c = f.geometry.coordinates; while (c && Array.isArray(c[0])) c = c[0];
      if (c && imKasten(c)) s.add(f);
    });
    karte.nurZeigen(s);
  }
  $('feldAnsicht').onchange = () => ansichtFiltern(feldListe());
  // Aktives Feld ('' = alle). Gleiche Flächen aus mehreren Dateien (z. B. Antrag und Schlepper) zählen als ein Feld.
  let feldAktiv = '';
  const FELD_KEY = DBNAME + '-feld';
  // Gruppieren und Sortieren der Felder in allen Auswahlen
  const ORDNUNG_KEY = DBNAME + '-ordnung', ordnung = { gruppe: 'kultur', sortierung: 'reihe' };
  try { const o = JSON.parse(localStorage.getItem(ORDNUNG_KEY) || '{}'); for (const k of ['gruppe', 'sortierung']) if (typeof o[k] === 'string') ordnung[k] = o[k]; } catch { /* egal */ }
  const nachName = (a, b) => a.localeCompare(b, 'de', { numeric: true });
  const SORTIEREN = { reihe: () => 0, name: (a, b) => nachName(a.name, b.name), gross: (a, b) => b.ha - a.ha, klein: (a, b) => a.ha - b.ha };
  const feldText = x => x.name + (x.zusatz ? ' (' + x.zusatz + ')' : '') + ' · ' + zahlFormat(x.ha, 2) + ' ha';
  function feldGruppe(x, codes) {
    const p = x.f.properties, code = p.nutz_code !== undefined && p.nutz_code !== '' ? String(p.nutz_code) : '';
    if (ordnung.gruppe === 'kultur') return String(p.kultur || codes.get(code) || (code ? 'Nutzcode ' + code : 'Ohne Kultur'));
    if (ordnung.gruppe === 'quelle') return x.e.format === 'Amtlich' ? (/^LGL/.test(x.e.quelle) ? 'Flurstücke vom Amt' : 'FIONA vom Amt') : x.e.format === 'Gezeichnet' ? 'Selbst gezeichnet' : String(p.quelle || x.e.quelle || x.e.name);
    if (ordnung.gruppe === 'stand') return linienVonFeld(x).some(r => daten.ebenen.some(e => e.spurVon === r.id)) ? 'Spuren berechnet' : 'Noch nicht berechnet';
    return '';
  }
  function feldOrdnen(l) {
    const codes = new Map(), namen = {};
    for (const x of l) {
      const p = x.f.properties; x.ha = p.flaeche_ha || 0;
      if (p.nutz_code && p.kultur) codes.set(String(p.nutz_code), p.kultur);
      (namen[x.name] = namen[x.name] || []).push(x);
    }
    // gleiche Namen unterscheidbar machen: Schlagnummer, sonst durchzählen
    for (const g of Object.values(namen)) if (g.length > 1) { const nr = g.map(x => x.f.properties.schlag_nr), klar = nr.every(Boolean) && new Set(nr.map(String)).size === g.length; g.forEach((x, i) => { x.zusatz = klar ? 'Schlag ' + nr[i] : String(i + 1); }); }
    for (const x of l) x.gruppe = feldGruppe(x, codes);
    const rang = g => /^(Ohne Kultur|Nutzcode )/.test(g) ? 1 : 0, sort = SORTIEREN[ordnung.sortierung] || SORTIEREN.reihe;
    return l.map((x, i) => [x, i]).sort(([a, i], [b, j]) => rang(a.gruppe) - rang(b.gruppe) || nachName(a.gruppe, b.gruppe) || sort(a, b) || i - j).map(x => x[0]);
  }
  // [[Gruppenname, Felder]]; bei nur einer Gruppe ohne Namen
  function feldGruppen(l) {
    const m = new Map(); for (const x of l) { if (!m.has(x.gruppe)) m.set(x.gruppe, []); m.get(x.gruppe).push(x); }
    return m.size > 1 ? [...m] : [['', l]];
  }
  const feldOptionen = l => feldGruppen(l).map(([g, fs]) => { const o = fs.map(x => option(x.id, feldText(x))).join(''); return g ? '<optgroup label="' + esc(g + ' (' + fs.length + ')') + '">' + o + '</optgroup>' : o; }).join('');
  function ordnungAnzeigen() { $('gruppieren').value = ordnung.gruppe; $('sortieren').value = ordnung.sortierung; }
  $('gruppieren').onchange = $('sortieren').onchange = () => {
    ordnung.gruppe = $('gruppieren').value; ordnung.sortierung = $('sortieren').value;
    try { localStorage.setItem(ORDNUNG_KEY, JSON.stringify(ordnung)); } catch { /* nur Bequemlichkeit */ }
    spurenAnzeigen(); anzeigen();
  };
  $('ordnen').onclick = () => { const zu = !$('ordnungBox').hidden; $('ordnungBox').hidden = zu; $('ordnen').setAttribute('aria-expanded', !zu); };
  ordnungAnzeigen();
  function feldListe() {
    const l = [];
    for (const x of spurFelder()) {
      const lon = x.poly[0].map(c => c[0]), lat = x.poly[0].map(c => c[1]);
      const box = [lon.reduce((a, b) => Math.min(a, b)), lat.reduce((a, b) => Math.min(a, b)), lon.reduce((a, b) => Math.max(a, b)), lat.reduce((a, b) => Math.max(a, b))];
      const gleich = l.find(y => box.every((v, i) => Math.abs(v - y.box[i]) < 0.0001));
      if (gleich) { gleich.ebenen.push(x.e); gleich.ids.push(x.id); gleich.varianten.push(x); }
      else l.push(Object.assign(x, { box, varianten: [x], ebenen: [x.e], ids: [x.id], name: String(x.f.properties.name || 'Feld') }));
    }
    return feldOrdnen(l);
  }
  function felderAnzeigen() {
    const l = feldListe(), a = l.find(x => x.ids.includes(feldAktiv));
    feldAktiv = a && l.length > 1 ? a.id : '';
    $('feldWahlBox').hidden = l.length < 2;
    $('feldWahl').innerHTML = option('', 'Alle ' + l.length + ' Felder') + feldOptionen(l);
    $('feldWahl').value = feldAktiv;
    ansichtFiltern(l);
    if (NW) NW.zeigen();
    karte.setzeFelder(l.length > 1 ? l.filter(x => x.ebenen.some(e => e.sichtbar)) : []);
    return l;
  }
  function feldMerken(id) { feldAktiv = id; try { localStorage.setItem(FELD_KEY, id); } catch { /* nur Bequemlichkeit */ } }
  // Feld auswählen und heranholen; ohne ID alle Felder zeigen
  function feldZeigen(id) {
    feldMerken(id || '');
    spurenAnzeigen();
    const x = feldListe().find(y => y.id === feldAktiv);
    if (x) karte.zeigeBox(x.box); else karte.zeigeAlles();
  }
  // Angetipptes Feld wird das aktive, der Ausschnitt bleibt
  function feldAntippen(a) {
    if (!a) return;
    const x = feldListe().find(y => y.ebenen.includes(a.ebene) && spurFelder().some(z => z.f === a.feature && y.ids.includes(z.id)));
    if (x && x.id !== feldAktiv) { feldMerken(x.id); spurenAnzeigen(); }
  }
  // Nach dem Einlesen oder Öffnen: alle Felder zeigen, wenn sie dabei erkennbar bleiben, sonst das erste
  function ansichtWaehlen(neue) {
    const l = feldListe(), k = neue ? l.filter(x => x.ebenen.some(e => neue.includes(e))) : l;
    if (!k.length || l.length < 2) { feldMerken(''); spurenAnzeigen(); karte.zeigeAlles(neue && l.length > 1 ? neue : undefined); }
    else feldZeigen(k.length === 1 || !karte.passtAlles(l.map(x => x.box)) ? k[0].id : '');
  }
  $('feldWahl').onchange = ev => feldZeigen(ev.target.value);
  const feldSchritt = d => { const l = feldListe(), i = l.findIndex(x => x.id === feldAktiv); feldZeigen(l[i < 0 ? (d > 0 ? 0 : l.length - 1) : (i + d + l.length) % l.length].id); };
  $('feldZurueck').onclick = () => feldSchritt(-1);
  $('feldWeiter').onclick = () => feldSchritt(1);

  // ---------- Reiter ----------
  const REITER = [...document.querySelectorAll('[data-reiter]')], REITER_KEY = DBNAME + '-reiter';
  function reiterZeigen(k, merken) {
    if (!REITER.some(b => b.dataset.reiter === k)) k = 'einlesen';
    for (const b of REITER) { const an = b.dataset.reiter === k; b.setAttribute('aria-selected', an); b.tabIndex = an ? 0 : -1; }
    document.querySelectorAll('[data-bereich]').forEach(x => { x.hidden = x.dataset.bereich !== k; });
    if (!merken) return;
    try { localStorage.setItem(REITER_KEY, k); } catch { /* nur Bequemlichkeit */ }
    const box = $('bereiche');
    box.scrollTop = 0;
    // Handy: den Anfang des Bereichs ins Bild holen, wenn er verdeckt ist
    const oben = box.getBoundingClientRect().top;
    if (innerWidth < 900 && (oben < 0 || oben > innerHeight * 0.6)) box.scrollIntoView({ block: 'start' });
  }
  REITER.forEach((b, i) => {
    b.onclick = () => reiterZeigen(b.dataset.reiter, true);
    b.onkeydown = ev => { const d = { ArrowRight: 1, ArrowLeft: -1 }[ev.key]; if (!d) return; const n = REITER[(i + d + REITER.length) % REITER.length]; ev.preventDefault(); n.click(); n.focus(); };
  });
  document.querySelectorAll('[data-zu]').forEach(b => { b.onclick = () => reiterZeigen(b.dataset.zu, true); });
  let startReiter = null; try { startReiter = localStorage.getItem(REITER_KEY); } catch { /* egal */ }
  reiterZeigen(startReiter);

  // ---------- Ebenen-Liste ----------
  function anzeigen() {
    const ul = $('ebenen');
    ul.innerHTML = '';
    if (!daten.ebenen.length) ul.innerHTML = '<li class="leer">Noch keine Dateien eingelesen.</li>';
    // Berechnetes gehört zu seiner Referenzlinie und steht zusammengeklappt unter den übrigen Ebenen
    const schluessel = e => e.spurVon || (e.refVon ? e.id + '/0' : ''), gruppen = new Map(), einzeln = [];
    for (const e of daten.ebenen) { const k = schluessel(e); if (!k) einzeln.push(e); else { if (!gruppen.has(k)) gruppen.set(k, []); gruppen.get(k).push(e); } }
    const mass = new Map(einzeln.map(e => [e, { name: e.name, ha: statistik(e.features).ha }])), sort = SORTIEREN[ordnung.sortierung] || SORTIEREN.reihe;
    einzeln.sort((a, b) => sort(mass.get(a), mass.get(b)));
    const zeile = (e, ul) => {
      const li = document.createElement('li');
      const st = statistik(e.features);
      const [artName, artIc, artF] = artInfo(e.art);
      li.innerHTML = '<div class="ebene-kopf">' +
        '<input type="checkbox" aria-label="Für Ausgabe auswählen" ' + (e.ausgewaehlt ? 'checked' : '') + '>' +
        '<span class="kachel klein f-' + artF + '">' + ic(artIc) + '</span>' +
        '<div class="text"><b>' + esc(e.name) + '</b><span><span class="farbpunkt" style="background:' + karte.farbe(e) + '"></span>' + esc(e.format) + ' · ' + st.text + (st.flN ? ' · ' + zahlFormat(st.ha, 2) + ' ha' : '') + '</span></div>' +
        '<button class="nur-ic" data-a="sicht" aria-label="Ein-/ausblenden">' + ic(e.sichtbar ? 'i-auge' : 'i-auge-zu') + '</button>' +
        '<button class="nur-ic" data-a="bearb" aria-label="Bearbeiten">' + ic('i-edit') + '</button></div>';
      li.querySelector('input').onchange = ev => { e.ausgewaehlt = ev.target.checked; speichern(); auswahlAnzeigen(); };
      li.querySelector('[data-a=sicht]').onclick = () => { e.sichtbar = !e.sichtbar; aktualisieren(); };
      li.querySelector('[data-a=bearb]').onclick = () => { offen = offen === e.id ? null : e.id; anzeigen(); };
      li.querySelector('.text').onclick = () => { offen = offen === e.id ? null : e.id; anzeigen(); };
      if (offen === e.id) li.append(details(e));
      ul.append(li);
    };
    einzeln.forEach(e => zeile(e, ul));
    const felder = gruppen.size ? feldListe() : [];
    // Name wie in der Feldauswahl, damit gleichnamige Felder unterscheidbar bleiben
    const kopfText = es => { const ref = es.find(e => e.refVon), f = ref && felder.find(x => x.ids.includes(ref.refVon)); return f ? f.name + (f.zusatz ? ' (' + f.zusatz + ')' : '') : es[0].name.split(' – ')[0]; }, liste = [...gruppen].map(([k, es]) => ({ k, es, name: kopfText(es), ha: 0 }));
    if (ordnung.sortierung === 'name') liste.sort(SORTIEREN.name);
    if (liste.length) { const li = document.createElement('li'); li.className = 'zwischen'; li.textContent = 'Berechnet'; ul.append(li); }
    for (const { k, es, name } of liste) {
      const li = document.createElement('li'), auf = aufgeklappt.has(k) || es.some(e => e.id === offen), sicht = es.some(e => e.sichtbar), gew = es.filter(e => e.ausgewaehlt).length;
      const km = es.filter(e => e.art !== 'spurlinie').reduce((z, e) => z + e.features.reduce((y, f) => y + (f.properties.laenge_m || 0), 0), 0) / 1000;
      li.innerHTML = '<div class="ebene-kopf"><button class="nur-ic" data-a="auf" aria-expanded="' + auf + '" aria-label="Aufklappen">' + ic(auf ? 'i-unten' : 'i-rechts') + '</button><span class="kachel klein f-4">' + ic('i-route') + '</span>' +
        '<div class="text"><b>' + esc(name) + '</b><span>' + es.length + (es.length === 1 ? ' Ebene' : ' Ebenen') + (km ? ' · ' + zahlFormat(km, 2) + ' km' : '') + (gew ? ' · ' + gew + ' für die Ausgabe' : '') + '</span></div>' +
        '<button class="nur-ic" data-a="sicht" aria-label="Ein-/ausblenden">' + ic(sicht ? 'i-auge' : 'i-auge-zu') + '</button><button class="nur-ic" data-a="weg" aria-label="Berechnung löschen">' + ic('i-trash') + '</button></div>';
      const klapp = () => { if (auf) { aufgeklappt.delete(k); if (es.some(e => e.id === offen)) offen = null; } else aufgeklappt.add(k); anzeigen(); };
      li.querySelector('[data-a=auf]').onclick = li.querySelector('.text').onclick = klapp;
      li.querySelector('[data-a=sicht]').onclick = () => { es.forEach(e => { e.sichtbar = !sicht; }); aktualisieren(); };
      li.querySelector('[data-a=weg]').onclick = () => { if (!confirm('Alles Berechnete zu „' + name + '“ löschen? Das Feld bleibt.')) return; daten.ebenen = daten.ebenen.filter(e => !es.includes(e)); offen = null; aktualisieren(); };
      if (auf) { const u = document.createElement('ul'); u.className = 'ebenen innen'; es.forEach(e => zeile(e, u)); li.append(u); }
      ul.append(li);
    }
    const alle = daten.ebenen.reduce((s, e) => { const x = statistik(e.features); return { n: s.n + e.features.length, ha: s.ha + x.ha }; }, { n: 0, ha: 0 });
    $('summe').hidden = !daten.ebenen.length;
    $('ebenenZahl').hidden = !daten.ebenen.length; $('ebenenZahl').textContent = daten.ebenen.length;
    if (!daten.ebenen.length) $('weiter').hidden = true;
    $('summe').textContent = daten.ebenen.length + (daten.ebenen.length === 1 ? ' Ebene' : ' Ebenen') + ' · ' + zahlFormat(alle.n, 0) + ' Objekte · ' + zahlFormat(alle.ha, 2) + ' ha Fläche';
    $('alleWaehlen').textContent = daten.ebenen.length && daten.ebenen.every(e => e.ausgewaehlt) ? 'Keine auswählen' : 'Alle auswählen';
    auswahlAnzeigen();
  }
  function felder(e) {
    const s = new Set();
    for (const f of e.features.slice(0, 2000)) for (const k of Object.keys(f.properties || {})) s.add(k);
    return [...s];
  }
  function option(v, t, sel) { return '<option value="' + esc(v) + '"' + (sel ? ' selected' : '') + '>' + esc(t) + '</option>'; }
  function details(e) {
    const d = document.createElement('div');
    d.className = 'details';
    const fs = felder(e);
    const zahlFelder = fs.filter(k => e.features.some(f => typeof (f.properties || {})[k] === 'number'));
    const einheit = (e.features.find(f => f.properties.einheit) || { properties: {} }).properties.einheit || '';
    d.innerHTML =
      '<label>Name der Ebene</label><input data-f="name" value="' + esc(e.name) + '">' +
      '<div class="zwei">' +
      '<div><label>Art der Objekte</label><select data-f="art">' + Object.entries(ARTEN).map(([k, v]) => option(k, v[0], k === e.art)).join('') + (ARTEN[e.art] ? '' : option(e.art, artInfo(e.art)[0], true)) + '</select></div>' +
      '<div><label>Färben nach</label><select data-f="farbeNach">' + option('', 'Ebenenfarbe', !e.farbeNach) + zahlFelder.map(k => option(k, k, k === e.farbeNach)).join('') + '</select></div>' +
      '<div><label>Name aus Feld</label><select data-f="nameFeld">' + option('', '– so lassen –') + fs.filter(k => k !== 'name').map(k => option(k, k)).join('') + '</select></div>' +
      '<div><label>Kultur / Baumart aus Feld</label><select data-f="kulturFeld">' + option('', '– so lassen –') + fs.filter(k => k !== 'kultur').map(k => option(k, k)).join('') + '</select></div>' +
      '<div><label>Menge aus Feld</label><select data-f="wertFeld">' + option('', '– so lassen –') + zahlFelder.filter(k => k !== 'wert').map(k => option(k, k)).join('') + '</select></div>' +
      '<div><label>Einheit der Menge</label><input data-f="einheit" list="einheiten" value="' + esc(einheit) + '" placeholder="z. B. kg/ha"></div>' +
      '</div><datalist id="einheiten"><option>kg/ha</option><option>t/ha</option><option>l/ha</option><option>Körner/m²</option><option>Fm</option><option>Rm</option></datalist>' +
      '<div class="zeile"><button class="klein" data-a="zeigen">' + ic('i-fokus') + 'Auf Karte</button><button class="klein" data-a="tabelle">' + ic('i-table') + 'Tabelle</button><button class="klein" data-a="loeschen">' + ic('i-trash') + 'Löschen</button></div>' +
      (e.format === 'Gezeichnet' ? '<div class="zeile"><button class="klein" data-a="umriss">' + ic('i-edit') + 'Umriss ändern</button></div>' : '') +
      '<div data-f="tab"></div>';
    const q = s => d.querySelector(s);
    if (e.format === 'Gezeichnet') q('[data-a=umriss]').onclick = () => zeichnenStart(e.art === 'hindernis' ? 'hindernis' : 'feld', e);
    q('[data-f=name]').onchange = ev => { e.name = ev.target.value.trim() || e.name; if (EIGENE.includes(e.format) && e.features.length === 1) e.features[0].properties.name = e.name; aktualisieren(); };
    q('[data-f=art]').onchange = ev => { e.art = ev.target.value; e.features.forEach(f => f.properties.art = e.art); aktualisieren(); toast('Art für alle Objekte gesetzt'); };
    q('[data-f=farbeNach]').onchange = ev => { e.farbeNach = ev.target.value; aktualisieren(); };
    const uebernehmen = (ziel, quelle) => { e.features.forEach(f => { const v = f.properties[quelle]; if (v !== undefined && v !== null && v !== '') f.properties[ziel] = v; }); normalisieren(e); aktualisieren(); toast('„' + quelle + '“ als ' + ziel + ' übernommen'); };
    q('[data-f=nameFeld]').onchange = ev => ev.target.value && uebernehmen('name', ev.target.value);
    q('[data-f=kulturFeld]').onchange = ev => ev.target.value && uebernehmen('kultur', ev.target.value);
    q('[data-f=wertFeld]').onchange = ev => { if (!ev.target.value) return; if (!e.farbeNach) e.farbeNach = 'wert'; uebernehmen('wert', ev.target.value); };
    q('[data-f=einheit]').onchange = ev => { const v = ev.target.value.trim(); e.features.forEach(f => { if (f.properties.wert !== undefined) { if (v) f.properties.einheit = v; else delete f.properties.einheit; } }); normalisieren(e); aktualisieren(); toast('Einheit gesetzt'); };
    q('[data-a=zeigen]').onclick = () => { e.sichtbar = true; aktualisieren(); karte.zeigeAlles(e); $('kartenbox').scrollIntoView({ behavior: 'smooth', block: 'center' }); };
    q('[data-a=loeschen]').onclick = () => { if (!confirm('Ebene „' + e.name + '“ löschen?')) return; daten.ebenen = daten.ebenen.filter(x => x !== e); offen = null; aktualisieren(); };
    q('[data-a=tabelle]').onclick = () => {
      const t = q('[data-f=tab]');
      if (t.innerHTML) { t.innerHTML = ''; return; }
      const sp = felder(e), zeilen = e.features.slice(0, 200);
      t.innerHTML = '<div class="tabellenbox"><table><tr>' + sp.map(k => '<th>' + esc(k) + '</th>').join('') + '</tr>' +
        zeilen.map(f => '<tr>' + sp.map(k => { const v = f.properties[k]; return '<td>' + esc(typeof v === 'number' ? zahlFormat(v, 6) : v) + '</td>'; }).join('') + '</tr>').join('') + '</table></div>' +
        (e.features.length > 200 ? '<div class="klein-text">Die ersten 200 von ' + zahlFormat(e.features.length, 0) + ' Objekten.</div>' : '');
    };
    return d;
  }
  function aktualisieren() {
    karte.setzeEbenen(daten.ebenen);
    legende();
    anzeigen();
    spurenAnzeigen();
    quellenZeigen();
    NW.zeigen();
    speichern();
  }

  // ---------- Einlesen ----------
  function meldungen(liste) {
    $('meldungen').innerHTML = liste.map(m => '<li class="' + (m.fehler ? 'fehler' : '') + '">' + esc(m.text) + '</li>').join('');
  }
  async function einlesen(dateien) {
    if (!dateien || !dateien.length || !geladen) return;
    $('laden').classList.add('an');
    await new Promise(r => setTimeout(r, 30));
    try {
      const { ebenen, fehler } = await LESEN.lesen([...dateien], { kbs: $('kbsEin').value });
      const m = fehler.map(t => ({ text: t, fehler: true }));
      let neu = 0; const vorher = daten.ebenen.length;
      for (const e of ebenen) {
        e.hinweise.forEach(h => m.push({ text: e.name + ': ' + h }));
        if (!e.features.length) continue;
        Object.assign(e, { id: neueId(), farbe: e.farbe || FARBEN[daten.ebenen.length % FARBEN.length], sichtbar: true, ausgewaehlt: true });
        normalisieren(e, e.quelle);
        delete e.hinweise;
        daten.ebenen.push(e);
        neu++;
      }
      if (neu) m.unshift({ text: neu + (neu === 1 ? ' Ebene' : ' Ebenen') + ' eingelesen.' });
      meldungen(m);
      aktualisieren();
      $('weiter').hidden = !neu;
      if (neu) ansichtWaehlen(daten.ebenen.slice(vorher));
    } catch (err) {
      meldungen([{ text: err.message, fehler: true }]);
    }
    $('laden').classList.remove('an');
  }
  $('dateiKnopf').onclick = () => $('dateiWahl').click();
  $('ordnerKnopf').onclick = () => $('ordnerWahl').click();
  $('dateiWahl').onchange = ev => { einlesen(ev.target.files).then(() => ev.target.value = ''); };
  $('ordnerWahl').onchange = ev => { einlesen(ev.target.files).then(() => ev.target.value = ''); };
  const ab = $('ablage');
  ab.addEventListener('dragover', ev => { ev.preventDefault(); ab.classList.add('aktiv'); });
  ab.addEventListener('dragleave', () => ab.classList.remove('aktiv'));
  ab.addEventListener('drop', ev => { ev.preventDefault(); ab.classList.remove('aktiv'); einlesen(ev.dataTransfer.files); });
  document.addEventListener('dragover', ev => ev.preventDefault());
  document.addEventListener('drop', ev => { if (!ab.contains(ev.target)) { ev.preventDefault(); einlesen(ev.dataTransfer.files); } });

  // ---------- Auswahl und Ausgabe ----------
  const ausgewaehlt = () => daten.ebenen.filter(e => e.ausgewaehlt);
  function auswahlAnzeigen() {
    const sel = ausgewaehlt();
    const fs = sel.flatMap(e => e.features);
    const st = statistik(fs);
    $('auswahlSumme').textContent = sel.length ? sel.length + (sel.length === 1 ? ' Ebene' : ' Ebenen') + ' ausgewählt: ' + st.text + (st.flN ? ' · ' + zahlFormat(st.ha, 2) + ' ha' : '') : 'Noch keine Ebene ausgewählt.';
    $('ausgeben').disabled = !sel.length;
    $('ohneNummerBox').hidden = !fs.some(f => 'ud_id' in f.properties);
    if (!$('dateiname').value && sel.length === 1) $('dateiname').placeholder = sel[0].name;
  }
  function zielGeaendert() {
    const z = $('ziel').value, alt = $('kbsAus').value;
    $('kbsAus').innerHTML = ZIELE_KBS[z].map(k => option(k, KBS.LISTE[k].name + ' (EPSG ' + k + ')')).join('');
    if (ZIELE_KBS[z].includes(+alt)) $('kbsAus').value = alt;
    $('kbsAus').disabled = ZIELE_KBS[z].length === 1;
    $('isoBox').hidden = z !== 'isoxml';
    $('zielHinweis').textContent = {
      geojson: 'Offenes Austauschformat. Standard ist WGS84; mit UTM wird das Koordinatensystem in der Datei angegeben.',
      antrag: 'Nur Flächen, als ZIP mit .shp, .shx, .dbf, .prj und .cpg. Felder: Name, Fläche, Kultur, Art. Die Antragsprogramme der Länder (z. B. DIANAweb, ELAN, Agrarantrag BB) lesen solche Dateien als „eigene Geometrien“ ein. Welches System dein Land erwartet: meist UTM 32N, in Sachsen, Brandenburg, Mecklenburg-Vorpommern und Berlin oft UTM 33N.',
      shape: 'Pro Geometrieart eine Shape-Datei (Flächen, Linien, Punkte) im ZIP. Feldnamen werden auf 10 Zeichen gekürzt.',
      isoxml: 'TASKDATA-Ordner als ZIP: Flächen als Schläge, Teilflächen mit Menge (kg/ha, t/ha, l/ha, Körner/m²) als Applikationskarte, Spurlinien als Leitlinien im Schlag, in dem sie liegen. ' + ($('isoVersion').value === '3' ? 'Version 3 kennt die Art der Linie (AB, Kurve) und Vorgewendeflächen nicht. ' : '') + 'ZIP entpacken und den Ordner TASKDATA ganz oben auf den USB-Stick kopieren.',
      csv: 'Tabelle für Excel (Semikolon, Dezimalkomma). Geometrie als WKT-Text, bei Punkten zusätzlich als eigene Spalten.',
    }[z];
  }
  $('ziel').onchange = $('isoVersion').onchange = zielGeaendert;
  $('alleWaehlen').onclick = () => { const an = !daten.ebenen.every(e => e.ausgewaehlt); daten.ebenen.forEach(e => e.ausgewaehlt = an); anzeigen(); speichern(); };

  $('ausgeben').onclick = () => {
    const sel = ausgewaehlt();
    if (!sel.length) return;
    const z = $('ziel').value, kbs = +$('kbsAus').value;
    const name = ($('dateiname').value.trim() || (sel.length === 1 ? sel[0].name : 'zusammengefuehrt')).replace(/[\\/:*?"<>|]+/g, '_');
    let features = sel.flatMap(e => e.features.map(f => ({ type: 'Feature', geometry: f.geometry, properties: Object.assign({}, f.properties, sel.length > 1 ? { ebene: e.name } : {}) })));
    const hinweise = [];
    if ($('ohneNummer').checked && features.some(f => 'ud_id' in f.properties)) { for (const f of features) delete f.properties.ud_id; hinweise.push('Die Unternehmensnummer (ud_id) ist nicht in der Datei.'); }
    try {
      if (z === 'geojson') herunterladen(SCHREIBEN.geojson(features, { kbs, name }), name + '.geojson');
      else if (z === 'csv') herunterladen(SCHREIBEN.csv(features, { kbs }), name + '.csv');
      else if (z === 'shape') herunterladen(SCHREIBEN.shape(features, { kbs, name }), name + '.zip');
      else if (z === 'antrag') {
        const p = SCHREIBEN.antragPruefen(features);
        hinweise.push(...p.hinweise);
        if (!p.features.length) throw new Error('Keine Flächen zum Ausgeben.');
        features = p.features;
        herunterladen(SCHREIBEN.shape(features, { kbs, name, nurGrundfelder: true }), name + '.zip');
      } else if (z === 'isoxml') {
        const r = SCHREIBEN.isoxml(features, { name, version: +$('isoVersion').value });
        if ($('isoVersion').value === '4' && daten.ebenen.some(e => e.art === 'vorgewende' && e.spurVon && !e.ausgewaehlt)) hinweise.push('Das berechnete Vorgewende ist nicht dabei. Zum Mitgeben die Ebene „Vorgewende“ anhaken.');
        hinweise.push(...r.hinweise);
        herunterladen(r.blob, name + '_TASKDATA_V' + $('isoVersion').value + '.zip');
      }
      if ($('alsEbene').checked) {
        const e = normalisieren({ id: neueId(), name, quelle: 'Zusammengeführt', format: 'Zusammengeführt', features: features.map(f => ({ type: 'Feature', geometry: f.geometry, properties: Object.assign({}, f.properties) })), farbe: FARBEN[daten.ebenen.length % FARBEN.length], sichtbar: true, ausgewaehlt: false });
        daten.ebenen.push(e);
        aktualisieren();
      }
      hinweise.unshift(features.length.toLocaleString('de-DE') + (z === 'isoxml' ? ' Objekte verarbeitet.' : ' Objekte ausgegeben.'));
      $('ausgabeHinweise').innerHTML = hinweise.map((h, i) => '<li>' + esc(h) + '</li>').join('');
    } catch (err) {
      $('ausgabeHinweise').innerHTML = '<li class="fehler">' + esc(err.message) + '</li>';
    }
  };

  // ---------- Karte-Knöpfe ----------
  $('zoomRein').onclick = () => karte.zoom(2);
  $('zoomRaus').onclick = () => karte.zoom(0.5);
  $('alles').onclick = () => feldZeigen('');
  $('hintergrund').onchange = ev => { karte.hintergrund(ev.target.value); localStorage.setItem('feldforst-hintergrund', ev.target.value); anzeigen(); };

  // ---------- Fahrzeuge ----------
  // {id, name, breite, radius, version ('' | 3 | 4)}; liegen im Arbeitsstand und damit auch im Export (JSON)
  function fahrzeuge() { return Array.isArray(daten.fahrzeuge) ? daten.fahrzeuge : (daten.fahrzeuge = []); }
  const fahrzeugGewaehlt = () => fahrzeuge().find(f => f.id === daten.fahrzeug) || null;
  const fzFehler = f => !f.name ? ['fzName', 'Bitte einen Namen eingeben.'] : !(f.breite >= 0.5 && f.breite <= 100) ? ['fzBreite', 'Bitte die Arbeitsbreite eingeben (0,5 bis 100 m).'] : !(f.radius >= 1 && f.radius <= 50) ? ['fzRadius', 'Bitte den Wenderadius eingeben (1 bis 50 m).'] : null;
  const fahrzeugePruefen = l => (Array.isArray(l) ? l : []).filter(f => f && typeof f.id === 'string' && typeof f.name === 'string' && !fzFehler(f)).map(f => ({ id: f.id, name: f.name.slice(0, 60), breite: f.breite, radius: f.radius, version: [3, 4].includes(f.version) ? f.version : '' }));
  function fahrzeugeAnzeigen() {
    const f = fahrzeugGewaehlt();
    $('fahrzeug').innerHTML = option('', fahrzeuge().length ? 'Ohne Fahrzeug, Werte unten eingeben' : 'Noch kein Fahrzeug angelegt') + fahrzeuge().map(x => option(x.id, x.name + ' · ' + zahlFormat(x.breite, 2) + ' m')).join('');
    $('fahrzeug').value = f ? f.id : '';
    $('fahrzeugAendern').hidden = !f;
  }
  // Werte des Fahrzeugs in die Felder übernehmen; dort lassen sie sich für einen Versuch noch ändern
  function fahrzeugAnwenden() {
    const f = fahrzeugGewaehlt();
    if (!f) return;
    $('spurBreite').value = zahlFormat(f.breite, 2); $('spurRadius').value = zahlFormat(f.radius, 2);
    $('spurErgebnis').hidden = true; $('seitenListe').innerHTML = '';
    if (f.version) { $('isoVersion').value = String(f.version); zielGeaendert(); }
  }
  $('fahrzeug').onchange = ev => { daten.fahrzeug = ev.target.value; fahrzeugAnwenden(); fahrzeugeAnzeigen(); speichern(); };
  let fzOffen = null;
  function fahrzeugDialog(f) {
    fzOffen = f;
    $('fzTitel').textContent = f ? 'Fahrzeug bearbeiten' : 'Neues Fahrzeug';
    $('fzName').value = f ? f.name : ''; $('fzBreite').value = f ? zahlFormat(f.breite, 2) : $('spurBreite').value; $('fzRadius').value = f ? zahlFormat(f.radius, 2) : '';
    $('fzVersion').value = f && f.version ? String(f.version) : ''; $('fzFehler').textContent = ''; $('fzLoeschen').hidden = !f;
    $('fzDialog').showModal(); $('fzName').focus();
  }
  $('fahrzeugNeu').onclick = () => fahrzeugDialog(null);
  $('fahrzeugAendern').onclick = () => fahrzeugDialog(fahrzeugGewaehlt());
  $('fzAbbrechen').onclick = () => $('fzDialog').close();
  $('fzForm').onsubmit = ev => {
    ev.preventDefault();
    const f = { id: fzOffen ? fzOffen.id : neueId(), name: $('fzName').value.trim(), breite: LESEN.zahl($('fzBreite').value), radius: LESEN.zahl($('fzRadius').value), version: +$('fzVersion').value || '' };
    const fehler = fzFehler(f);
    if (fehler) { $('fzFehler').textContent = fehler[1]; $(fehler[0]).focus(); return; }
    if (fzOffen) Object.assign(fzOffen, f); else fahrzeuge().push(f);
    daten.fahrzeug = f.id;
    $('fzDialog').close(); fahrzeugAnwenden(); fahrzeugeAnzeigen(); speichern(); toast('Fahrzeug gespeichert');
  };
  $('fzLoeschen').onclick = () => {
    if (!fzOffen || !confirm('Fahrzeug „' + fzOffen.name + '“ löschen?')) return;
    daten.fahrzeuge = fahrzeuge().filter(f => f !== fzOffen); daten.fahrzeug = '';
    $('fzDialog').close(); fahrzeugeAnzeigen(); speichern();
  };

  // ---------- Parallele Spuren ----------
  let spurGewaehlt = '';
  function spurLinien() {
    const l = [];
    for (const e of daten.ebenen) e.features.forEach((f, i) => { if (f.properties.art === 'spurlinie' && f.geometry && f.geometry.type === 'LineString') l.push({ id: e.id + '/' + i, e, f }); });
    return l;
  }
  function spurenAnzeigen() { umfangAnzeigen(spurenAnzeigenEins()); }
  function spurenAnzeigenEins() {
    fahrzeugeAnzeigen();
    const felder = felderAnzeigen(), aktiv = felder.find(x => x.id === feldAktiv);
    // Bei gewähltem Feld nur dessen Linien anbieten
    const l = aktiv ? linienVonFeld(aktiv) : spurLinien();
    $('spurenLeer').hidden = !!(l.length || felder.length); $('spurenInhalt').hidden = !(l.length || felder.length);
    $('spurRechnen').hidden = !l.length; $('seitenBox').hidden = !felder.length;
    const alt = feldAktiv || $('seitenFeld').value, davor = $('seitenFeld').value;
    $('seitenFeld').innerHTML = feldOptionen(felder);
    if (felder.some(x => x.id === alt)) $('seitenFeld').value = alt;
    if ($('seitenFeld').value !== davor) $('seitenListe').innerHTML = '';
    $('seitenFeldBox').hidden = felder.length < 2;
    if (!l.length) { spurGewaehlt = ''; $('spurRefBox').hidden = true; $('spurErgebnis').hidden = true; return felder; }
    const namen = l.map(x => (x.f.properties.name || 'Spurlinie') + ' · ' + x.e.name);
    $('spurRef').innerHTML = l.map((x, i) => option(x.id, namen[i] + (namen.indexOf(namen[i]) !== i ? ' (' + (namen.slice(0, i).filter(n => n === namen[i]).length + 1) + ')' : ''))).join('');
    $('spurRefBox').hidden = l.length < 2;
    if (!l.some(x => x.id === spurGewaehlt)) { spurGewaehlt = l[l.length - 1].id; spurVorbelegen(); }
    $('spurRef').value = spurGewaehlt;
    return felder;
  }
  function spurVorbelegen() {
    // Das gewählte Fahrzeug geht vor, sonst die Breite aus dem Namen der Linie
    const x = spurLinien().find(y => y.id === spurGewaehlt), fz = fahrzeugGewaehlt(), b = fz ? fz.breite : x && SPUREN.breiteAusName(x.f.properties.name);
    $('spurBreite').value = b ? zahlFormat(b, 2) : ''; $('spurErgebnis').hidden = true;
  }
  $('spurWenden').onchange = () => { $('spurWendenBox').hidden = !$('spurWenden').checked; };
  $('spurRef').onchange = ev => { spurGewaehlt = ev.target.value; spurVorbelegen(); };
  // Feld, durch das die Linie läuft, sonst das nächste (höchstens 50 m entfernt)
  // Als Feld zählt jede Fläche außer Hindernis und Vorgewende; kleine Teilflächen sind Rasterzellen einer Applikationskarte
  const istFeld = f => !!f.geometry && /Polygon/.test(f.geometry.type) && !['hindernis', 'vorgewende'].includes(f.properties.art) && !(f.properties.art === 'teilflaeche' && !(f.properties.flaeche_ha >= 0.1));
  function feldZurLinie(ref) {
    let best = null, bd = 50;
    for (const e of daten.ebenen) for (const f of e.features) {
      if (!istFeld(f)) continue;
      for (const poly of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) {
        // gleiche Datei gewinnt bei gleichem Abstand
        const d = SPUREN.abstandZumFeld(ref.f.geometry.coordinates, poly) + (f.properties.quelle === ref.f.properties.quelle ? 0 : 0.01) + (f.properties.art === 'schlag' ? 0 : 0.02);
        if (d < bd) { bd = d; best = { poly, f, e }; }
      }
    }
    return best;
  }
  // Eingaben prüfen; bei einem Fehler Hinweis zeigen und nichts zurückgeben
  function spurBreite() {
    const b = LESEN.zahl($('spurBreite').value);
    if (b >= 0.5 && b <= 100) return b;
    toast('Bitte die Arbeitsbreite eingeben (0,5 bis 100 m)'); $('spurBreite').focus(); return null;
  }
  function spurEingaben() {
    const mitWenden = $('spurWenden').checked, radius = LESEN.zahl($('spurRadius').value), uText = $('spurUmfahrten').value.trim(), umfahrten = uText === '' ? null : Number(uText);
    if (mitWenden && !(radius >= 1 && radius <= 50)) { toast('Bitte den Wenderadius eingeben (1 bis 50 m)'); $('spurRadius').focus(); return null; }
    if (mitWenden && uText !== '' && !(Number.isInteger(umfahrten) && umfahrten >= 0 && umfahrten <= 30)) { toast('Umfahrten: ganze Zahl von 0 bis 30 oder leer lassen'); $('spurUmfahrten').focus(); return null; }
    return { mitWenden, radius, umfahrten, springen: $('spurSpringen').checked };
  }

  // Referenzlinie aus einer Feldseite
  function spurFelder() {
    const l = [];
    for (const e of daten.ebenen) e.features.forEach((f, i) => {
      if (!istFeld(f)) return;
      (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).forEach((poly, j) => l.push({ id: e.id + '/' + i + '/' + j, e, f, poly }));
    });
    return l;
  }
  $('seitenFeld').onchange = ev => { $('seitenListe').innerHTML = ''; feldZeigen(ev.target.value); };
  // Feldseiten durchrechnen, kürzeste Fahrstrecke zuerst: [{s: Seite, n: Wenden bzw. Spuren, km, text}]
  function seitenVergleich(feldPoly, breite, o) {
    const km = l => l.reduce((s, x) => s + x.laenge, 0) / 1000, poly = mitHindernissen(feldPoly);
    return SPUREN.seiten(feldPoly, breite).map(s => {
      try {
        if (!o.mitWenden) { const sp = SPUREN.berechnen(s.koord, poly, breite); return { s, n: sp.length, km: km(sp), text: sp.length + ' Spuren' }; }
        const p = SPUREN.planen(s.koord, poly, Object.assign({ breite }, o));
        return { s, n: p.wenden.length, km: km(p.spuren) + km(p.vorgewende) + km(p.wenden), text: p.wenden.length + ' Wenden' + (p.ausserhalb ? ', davon ' + p.ausserhalb + ' über die Grenze' : '') };
      } catch { return null; }
    }).filter(Boolean).sort((a, b) => a.km - b.km);
  }
  $('seitenVergleichen').onclick = async () => {
    const breite = spurBreite(), o = breite && spurEingaben(), feld = spurFelder().find(x => x.id === $('seitenFeld').value);
    if (!o || !feld) return;
    $('seitenVergleichen').disabled = true; $('seitenListe').textContent = 'Wird berechnet …';
    await new Promise(r => setTimeout(r, 30));
    try {
      const liste = seitenVergleich(feld.poly, breite, o);
      const wenig = Math.min(...liste.map(x => x.n));
      $('seitenListe').innerHTML = liste.length ? '' : '<div class="klein-text" style="margin-top:8px">Keine passende Feldseite gefunden. Bitte Arbeitsbreite, Radius und Umfahrten prüfen.</div>';
      liste.forEach((x, i) => {
        const b = document.createElement('button'), gut = [i === 0 && liste.length > 1 ? 'kürzeste Strecke' : '', x.n === wenig && liste.length > 1 ? (o.mitWenden ? 'wenigste Wenden' : 'wenigste Spuren') : ''].filter(Boolean).join(', ');
        b.type = 'button'; b.className = 'seite';
        b.innerHTML = '<span>' + esc(x.s.lage + 'seite, ' + zahlFormat(x.s.laenge, 0) + ' m, ' + (x.s.gerade ? 'gerade' : 'Kurve')) + '<small>' + esc(x.text + ' · ' + zahlFormat(x.km, 2) + ' km' + (gut ? ' · ' + gut : '')) + '</small></span>';
        b.onclick = () => seiteNehmen(feld.id, x.s, breite);
        $('seitenListe').append(b);
      });
    } catch (e) { $('seitenListe').textContent = ''; toast(e.message); }
    $('seitenVergleichen').disabled = false;
  };
  function seiteNehmen(feldId, s, breite) {
    const feld = spurFelder().find(x => x.id === feldId);
    if (!feld) { toast('Das Feld gibt es nicht mehr'); return; }
    spurGewaehlt = linieAnlegen(feld, s, breite);
    $('spurRechnen').hidden = false;
    $('spurRechnen').onclick(null, feld);
    if (!daten.ebenen.some(x => x.spurVon === spurGewaehlt)) aktualisieren();
  }
  // Referenzlinie aus einer Feldseite als Ebene anlegen, gibt ihre ID zurück
  function linieAnlegen(feld, s, breite) {
    const feldId = feld.id;
    const name = s.lage + 'seite ' + zahlFormat(breite, 2) + ' m', quelle = feld.f.properties.quelle || '', k = s.koord;
    // frühere erzeugte Linie dieses Felds samt ihren Spuren ersetzen
    const alt = daten.ebenen.filter(e => e.refVon === feldId).map(e => e.id);
    daten.ebenen = daten.ebenen.filter(e => !alt.includes(e.id) && !alt.some(id => String(e.spurVon || '').startsWith(id + '/')));
    const punkt = (c, n) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: c }, properties: { name: n, art: 'punkt', spurlinie: name } });
    const e = { id: neueId(), name: (feld.f.properties.name || 'Feld') + ' – Referenzlinie', quelle, format: 'berechnet', farbe: '#d9480f', sichtbar: true, ausgewaehlt: true, refVon: feldId,
      features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: k }, properties: { name, art: 'spurlinie', arbeitsbreite_m: breite } }, punkt(k[0], 'A'), punkt(k[k.length - 1], 'B')] };
    normalisieren(e, quelle);
    daten.ebenen.push(e);
    return e.id + '/0';
  }

  // Spuren zu einer Linie rechnen und als Ebenen ablegen; ersetzt frühere dieser Linie. Gibt den Plan zurück, null ohne Treffer
  function spurenAnlegen(ref, feld, breite, o) {
    const { mitWenden, radius } = o, k = ref.f.geometry.coordinates;
    const poly = mitHindernissen(feld.poly);
    const plan = mitWenden ? SPUREN.planen(k, poly, Object.assign({ breite }, o)) : { spuren: SPUREN.berechnen(k, poly, breite), wenden: [], vorgewende: [] };
    const sp = plan.spuren;
    if (!sp.length) return null;
    const feldname = feld.f.properties.name || 'Feld', b = zahlFormat(breite, 2) + ' m', rund2 = z => Math.round(z * 100) / 100;
    const erste = Math.min(...sp.map(s => s.nr)), fz = fahrzeugGewaehlt();
    const fzName = fz && fz.breite === breite && (!mitWenden || fz.radius === radius) ? fz.name : ''; // nur, wenn die Werte noch die des Fahrzeugs sind
    const ebeneAus = (name, farbe, liste, props) => {
      const e = { id: neueId(), name: feldname + ' – ' + name, quelle: ref.f.properties.quelle || '', format: 'berechnet', farbe, sichtbar: true, ausgewaehlt: false, spurVon: ref.id,
        features: liste.map((s, i) => ({ type: 'Feature', geometry: { type: 'LineString', coordinates: s.koord }, properties: Object.assign(props(s, i), { laenge_m: rund2(s.laenge) }, fzName ? { fahrzeug: fzName } : {}) })) };
      return normalisieren(e, e.quelle);
    };
    const neu = [];
    if (plan.vorgewende.length) neu.push(ebeneAus('Vorgewende ' + b, '#c99a00', plan.vorgewende, s => ({ name: 'Umfahrt ' + s.runde, art: 'vorgewende', arbeitsbreite_m: breite })));
    if (neu.length) {
      neu[0].features.unshift(...plan.vorgewendeFlaeche.map(k => ({ type: 'Feature', geometry: { type: 'Polygon', coordinates: k }, properties: { name: 'Vorgewende', art: 'vorgewende' } })));
      normalisieren(neu[0], neu[0].quelle);
    }
    neu.push(ebeneAus('Spuren ' + b, '#d9480f', sp, (s, i) => Object.assign({ name: 'Spur ' + (s.nr - erste + 1), art: 'spur', arbeitsbreite_m: breite, abstand_m: rund2(s.abstand) }, mitWenden ? { reihenfolge: i + 1 } : {})));
    if (plan.wenden.length) neu.push(ebeneAus('Wenden', '#1c6fd1', plan.wenden, (s, i) => ({ name: (s.wechsel ? 'Überfahrt ' : 'Wende ') + (i + 1), art: 'wende', wenderadius_m: radius })));
    daten.ebenen = daten.ebenen.filter(x => x.spurVon !== ref.id); // Neuberechnung ersetzt die alte
    daten.ebenen.splice(daten.ebenen.indexOf(ref.e), 0, ...neu); // unter die Referenzlinie
    return plan;
  }
  $('spurRechnen').onclick = (ev, festesFeld) => {
    const ref = spurLinien().find(x => x.id === spurGewaehlt), breite = spurBreite();
    if (!ref || !breite) return;
    const feld = festesFeld || feldZurLinie(ref);
    if (!feld) { toast('Zu dieser Linie gibt es kein Feld. Bitte auch die Feldgrenze einlesen.'); return; }
    const o = spurEingaben(); if (!o) return;
    const { mitWenden } = o;
    let plan;
    try { plan = spurenAnlegen(ref, feld, breite, o); } catch (e) { toast(e.message); return; }
    if (!plan) { toast('Keine Spur trifft das Feld'); return; }
    const sp = plan.spuren;
    const ziel = feldListe().find(x => x.poly === feld.poly || x.ids.some(id => spurFelder().some(z => z.id === id && z.poly === feld.poly)));
    feldMerken(ziel ? ziel.id : '');
    aktualisieren();
    if (ziel) karte.zeigeBox(ziel.box); else karte.zeigeAlles(feld.e);
    const km = l => l.reduce((s, x) => s + x.laenge, 0) / 1000, kmText = z => zahlFormat(z, 2) + ' km', anzahl = zahlFormat(new Set(sp.map(s => s.nr)).size, 0) + ' Spuren';
    $('spurErgebnis').innerHTML = (mitWenden
      ? [anzahl + ': ' + kmText(km(sp)), plan.umfahrten + (plan.umfahrten === 1 ? ' Umfahrt' : ' Umfahrten') + ' im Vorgewende (' + zahlFormat(plan.umfahrten * breite, 2) + ' m breit): ' + kmText(km(plan.vorgewende)), plan.wenden.length + ' Wenden: ' + kmText(km(plan.wenden)), 'Fahrstrecke zusammen: ' + kmText(km(sp) + km(plan.vorgewende) + km(plan.wenden)),
        ...(plan.ausserhalb ? [plan.ausserhalb + (plan.ausserhalb === 1 ? ' Wende ragt' : ' Wenden ragen') + ' über die Feldgrenze. Mehr Umfahrten oder ein kleinerer Radius helfen.'] : [])]
      : [anzahl + ', zusammen ' + kmText(km(sp)) + ' (ohne Wenden)']).map(esc).join('<br>');
    $('spurErgebnis').hidden = false;
    $('kartenbox').scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  // ---------- Sichern ----------
  $('export').onclick = () => { daten.gesichert = new Date().toISOString(); speichern(); NW.zeigen(); herunterladen(new Blob([JSON.stringify(Object.assign(stand(), { exportiert: new Date().toISOString() }))], { type: 'application/json' }), 'feldforst-' + new Date().toISOString().slice(0, 10) + '.json'); };
  $('importKnopf').onclick = () => $('importDatei').click();
  $('importDatei').onchange = async ev => {
    const f = ev.target.files[0]; ev.target.value = '';
    if (!f) return;
    try {
      let j = JSON.parse(await f.text());
      if (TRESOR.istVerschluesselt(j)) { j = await importOeffnen(j); if (!j) return; }
      if (j.format !== FORMAT || !Array.isArray(j.ebenen)) {
        // vielleicht GeoJSON: dann normal einlesen
        if (j.type === 'FeatureCollection' || j.type === 'Feature') return einlesen([f]);
        throw new Error();
      }
      j.ebenen.forEach(e => { if (!/^#[0-9a-f]{6}$/i.test(e.farbe)) e.farbe = FARBEN[0]; });
      // Fahrzeuge aus der Datei dazunehmen, vorhandene behalten
      for (const f of fahrzeugePruefen(j.fahrzeuge)) if (!fahrzeuge().some(x => x.id === f.id)) fahrzeuge().push(f);
      const dazu = (daten.ebenen.length || NW.arbeiten().length) && !confirm('Den aktuellen Arbeitsstand durch die Datei ersetzen? (Abbrechen = hinzufügen)');
      if (dazu) daten.ebenen.push(...j.ebenen.map(e => Object.assign(e, { id: neueId() })));
      else daten.ebenen = j.ebenen;
      NW.uebernehmen(j, dazu);
      aktualisieren(); ansichtWaehlen();
      toast('Arbeitsstand importiert');
    } catch { toast('Import fehlgeschlagen – keine gültige Feld-&-Forst-Datei'); }
  };
  $('csvUebersicht').onclick = () => {
    const z = [['Ebene', 'Quelle', 'Format', 'Art', 'Objekte', 'Fläche (ha)']];
    for (const e of daten.ebenen) { const st = statistik(e.features); z.push([e.name, e.quelle, e.format, artInfo(e.art)[0], e.features.length, st.ha]); }
    const csv = z.map(r => r.map(w => typeof w === 'number' ? String(Math.round(w * 10000) / 10000).replace('.', ',') : '"' + String(w || '').replace(/"/g, '""') + '"').join(';')).join('\r\n');
    herunterladen(new Blob(['﻿' + csv], { type: 'text/csv' }), 'feldforst-uebersicht.csv');
  };
  $('allesLoeschen').onclick = () => { if (daten.ebenen.length && confirm('Alle Ebenen löschen? Vorher exportieren, wenn du sie noch brauchst.' + (NW.arbeiten().length ? ' Eingetragene Arbeitsgänge im Nachweis bleiben erhalten.' : ''))) { daten.ebenen = []; offen = null; aktualisieren(); zeigeInfo(null); } };

  // ---------- Früher verschlüsselte Stände öffnen ----------
  // Der Passwortschutz ist ausgebaut. Stände und Sicherungen aus der Zeit davor lassen sich noch öffnen.
  function importOeffnen(paket) {
    if (!TRESOR.verfuegbar()) { toast('Verschlüsselte Dateien lassen sich hier nicht öffnen.'); return null; }
    return new Promise(fertig => {
      let inhalt = null;
      $('pwForm').reset(); $('pwFehler').textContent = '';
      $('pwForm').onsubmit = async ev => {
        ev.preventDefault();
        if ($('pwOk').disabled) return;
        $('pwOk').disabled = true; $('pwFehler').textContent = 'Einen Moment …';
        try { inhalt = (await TRESOR.oeffnen(paket, $('pwAlt').value)).inhalt; $('pwDialog').close(); }
        catch (e) { inhalt = null; $('pwFehler').textContent = e.message; }
        $('pwOk').disabled = false;
      };
      $('pwDialog').onclose = () => { $('pwForm').reset(); fertig(inhalt); };
      $('pwDialog').showModal(); $('pwAlt').focus();
    });
  }
  $('pwAbbrechen').onclick = () => $('pwDialog').close();

  function sperreZeigen(paket) {
    const gesperrt = an => { document.body.classList.toggle('gesperrt', an); document.querySelector('main').inert = an; $('sperre').hidden = !an; };
    gesperrt(true); $('sperrePw').focus();
    if (!TRESOR.verfuegbar()) $('sperreFehler').textContent = 'Hier ist keine Entschlüsselung möglich. Öffne die App über eine https-Adresse.';
    $('sperreForm').onsubmit = async ev => {
      ev.preventDefault();
      if ($('sperreOk').disabled) return;
      $('sperreOk').disabled = true; $('sperreFehler').textContent = 'Wird geöffnet …';
      try {
        const { inhalt } = await TRESOR.oeffnen(paket, $('sperrePw').value);
        $('sperrePw').value = ''; $('sperreFehler').textContent = '';
        gesperrt(false); zeigeStand(inhalt);
        // ab jetzt ohne Passwort speichern
        sofortSpeichern().then(() => toast('Geöffnet. Ab jetzt ohne Passwort.')).catch(speicherFehler);
      } catch (e) { $('sperreFehler').textContent = e.message; $('sperrePw').select(); }
      $('sperreOk').disabled = false;
    };
  }
  $('sperreVergessen').onclick = async () => {
    if (!confirm('Ohne das Passwort lassen sich die Daten nicht öffnen. Du kannst sie nur löschen und neu anfangen.\n\nAlle Daten von Feld & Forst auf diesem Gerät endgültig löschen?')) return;
    try { await DB.loeschen('daten'); location.reload(); } catch (e) { $('sperreFehler').textContent = 'Löschen fehlgeschlagen: ' + e.message; }
  };

  // ---------- Nachweis (js/arbeiten.js) ----------
  NW = ARBEITEN.starten({ $, esc, ic, option, toast, neueId, zahlFormat, herunterladen, karte, daten: () => daten, feldListe, feldOptionen, feldZeigen, feldAktiv: () => feldAktiv, mitHindernissen, flaecheHa, speichern, reiterZeigen, fahrzeugGewaehlt, stand });

  // ---------- Start ----------
  $('kbsEin').innerHTML = KBS_EIN.map(k => k === 'auto' ? option('auto', 'Automatisch erkennen') : option(k, KBS.LISTE[k].name + ' (EPSG ' + k + ')')).join('');
  zielGeaendert();
  const hg = localStorage.getItem('feldforst-hintergrund');
  if (hg) { $('hintergrund').value = hg; karte.hintergrund(hg); }
  function zeigeStand(d) {
    if (d && Array.isArray(d.ebenen)) daten = d;
    for (const e of daten.ebenen) if (e.features.some(f => f.properties.nutz_code && f.properties.kultur === undefined)) normalisieren(e, e.quelle); // früher eingelesene Antragsflächen
    geladen = true;
    fahrzeugAnwenden();
    karte.setzeEbenen(daten.ebenen); legende(); anzeigen(); spurenAnzeigen(); quellenZeigen(); NW.zeigen();
    let f = ''; try { f = localStorage.getItem(FELD_KEY) || ''; } catch { /* egal */ }
    if (f && feldListe().length > 1 && feldListe().some(x => x.id === f)) feldZeigen(f);
    else if (daten.ebenen.length) ansichtWaehlen();
  }
  anzeigen();
  const bereit = DB.holen('daten').then(d => {
    gespeichertMit = kennung(d);
    if (TRESOR.istVerschluesselt(d)) sperreZeigen(d); else zeigeStand(d);
  }).catch(e => {
    // geladen bleibt false: ein nicht lesbarer Stand wird nicht überschrieben
    meldungen([{ text: 'Der gespeicherte Stand konnte nicht geladen werden (' + e.message + '). Damit nichts überschrieben wird, ist das Einlesen gesperrt. Bitte die Seite neu laden.', fehler: true }]);
  });
  window.FF = { daten: () => daten, einlesen };
  if (TESTMODUS) window.FFTEST = { bereit, DB, sofortSpeichern, normalisieren, stand, karte, geladen: () => geladen, NW, setzeDaten: d => { daten = d; aktualisieren(); } };
})();

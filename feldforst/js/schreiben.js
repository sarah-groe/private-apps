// Ausgabe: GeoJSON, Shape (ZIP), ISO-XML (TASKDATA als ZIP), CSV. Eingang: GeoJSON-Features in WGS84.
(function () {
  const te = new TextEncoder();
  const istFlaeche = g => g && /Polygon/.test(g.type);
  const istLinie = g => g && /LineString/.test(g.type);
  const istPunkt = g => g && /Point/.test(g.type);

  function flach(p) {
    const o = {};
    for (const [k, v] of Object.entries(p || {})) {
      if (k.startsWith('_')) continue;
      o[k] = v !== null && typeof v === 'object' ? JSON.stringify(v) : v;
    }
    return o;
  }
  function geomUm(g, f) {
    const r = l => l.map(c => f(c[0], c[1]));
    switch (g.type) {
      case 'Point': return { type: g.type, coordinates: f(g.coordinates[0], g.coordinates[1]) };
      case 'MultiPoint': case 'LineString': return { type: g.type, coordinates: r(g.coordinates) };
      case 'MultiLineString': case 'Polygon': return { type: g.type, coordinates: g.coordinates.map(r) };
      case 'MultiPolygon': return { type: g.type, coordinates: g.coordinates.map(q => q.map(r)) };
    }
    return g;
  }
  function umrechner(epsg) {
    epsg = +epsg || 4326;
    const nk = KBS.def(epsg).typ === 'geo' ? 1e8 : 1e3; // Grad: 8 Stellen, Meter: mm
    if (epsg === 4326) return (x, y) => [Math.round(x * nk) / nk, Math.round(y * nk) / nk];
    return (x, y) => { const r = KBS.vonWgs(x, y, epsg); return [Math.round(r[0] * nk) / nk, Math.round(r[1] * nk) / nk]; };
  }
  // doppelte Punkte (unter 1 mm bzw. gleiche Koordinate) entfernen
  function bereinigen(ring) {
    const r = [];
    for (const c of ring) { const l = r[r.length - 1]; if (!l || Math.abs(l[0] - c[0]) > 1e-9 || Math.abs(l[1] - c[1]) > 1e-9) r.push(c); }
    return r;
  }
  function multiZerlegen(features) {
    const aus = [];
    for (const f of features) {
      const g = f.geometry; if (!g) continue;
      if (g.type === 'MultiPoint') g.coordinates.forEach(c => aus.push({ type: 'Feature', geometry: { type: 'Point', coordinates: c }, properties: f.properties }));
      else if (g.type === 'GeometryCollection') g.geometries.forEach(x => aus.push(...multiZerlegen([{ type: 'Feature', geometry: x, properties: f.properties }])));
      else aus.push(f);
    }
    return aus;
  }

  // ---------- GeoJSON ----------
  function geojson(features, opt) {
    const epsg = +(opt.kbs || 4326);
    const tr = umrechner(epsg);
    const fc = { type: 'FeatureCollection', name: opt.name || 'feldforst' };
    if (epsg !== 4326) fc.crs = { type: 'name', properties: { name: 'urn:ogc:def:crs:EPSG::' + epsg } };
    fc.features = features.filter(f => f.geometry).map(f => ({ type: 'Feature', properties: flachOhneIntern(f.properties), geometry: geomUm(f.geometry, tr) }));
    return new Blob([JSON.stringify(fc)], { type: 'application/geo+json' });
  }
  const flachOhneIntern = p => Object.fromEntries(Object.entries(p || {}).filter(([k]) => !k.startsWith('_')));

  // ---------- CSV ----------
  function wkt(g) {
    const c = p => p[0] + ' ' + p[1];
    const l = r => '(' + r.map(c).join(', ') + ')';
    switch (g.type) {
      case 'Point': return 'POINT (' + c(g.coordinates) + ')';
      case 'MultiPoint': return 'MULTIPOINT (' + g.coordinates.map(p => '(' + c(p) + ')').join(', ') + ')';
      case 'LineString': return 'LINESTRING ' + l(g.coordinates);
      case 'MultiLineString': return 'MULTILINESTRING (' + g.coordinates.map(l).join(', ') + ')';
      case 'Polygon': return 'POLYGON (' + g.coordinates.map(l).join(', ') + ')';
      case 'MultiPolygon': return 'MULTIPOLYGON (' + g.coordinates.map(p => '(' + p.map(l).join(', ') + ')').join(', ') + ')';
    }
    return '';
  }
  function csvZelle(v) {
    if (v === null || v === undefined) return '';
    if (typeof v === 'number') return String(v).replace('.', ',');
    return '"' + String(v).replace(/"/g, '""') + '"';
  }
  function csv(features, opt) {
    const tr = umrechner(opt.kbs || 4326);
    const geo = KBS.def(+(opt.kbs || 4326)).typ === 'geo';
    const zeilen = features.filter(f => f.geometry).map(f => ({ p: flach(f.properties), g: geomUm(f.geometry, tr) }));
    const spalten = [];
    for (const z of zeilen) for (const k of Object.keys(z.p)) if (!spalten.includes(k)) spalten.push(k);
    const kopf = [...spalten, 'geometrie_typ', geo ? 'laenge' : 'rechtswert', geo ? 'breite' : 'hochwert', 'wkt'];
    const out = [kopf.map(csvZelle).join(';')];
    for (const z of zeilen) {
      const pt = z.g.type === 'Point' ? z.g.coordinates : ['', ''];
      out.push([...spalten.map(k => csvZelle(z.p[k])), csvZelle(z.g.type), csvZelle(pt[0] === '' ? null : pt[0]), csvZelle(pt[1] === '' ? null : pt[1]), csvZelle(wkt(z.g))].join(';'));
    }
    return new Blob(['﻿' + out.join('\r\n')], { type: 'text/csv' });
  }

  // ---------- Shape ----------
  function feldnamen(schluessel) {
    const vergeben = new Set(), map = {};
    for (const k of schluessel) {
      let n = k.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/Ä/g, 'AE').replace(/Ö/g, 'OE').replace(/Ü/g, 'UE').replace(/ß/g, 'ss')
        .replace(/[^A-Za-z0-9_]/g, '_').replace(/_+/g, '_').replace(/^_+/, '') || 'FELD';
      if (/^\d/.test(n)) n = 'F' + n;
      n = n.slice(0, 10);
      let m = n, i = 1;
      while (vergeben.has(m.toUpperCase())) { const s = String(i++); m = n.slice(0, 10 - s.length) + s; }
      vergeben.add(m.toUpperCase()); map[k] = m;
    }
    return map;
  }
  function kuerzen(s, max) { let b = te.encode(s); while (b.length > max) { s = s.slice(0, -1); b = te.encode(s); } return b; }

  function dbf(zeilen) {
    const schluessel = [];
    for (const z of zeilen) for (const k of Object.keys(z)) if (!schluessel.includes(k)) schluessel.push(k);
    if (!schluessel.length) schluessel.push('id');
    const namen = feldnamen(schluessel);
    const felder = schluessel.map(k => {
      const werte = zeilen.map(z => z[k]).filter(v => v !== null && v !== undefined && v !== '');
      if (werte.length && werte.every(v => typeof v === 'number' && isFinite(v))) {
        const nk = Math.min(8, werte.reduce((m, v) => Math.max(m, (String(v).split('.')[1] || '').length), 0));
        const ganz = werte.reduce((m, v) => Math.max(m, String(Math.trunc(Math.abs(v))).length + (v < 0 ? 1 : 0)), 1);
        return { k, name: namen[k], typ: 'N', laenge: Math.min(19, ganz + (nk ? nk + 1 : 0)), nk };
      }
      if (werte.length && werte.every(v => typeof v === 'boolean')) return { k, name: namen[k], typ: 'L', laenge: 1, nk: 0 };
      const laenge = Math.max(1, Math.min(254, werte.reduce((m, v) => Math.max(m, te.encode(String(v)).length), 1)));
      return { k, name: namen[k], typ: 'C', laenge, nk: 0 };
    });
    const kopf = 32 + felder.length * 32 + 1, satz = 1 + felder.reduce((s, f) => s + f.laenge, 0);
    const b = new Uint8Array(kopf + satz * zeilen.length + 1), v = new DataView(b.buffer);
    const d = new Date();
    b[0] = 3; b[1] = d.getFullYear() - 1900; b[2] = d.getMonth() + 1; b[3] = d.getDate();
    v.setUint32(4, zeilen.length, true); v.setUint16(8, kopf, true); v.setUint16(10, satz, true);
    felder.forEach((f, i) => {
      const p = 32 + i * 32;
      for (let j = 0; j < f.name.length; j++) b[p + j] = f.name.charCodeAt(j);
      b[p + 11] = f.typ.charCodeAt(0); b[p + 16] = f.laenge; b[p + 17] = f.nk;
    });
    b[kopf - 1] = 0x0d;
    zeilen.forEach((z, r) => {
      let p = kopf + r * satz;
      b[p++] = 0x20;
      for (const f of felder) {
        const w = z[f.k];
        let s;
        if (w === null || w === undefined || w === '') s = te.encode(' '.repeat(f.laenge));
        else if (f.typ === 'N') { let t = f.nk ? Number(w).toFixed(f.nk) : String(Math.round(w)); s = te.encode(t.padStart(f.laenge).slice(-f.laenge)); }
        else if (f.typ === 'L') s = te.encode(w ? 'T' : 'F');
        else s = kuerzen(String(w), f.laenge);
        b.fill(0x20, p, p + f.laenge);
        b.set(s.subarray(0, f.laenge), p);
        p += f.laenge;
      }
    });
    b[b.length - 1] = 0x1a;
    return b;
  }

  function ringFl(r) { let s = 0; for (let i = 1; i < r.length; i++) s += (r[i][0] - r[i - 1][0]) * (r[i][1] + r[i - 1][1]); return s; } // >0 im Uhrzeigersinn
  function shp(geoms, typ) {
    // typ: 1 Punkt, 3 Linie, 5 Fläche
    const inhalte = geoms.map(g => {
      if (typ === 1) { const c = new DataView(new ArrayBuffer(20)); c.setInt32(0, 1, true); c.setFloat64(4, g.coordinates[0], true); c.setFloat64(12, g.coordinates[1], true); return { c, box: [g.coordinates[0], g.coordinates[1], g.coordinates[0], g.coordinates[1]] }; }
      let teile;
      if (typ === 3) teile = g.type === 'LineString' ? [g.coordinates] : g.coordinates;
      else {
        const polys = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
        teile = [];
        for (const p of polys) p.forEach((r, i) => {
          r = bereinigen(r);
          if (r.length && (r[0][0] !== r[r.length - 1][0] || r[0][1] !== r[r.length - 1][1])) r.push(r[0].slice());
          const cw = ringFl(r) > 0;
          teile.push((i === 0) === cw ? r : r.slice().reverse()); // außen im Uhrzeigersinn, Löcher dagegen
        });
      }
      const n = teile.reduce((s, t) => s + t.length, 0);
      const c = new DataView(new ArrayBuffer(44 + teile.length * 4 + n * 16));
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, k = 0;
      c.setInt32(0, typ, true); c.setInt32(36, teile.length, true); c.setInt32(40, n, true);
      teile.forEach((t, i) => { c.setInt32(44 + i * 4, k, true); k += t.length; });
      let o = 44 + teile.length * 4;
      for (const t of teile) for (const p of t) {
        c.setFloat64(o, p[0], true); c.setFloat64(o + 8, p[1], true); o += 16;
        x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]);
      }
      c.setFloat64(4, x0, true); c.setFloat64(12, y0, true); c.setFloat64(20, x1, true); c.setFloat64(28, y1, true);
      return { c, box: [x0, y0, x1, y1] };
    });
    const box = inhalte.reduce((b, i) => [Math.min(b[0], i.box[0]), Math.min(b[1], i.box[1]), Math.max(b[2], i.box[2]), Math.max(b[3], i.box[3])], [Infinity, Infinity, -Infinity, -Infinity]);
    const kopf = laenge => { const h = new DataView(new ArrayBuffer(100)); h.setInt32(0, 9994); h.setInt32(24, laenge / 2); h.setInt32(28, 1000, true); h.setInt32(32, typ, true); box.forEach((w, i) => h.setFloat64(36 + i * 8, isFinite(w) ? w : 0, true)); return h; };
    const shpLaenge = 100 + inhalte.reduce((s, i) => s + 8 + i.c.byteLength, 0);
    const shpTeile = [kopf(shpLaenge)], shx = new DataView(new ArrayBuffer(100 + inhalte.length * 8));
    new Uint8Array(shx.buffer).set(new Uint8Array(kopf(100 + inhalte.length * 8).buffer));
    let pos = 100;
    inhalte.forEach((i, n) => {
      const r = new DataView(new ArrayBuffer(8)); r.setInt32(0, n + 1); r.setInt32(4, i.c.byteLength / 2);
      shpTeile.push(r, i.c);
      shx.setInt32(100 + n * 8, pos / 2); shx.setInt32(104 + n * 8, i.c.byteLength / 2);
      pos += 8 + i.c.byteLength;
    });
    const zus = new Uint8Array(shpLaenge); let o = 0;
    for (const t of shpTeile) { zus.set(new Uint8Array(t.buffer), o); o += t.byteLength; }
    return { shp: zus, shx: new Uint8Array(shx.buffer) };
  }

  const ANTRAG_FELDER = ['name', 'flaeche_ha', 'kultur', 'art'];
  function shapeDateien(features, opt) {
    const epsg = +(opt.kbs || 4326), tr = umrechner(epsg), prj = KBS.zuWkt(epsg);
    const liste = multiZerlegen(features);
    const gruppen = [['flaechen', 5, liste.filter(f => istFlaeche(f.geometry))], ['linien', 3, liste.filter(f => istLinie(f.geometry))], ['punkte', 1, liste.filter(f => istPunkt(f.geometry))]].filter(g => g[2].length);
    const name = (opt.name || 'feldforst').replace(/[^A-Za-z0-9_-]+/g, '_');
    const dateien = [];
    for (const [teil, typ, fs] of gruppen) {
      const n = gruppen.length > 1 || opt.immerTeil ? name + '_' + teil : name;
      const { shp: s, shx } = shp(fs.map(f => geomUm(f.geometry, tr)), typ);
      const zeilen = fs.map(f => { const p = flach(f.properties); if (opt.nurGrundfelder) return Object.fromEntries(ANTRAG_FELDER.filter(k => k in p).map(k => [k, p[k]])); return p; });
      dateien.push({ name: n + '.shp', daten: s }, { name: n + '.shx', daten: shx }, { name: n + '.dbf', daten: dbf(zeilen) }, { name: n + '.prj', daten: prj }, { name: n + '.cpg', daten: 'UTF-8' });
    }
    return dateien;
  }
  const shape = (features, opt) => ZIP.schreiben(shapeDateien(features, opt));

  // Prüfung für Antragsprogramme der Länder (z. B. DIANAweb: max. 500 Geometrien, 1.500 Stützpunkte)
  function antragPruefen(features) {
    const hinweise = [];
    const fl = multiZerlegen(features).filter(f => istFlaeche(f.geometry));
    const rest = features.length - fl.length;
    if (!fl.length) hinweise.push('Keine Flächen ausgewählt – Antragsprogramme erwarten Flächen (Polygone).');
    if (rest > 0) hinweise.push(rest + ' Linien/Punkte werden nicht mit ausgegeben.');
    if (fl.length > 500) hinweise.push(fl.length + ' Flächen: manche Antragsprogramme (z. B. DIANAweb) nehmen höchstens 500 pro Datei.');
    const viele = fl.filter(f => (f.geometry.type === 'Polygon' ? f.geometry.coordinates : f.geometry.coordinates.flat()).reduce((s, r) => s + r.length, 0) > 1500).length;
    if (viele) hinweise.push(viele + ' Fläche(n) mit mehr als 1.500 Stützpunkten: vorher vereinfachen.');
    return { features: fl, hinweise };
  }

  // ---------- ISO-XML ----------
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function ddiFuer(einheit) {
    const e = (einheit || '').toLowerCase().replace(/\s/g, '');
    if (e === 'kg/ha') return { ddi: 6, f: 100 };
    if (e === 't/ha') return { ddi: 6, f: 100000 };
    if (e === 'l/ha') return { ddi: 1, f: 100 };
    if (e === 'm³/ha' || e === 'm3/ha') return { ddi: 1, f: 100000 };
    if (/(stück|körner|koerner|k)\/m²|\/m2/.test(e)) return { ddi: 11, f: 1000 };
    if (/(stück|körner|koerner)\/ha/.test(e)) return { ddi: 11, f: 0.1 };
    return null;
  }
  // opt.version: 4 (Leitlinien als GGP/GPN) oder 3 (Leitlinien als LSG Typ 5). Gegen die XSD V4-3 und V3-3 geprüft.
  function isoxml(features, opt) {
    const v4 = +(opt.version || 4) !== 3;
    const hinweise = [];
    const bez = t => esc([...String(t)].slice(0, 32).join('')); // Bezeichnungen: höchstens 32 Zeichen
    let liste = multiZerlegen(features);
    // doppelt eingelesene Objekte nur einmal ausgeben
    const schon = new Set(), vorher = liste.length;
    liste = liste.filter(f => { const p = f.properties || {}, k = JSON.stringify([f.geometry, p.name, p.art, p.wert]); return !schon.has(k) && schon.add(k); });
    if (liste.length < vorher) hinweise.push((vorher - liste.length) + ' doppelte Objekte weggelassen.');
    // berechnete Spuren und Wenden rechnet das Terminal selbst; A/B-Punkte stecken schon in der Leitlinie
    const berechnet = f => istLinie(f.geometry) && ['spur', 'wende', 'vorgewende'].includes((f.properties || {}).art);
    if (liste.some(berechnet)) hinweise.push('Berechnete Spuren, Umfahrten und Wenden sind nicht enthalten. Das Terminal berechnet sie aus Referenzlinie und Arbeitsbreite.');
    liste = liste.filter(f => !berechnet(f) && !(istPunkt(f.geometry) && (f.properties || {}).spurlinie));
    const zahl7 = z => (Math.round(z * 1e9) / 1e9).toFixed(9).replace(/0+$/, '').replace(/\.$/, '');
    const pnt = (c, a) => '<PNT A="' + (a || 2) + '" C="' + zahl7(c[1]) + '" D="' + zahl7(c[0]) + '"/>';
    const ring = (r, a) => { r = bereinigen(r); if (r.length > 1 && r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1]) r = r.slice(0, -1); return '<LSG A="' + a + '">' + r.map(c => pnt(c)).join('') + '</LSG>'; };
    const polys = g => g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
    const pln = (g, a) => polys(g).map(p => '<PLN A="' + a + '">' + p.map((r, i) => ring(r, i ? 2 : 1)).join('') + '</PLN>').join('');
    const flaecheM2 = g => Math.round(polys(g).reduce((s, p) => s + p.reduce((t, r, i) => t + Math.abs(KBS.ringFlaeche(r, r[0][0])) * (i ? -1 : 1), 0), 0));

    const fl = liste.filter(f => istFlaeche(f.geometry));
    // Teilflächen mit Menge in bekannter Einheit -> Applikationskarte, alle anderen Flächen -> Schläge
    const hatMenge = f => f.properties && f.properties.wert !== undefined && f.properties.wert !== null && f.properties.wert !== '' && ddiFuer(f.properties.einheit);
    const zonen = fl.filter(f => hatMenge(f) && !['schlag', 'bestand'].includes(f.properties.art));
    const ohneEinheit = fl.filter(f => f.properties && f.properties.art === 'teilflaeche' && !hatMenge(f)).length;
    if (ohneEinheit) hinweise.push(ohneEinheit + ' Teilflächen ohne Menge in kg/ha, t/ha, l/ha oder Körner/m² wurden als einfache Flächen ausgegeben.');
    // Teile eines Felds (Hindernis, Vorgewende …) kommen in den Schlag, zu dem sie gehören
    const TEIL = v4 ? { hindernis: 6, wasser: 3, gebaeude: 4, weg: 5, vorgewende: 10, pufferzone: 11, windschutz: 12 } : { hindernis: 6, wasser: 3, gebaeude: 4, weg: 5 };
    const artVon = f => (f.properties || {}).art;
    let grenzen = fl.filter(f => !zonen.includes(f));
    if (!v4) {
      const weg = grenzen.filter(f => ['vorgewende', 'pufferzone', 'windschutz'].includes(artVon(f)));
      if (weg.length) { hinweise.push('Version 3 kennt keine Vorgewendeflächen, sie wurden weggelassen.'); grenzen = grenzen.filter(f => !weg.includes(f)); }
    }
    const felder = grenzen.filter(f => !(artVon(f) in TEIL));
    const heimat = (koord, max) => { let b = -1, d = max; felder.forEach((f, i) => { const a = SPUREN.abstandZumFeld(koord, f.geometry.coordinates); if (a < d) { d = a; b = i; } }); return b; };
    const inhalt = felder.map(() => []);
    grenzen = grenzen.filter(f => { const i = artVon(f) in TEIL ? heimat(f.geometry.coordinates[0], 1) : -1; if (i >= 0) inhalt[i].push(f); return i < 0; });
    const linien = liste.filter(f => istLinie(f.geometry));
    const punkte = liste.filter(f => istPunkt(f.geometry));
    const out = ['<?xml version="1.0" encoding="UTF-8"?>', '<ISO11783_TaskData VersionMajor="' + (v4 ? 4 : 3) + '" VersionMinor="' + (v4 ? 2 : 3) + '" ManagementSoftwareManufacturer="Feld und Forst" ManagementSoftwareVersion="1.0"' + (v4 ? '' : ' TaskControllerManufacturer="" TaskControllerVersion=""') + ' DataTransferOrigin="1">'];
    const produkte = [];
    const pdtId = n => { let i = produkte.indexOf(n); if (i < 0) { produkte.push(n); i = produkte.length - 1; } return 'PDT' + (i + 1); };
    const pfd = [];
    const kulturen = [];
    const ctpId = n => { let i = kulturen.indexOf(n); if (i < 0) { kulturen.push(n); i = kulturen.length - 1; } return 'CTP' + (i + 1); };
    const LSG = { fahrgasse: 3, rueckegasse: 3, probenahme: 4, spurlinie: 5, drainage: 6, zaun: 7 };
    let nLeit = 0, nLeitLose = 0;
    // Leitlinie: AB bei zwei Punkten (oder als AB gekennzeichnet), sonst Kurve
    const leitlinie = f => {
      const p = f.properties || {}, name = p.name || 'Spurlinie';
      let k = f.geometry.coordinates.filter((c, i, l) => !i || c[0] !== l[i - 1][0] || c[1] !== l[i - 1][1]);
      if (k.length < 2) { hinweise.push('Spurlinie „' + name + '“ hat keine Länge und wurde weggelassen.'); return ''; }
      if (p.WaylineType === 0) k = [k[0], k[k.length - 1]];
      nLeit++;
      if (!v4) return '<LSG A="5" B="' + bez(name) + '">' + k.map(c => pnt(c)).join('') + '</LSG>';
      return '<GGP A="GGP' + nLeit + '" B="' + bez(name) + '"><GPN A="GPN' + nLeit + '" B="' + bez(name) + '" C="' + (k.length === 2 ? 1 : 3) + '" E="1" F="1"><LSG A="5">' +
        k.map((c, i) => pnt(c, i === 0 ? 6 : i === k.length - 1 ? 7 : 9)).join('') + '</LSG></GPN></GGP>';
    };
    const linieXml = f => artVon(f) === 'spurlinie' ? leitlinie(f) : '<LSG A="' + (LSG[artVon(f)] || 3) + '"' + ((f.properties || {}).name ? ' B="' + bez(f.properties.name) + '"' : '') + '>' + f.geometry.coordinates.map(x => pnt(x)).join('') + '</LSG>';
    const punktXml = f => '<PNT A="' + (v4 && artVon(f) === 'hindernis' ? 5 : 2) + '"' + ((f.properties || {}).name ? ' B="' + bez(f.properties.name) + '"' : '') + ' C="' + zahl7(f.geometry.coordinates[1]) + '" D="' + zahl7(f.geometry.coordinates[0]) + '"/>';
    const lose = [];
    for (const f of [...linien, ...punkte]) {
      const i = istLinie(f.geometry) ? heimat(f.geometry.coordinates, artVon(f) === 'spurlinie' ? 50 : 1) : heimat([f.geometry.coordinates, f.geometry.coordinates], 1);
      (i >= 0 ? inhalt[i] : lose).push(f);
      if (i < 0 && artVon(f) === 'spurlinie') nLeitLose++;
    }
    if (nLeitLose) hinweise.push(nLeitLose + ' Spurlinie(n) ohne passende Feldgrenze. Viele Terminals brauchen die Grenze, bitte die Ebene mit dem Feld auch anhaken.');
    const teil = f => istFlaeche(f.geometry) ? pln(f.geometry, TEIL[artVon(f)]) : istLinie(f.geometry) ? linieXml(f) : punktXml(f);
    const reihe = f => istFlaeche(f.geometry) ? 0 : istLinie(f.geometry) ? (artVon(f) === 'spurlinie' && v4 ? 3 : 1) : 2; // PLN, LSG, PNT, GGP
    const teile = l => [...l].sort((x, y) => reihe(x) - reihe(y)).map(teil).join('');
    grenzen.forEach((f, i) => {
      const p = f.properties || {}, k = felder.indexOf(f);
      pfd.push('<PFD A="PFD' + (i + 1) + '" C="' + bez(p.name || 'Fläche ' + (i + 1)) + '" D="' + flaecheM2(f.geometry) + '"' + (p.kultur ? ' G="' + ctpId(String(p.kultur)) + '"' : '') + '>' + pln(f.geometry, TEIL[p.art] || 1) + (k >= 0 ? teile(inhalt[k]) : '') + '</PFD>');
    });
    if (lose.length) pfd.push('<PFD A="PFD' + (pfd.length + 1) + '" C="Linien und Punkte" D="0">' + teile(lose) + '</PFD>');
    if (nLeit) hinweise.push(nLeit + (nLeit === 1 ? ' Leitlinie' : ' Leitlinien') + ' in Version ' + (v4 ? 4 : 3) + ' ausgegeben. Die Arbeitsbreite stellst du am Terminal ein.');
    let tsk = '';
    if (zonen.length) {
      const gruppen = new Map();
      let ohne = 0;
      for (const f of zonen) {
        const p = f.properties, d = ddiFuer(p.einheit);
        if (!d) { ohne++; continue; }
        const k = d.ddi + '|' + Math.round(+p.wert * d.f) + '|' + (p.produkt || '');
        if (!gruppen.has(k)) gruppen.set(k, { d, roh: Math.round(+p.wert * d.f), produkt: p.produkt || opt.produkt || 'Produkt', wert: p.wert, einheit: p.einheit, fs: [] });
        gruppen.get(k).fs.push(f);
      }
      const g = [...gruppen.values()];
      if (g.length > 254) { hinweise.push('Mehr als 254 verschiedene Mengen: nur die ersten 254 Zonen ausgegeben. Werte vorher runden.'); g.length = 254; }
      tsk = '<TSK A="TSK1" B="' + bez(opt.name || 'Applikationskarte') + '"' + (grenzen.length === 1 ? ' E="PFD1"' : '') + ' G="1">' +
        g.map((z, i) => '<TZN A="' + (i + 1) + '" B="' + bez(z.wert + ' ' + z.einheit) + '"><PDV A="' + z.d.ddi.toString(16).toUpperCase().padStart(4, '0') + '" B="' + z.roh + '" C="' + pdtId(z.produkt) + '"/>' + z.fs.map(f => pln(f.geometry, 2)).join('') + '</TZN>').join('') + '</TSK>';
    }
    kulturen.forEach((n, i) => out.push('<CTP A="CTP' + (i + 1) + '" B="' + bez(n) + '"/>'));
    produkte.forEach((n, i) => out.push('<PDT A="PDT' + (i + 1) + '" B="' + bez(n) + '"/>'));
    out.push(...pfd);
    if (tsk) out.push(tsk);
    out.push('</ISO11783_TaskData>');
    return { blob: ZIP.schreiben([{ name: 'TASKDATA/TASKDATA.XML', daten: out.join('\n') }]), hinweise };
  }

  window.SCHREIBEN = { geojson, csv, shape, shapeDateien, isoxml, antragPruefen, wkt };
})();

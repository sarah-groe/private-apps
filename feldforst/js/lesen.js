// Dateien einlesen: ISO-XML, Shape, GeoJSON, KML/KMZ, GPX, StanForD 2010 (HPR), ELDAT/allgemeines XML, GML, CSV.
// Ergebnis: Ebenen {name, quelle, format, features (GeoJSON, WGS84), hinweise:[]}
(function () {
  const td = new TextDecoder();
  const MAX_PUNKTE = 100000;

  // ---------- Hilfen ----------
  const endung = n => (n.match(/\.([^.\/]+)$/) || [, ''])[1].toLowerCase();
  const basis = n => n.replace(/^.*\//, '').replace(/\.[^.]+$/, '');
  const ordner = n => n.includes('/') ? n.replace(/\/[^\/]*$/, '') : '';
  const rund = z => Math.round(z * 1e8) / 1e8;
  const zahl = s => {
    if (s === null || s === undefined) return NaN;
    if (typeof s === 'number') return s;
    let t = String(s).trim().replace(/\s/g, '');
    if (t.includes(',') && !t.includes('.')) t = t.replace(',', '.');
    return t === '' ? NaN : Number(t);
  };

  function text(daten) {
    let b = daten;
    if (b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf) b = b.subarray(3);
    const anfang = td.decode(b.subarray(0, 200));
    const enc = (anfang.match(/encoding=["']([\w-]+)["']/i) || [])[1];
    if (enc && !/utf-?8/i.test(enc)) { try { return new TextDecoder(enc).decode(b); } catch {} }
    try { return new TextDecoder('utf-8', { fatal: true }).decode(b); }
    catch { return new TextDecoder('windows-1252').decode(b); }
  }
  function xml(daten) {
    const doc = new DOMParser().parseFromString(typeof daten === 'string' ? daten : text(daten), 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('XML-Datei ist fehlerhaft');
    return doc;
  }
  const kinder = (el, name) => [...el.children].filter(k => k.localName === name);
  const kind = (el, name) => [...el.children].find(k => k.localName === name);
  const alle = (el, name) => [...el.getElementsByTagName('*')].filter(k => k.localName === name);
  const blatt = el => el.children.length === 0;

  function umrechner(d) {
    if (!d || (d.typ === 'geo' && !d.dhdn)) return (x, y) => [rund(x), rund(y)];
    return (x, y) => { const r = KBS.zuWgs(x, y, d); return [rund(r[0]), rund(r[1])]; };
  }
  // Koordinatensystem bestimmen: eigenes, sonst Auswahl, sonst raten
  function bestimmeKbs(eigenes, x, y, opt) {
    if (eigenes) return eigenes;
    if (opt.kbs && opt.kbs !== 'auto') return KBS.def(+opt.kbs);
    const g = KBS.raten(x, y);
    if (g) return KBS.def(g);
    throw new Error('Koordinatensystem nicht erkennbar (z. B. UTM ohne Zonenangabe). Bitte oben unter „Koordinatensystem“ wählen und erneut einlesen.');
  }
  const feature = (geometry, properties) => ({ type: 'Feature', geometry, properties: properties || {} });
  const ebene = (name, quelle, format, features, hinweise) => ({ name, quelle, format, features, hinweise: hinweise || [] });

  // Geometrie mit Umrechnung abbilden
  function geomUm(g, tr) {
    const p = c => tr(c[0], c[1]);
    const r = l => l.map(p);
    switch (g.type) {
      case 'Point': return { type: g.type, coordinates: p(g.coordinates) };
      case 'MultiPoint': case 'LineString': return { type: g.type, coordinates: r(g.coordinates) };
      case 'MultiLineString': case 'Polygon': return { type: g.type, coordinates: g.coordinates.map(r) };
      case 'MultiPolygon': return { type: g.type, coordinates: g.coordinates.map(q => q.map(r)) };
      case 'GeometryCollection': return { type: g.type, geometries: g.geometries.map(x => geomUm(x, tr)) };
    }
    return null;
  }
  function ersteKoord(g) {
    let c = g.coordinates || (g.geometries && g.geometries[0] && ersteKoord(g.geometries[0]));
    while (Array.isArray(c) && Array.isArray(c[0])) c = c[0];
    return c;
  }

  // ---------- Shape ----------
  function ringFl(r) { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[i][0] - r[j][0]) * (r[i][1] + r[j][1]); return s / 2; } // >0 = im Uhrzeigersinn
  function imRing(pt, r) {
    let in_ = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      if ((r[i][1] > pt[1]) !== (r[j][1] > pt[1]) && pt[0] < (r[j][0] - r[i][0]) * (pt[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) in_ = !in_;
    }
    return in_;
  }
  function ringeZuPolygon(ringe) {
    // Verschachtelung über Enthaltensein bestimmen (robust, auch bei falscher Drehrichtung):
    // gerade Tiefe = Außenring, ungerade Tiefe = Loch im kleinsten umgebenden Außenring
    const liste = ringe.filter(r => r.length >= 4).map(r => ({ r, a: Math.abs(ringFl(r)) })).sort((x, y) => y.a - x.a);
    const polys = [], fertig = [];
    for (const x of liste) {
      const um = fertig.filter(y => imRing(x.r[0], y.r));
      x.tiefe = um.length;
      if (x.tiefe % 2 === 0) { x.poly = [x.r]; polys.push(x.poly); }
      else { const eltern = um.filter(y => y.tiefe === x.tiefe - 1).pop(); eltern.poly.push(x.r); }
      fertig.push(x);
    }
    // GeoJSON: außen gegen den Uhrzeigersinn, Löcher im Uhrzeigersinn
    for (const p of polys) p.forEach((r, i) => { const cw = ringFl(r) > 0; if ((i === 0) === cw) r.reverse(); });
    return polys.length === 1 ? { type: 'Polygon', coordinates: polys[0] } : { type: 'MultiPolygon', coordinates: polys };
  }

  function shpLesen(puffer) {
    const v = new DataView(puffer.buffer, puffer.byteOffset, puffer.byteLength);
    const geoms = [];
    let p = 100;
    while (p + 12 <= v.byteLength) {
      const laenge = v.getInt32(p + 4) * 2;
      const c = p + 8;
      p = c + laenge;
      const typ = v.getInt32(c, true);
      const bt = typ % 10;
      if (typ === 0) { geoms.push(null); continue; }
      if (bt === 1) { geoms.push({ type: 'Point', coordinates: [v.getFloat64(c + 4, true), v.getFloat64(c + 12, true)] }); continue; }
      if (bt === 8) {
        const n = v.getInt32(c + 36, true), pts = [];
        for (let i = 0; i < n; i++) pts.push([v.getFloat64(c + 40 + i * 16, true), v.getFloat64(c + 48 + i * 16, true)]);
        geoms.push({ type: 'MultiPoint', coordinates: pts }); continue;
      }
      if (bt === 3 || bt === 5) {
        const np = v.getInt32(c + 36, true), n = v.getInt32(c + 40, true);
        const teile = []; for (let i = 0; i < np; i++) teile.push(v.getInt32(c + 44 + i * 4, true));
        const o = c + 44 + np * 4, ringe = [];
        for (let i = 0; i < np; i++) {
          const ende = i + 1 < np ? teile[i + 1] : n, r = [];
          for (let k = teile[i]; k < ende; k++) r.push([v.getFloat64(o + k * 16, true), v.getFloat64(o + k * 16 + 8, true)]);
          ringe.push(r);
        }
        if (bt === 3) geoms.push(ringe.length === 1 ? { type: 'LineString', coordinates: ringe[0] } : { type: 'MultiLineString', coordinates: ringe });
        else geoms.push(ringeZuPolygon(ringe));
        continue;
      }
      geoms.push(null); // MultiPatch u. a.
    }
    return geoms;
  }

  function dbfLesen(b, cpg) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const anzahl = v.getUint32(4, true), kopf = v.getUint16(8, true), satz = v.getUint16(10, true);
    const felder = [];
    for (let p = 32; p < kopf - 1 && b[p] !== 0x0d; p += 32) {
      let name = ''; for (let i = 0; i < 11 && b[p + i]; i++) name += String.fromCharCode(b[p + i]);
      felder.push({ name: name.trim(), typ: String.fromCharCode(b[p + 11]), laenge: b[p + 16] });
    }
    let dec;
    const enc = cpg ? cpg.trim().toLowerCase() : '';
    if (/utf-?8/.test(enc)) dec = new TextDecoder('utf-8');
    else if (/1252|ansi/.test(enc)) dec = new TextDecoder('windows-1252');
    else if (/8859-?1|latin/.test(enc)) dec = new TextDecoder('iso-8859-1');
    else { try { new TextDecoder('utf-8', { fatal: true }).decode(b.subarray(kopf)); dec = new TextDecoder('utf-8'); } catch { dec = new TextDecoder('windows-1252'); } }
    const zeilen = [];
    for (let r = 0; r < anzahl; r++) {
      let p = kopf + r * satz;
      if (p + satz > b.length) break;
      const geloescht = b[p] === 0x2a; p++;
      const z = {};
      for (const f of felder) {
        const roh = dec.decode(b.subarray(p, p + f.laenge)).replace(/\0/g, '').trim(); p += f.laenge;
        if (f.typ === 'N' || f.typ === 'F') z[f.name] = roh === '' || isNaN(+roh) ? null : +roh;
        else if (f.typ === 'L') z[f.name] = /^[YyTtJj]/.test(roh) ? true : /^[NnFf]/.test(roh) ? false : null;
        else if (f.typ === 'D') z[f.name] = /^\d{8}$/.test(roh) ? roh.slice(0, 4) + '-' + roh.slice(4, 6) + '-' + roh.slice(6) : roh || null;
        else z[f.name] = roh;
      }
      z.__geloescht = geloescht;
      zeilen.push(z);
    }
    return zeilen;
  }

  function shapeLesen(gruppe, opt) {
    const geoms = shpLesen(gruppe.shp.daten);
    const zeilen = gruppe.dbf ? dbfLesen(gruppe.dbf.daten, gruppe.cpg && td.decode(gruppe.cpg.daten)) : [];
    const hinweise = [];
    const eigen = gruppe.prj ? KBS.ausWkt(td.decode(gruppe.prj.daten)) : null;
    if (gruppe.prj && !eigen) hinweise.push('Koordinatensystem aus .prj nicht unterstützt – es wurde geraten bzw. die Auswahl genutzt.');
    if (!gruppe.dbf) hinweise.push('Keine .dbf-Datei – nur Geometrien ohne Sachdaten.');
    const erste = geoms.find(Boolean);
    if (!erste) return ebene(basis(gruppe.shp.name), gruppe.shp.name, 'Shape', [], ['Keine Geometrien gefunden']);
    const c = ersteKoord(erste);
    const tr = umrechner(bestimmeKbs(eigen, c[0], c[1], opt));
    const features = [];
    geoms.forEach((g, i) => {
      const z = zeilen[i] || {};
      if (!g || z.__geloescht) return;
      delete z.__geloescht;
      features.push(feature(geomUm(g, tr), z));
    });
    return ebene(basis(gruppe.shp.name), gruppe.shp.name, 'Shape', features, hinweise);
  }

  // ---------- GeoJSON ----------
  function geojsonLesen(datei, opt) {
    const j = JSON.parse(text(datei.daten));
    let fs;
    if (j.type === 'FeatureCollection') fs = j.features || [];
    else if (j.type === 'Feature') fs = [j];
    else if (j.type && j.coordinates) fs = [feature(j, {})];
    else throw new Error('Keine GeoJSON-Datei');
    const eigen = j.crs && j.crs.properties ? KBS.ausName(j.crs.properties.name) : null;
    const mit = fs.find(f => f.geometry);
    if (!mit) return ebene(basis(datei.name), datei.name, 'GeoJSON', [], ['Keine Geometrien']);
    const c = ersteKoord(mit.geometry);
    const tr = umrechner(bestimmeKbs(eigen, c[0], c[1], opt));
    const features = fs.filter(f => f.geometry).map(f => feature(geomUm(f.geometry, tr), Object.assign({}, f.properties)));
    return ebene(basis(datei.name), datei.name, 'GeoJSON', features);
  }

  // ---------- WKT ----------
  function wktLesen(s) {
    s = String(s).trim().replace(/^SRID=\d+;/i, '');
    const m = s.match(/^(MULTIPOLYGON|MULTILINESTRING|MULTIPOINT|POLYGON|LINESTRING|POINT)\s*(Z|M|ZM)?\s*(\(.*\))$/i);
    if (!m) return null;
    const typ = m[1].toUpperCase();
    let pos = 0; const t = m[3];
    function liste() { // rekursiv: ( ... )
      const erg = []; pos++; // '('
      while (pos < t.length) {
        while (t[pos] === ' ' || t[pos] === ',') pos++;
        if (t[pos] === '(') erg.push(liste());
        else if (t[pos] === ')') { pos++; return erg; }
        else {
          let e = pos; while (e < t.length && t[e] !== ',' && t[e] !== ')') e++;
          const z = t.slice(pos, e).trim().split(/\s+/).map(Number);
          erg.push([z[0], z[1]]); pos = e;
        }
      }
      return erg;
    }
    let k = liste();
    const map = { POINT: 'Point', LINESTRING: 'LineString', POLYGON: 'Polygon', MULTIPOINT: 'MultiPoint', MULTILINESTRING: 'MultiLineString', MULTIPOLYGON: 'MultiPolygon' };
    if (typ === 'POINT') k = k[0];
    if (typ === 'MULTIPOINT') k = k.map(x => Array.isArray(x[0]) ? x[0] : x);
    return { type: map[typ], coordinates: k };
  }

  // ---------- CSV ----------
  function csvZeilen(t) {
    const erste = t.split(/\r?\n/)[0];
    const trenner = [';', '\t', ','].sort((a, b) => erste.split(b).length - erste.split(a).length)[0];
    const zeilen = []; let z = [], f = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const ch = t[i];
      if (q) { if (ch === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
      else if (ch === '"') q = true;
      else if (ch === trenner) { z.push(f); f = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; z.push(f); f = ''; if (z.some(x => x !== '')) zeilen.push(z); z = []; }
      else f += ch;
    }
    z.push(f); if (z.some(x => x !== '')) zeilen.push(z);
    return zeilen;
  }
  const LAT = /^(lat|latitude|breite|breitengrad|geo_?breite|lat_?wgs84|y_?wgs84|gps_?lat)$/i;
  const LON = /^(lon|lng|long|longitude|laenge|länge|laengengrad|längengrad|geo_?laenge|lon_?wgs84|x_?wgs84|gps_?lon)$/i;
  const RW = /^(rechtswert|rw|x|easting|ostwert|east|x_?koord(inate)?|xcoord|x_?utm|utm_?x|e)$/i;
  const HW = /^(hochwert|hw|y|northing|nordwert|north|y_?koord(inate)?|ycoord|y_?utm|utm_?y|n)$/i;
  const WKT = /^(wkt|geometrie|geometry|geom|the_geom|shape)$/i;

  function csvLesen(datei, opt) {
    const zeilen = csvZeilen(text(datei.daten));
    if (zeilen.length < 2) throw new Error('CSV ohne Daten');
    const kopf = zeilen[0].map(h => h.trim());
    const finde = re => kopf.findIndex(h => re.test(h));
    let iX = finde(LON), iY = finde(LAT), geo = true;
    if (iX < 0 || iY < 0) { iX = finde(RW); iY = finde(HW); geo = false; }
    const iW = finde(WKT);
    if ((iX < 0 || iY < 0) && iW < 0) throw new Error('Keine Koordinatenspalten gefunden (z. B. lat/lon, Rechtswert/Hochwert oder WKT)');
    const daten = zeilen.slice(1);
    let tr = null;
    const features = [];
    for (const z of daten) {
      let g;
      if (iW >= 0 && z[iW] && /^\s*(SRID|POINT|LINE|POLY|MULTI)/i.test(z[iW])) g = wktLesen(z[iW]);
      else if (iX >= 0) { const x = zahl(z[iX]), y = zahl(z[iY]); if (isNaN(x) || isNaN(y)) continue; g = { type: 'Point', coordinates: [x, y] }; }
      if (!g) continue;
      if (!tr) { const c = ersteKoord(g); tr = umrechner(bestimmeKbs(geo && iW < 0 ? KBS.def(4326) : null, c[0], c[1], opt)); }
      const p = {};
      kopf.forEach((h, i) => { if (i === iW || i === iX || i === iY || !h) return; const s = (z[i] || '').trim(); const n = zahl(s); p[h] = s !== '' && !isNaN(n) && /^-?[\d.,\s]+$/.test(s) ? n : s; });
      features.push(feature(geomUm(g, tr), p));
    }
    return ebene(basis(datei.name), datei.name, 'CSV', features);
  }

  // ---------- KML / GPX ----------
  function kmlKoord(s) { return s.trim().split(/\s+/).map(t => t.split(',').map(Number)).filter(c => !isNaN(c[0]) && !isNaN(c[1])).map(c => [rund(c[0]), rund(c[1])]); }
  function kmlGeom(el) {
    switch (el.localName) {
      case 'Point': return [{ type: 'Point', coordinates: kmlKoord(kind(el, 'coordinates').textContent)[0] }];
      case 'LineString': return [{ type: 'LineString', coordinates: kmlKoord(kind(el, 'coordinates').textContent) }];
      case 'Polygon': {
        const ringe = [];
        for (const b of [...kinder(el, 'outerBoundaryIs'), ...kinder(el, 'innerBoundaryIs')]) { const lr = alle(b, 'coordinates')[0]; if (lr) ringe.push(kmlKoord(lr.textContent)); }
        return [{ type: 'Polygon', coordinates: ringe }];
      }
      case 'MultiGeometry': return [...el.children].flatMap(kmlGeom);
    }
    return [];
  }
  // Feldexport von Fendt/AGCO (Field_*.kml mit Field_*.ini): Feldgrenze, Spurlinien und Hindernisse liegen gemeinsam in einer Datei
  // und die Grenze ist als Linie gespeichert. Daraus werden zwei Ebenen: das Feld als Fläche und die Spurlinien.
  function feldexport(datei, features, stile, ini) {
    const stil = f => stile.get(f.properties) || '';
    if (!features.some(f => f.properties.MapType !== undefined && /^(Boundary|Wayline)Style$/.test(stil(f)))) return null;
    const name = (ini && ini.name) || basis(datei.name).replace(/^Field_/i, '').replace(/_/g, ' ');
    const feld = [], spuren = [];
    let spur = '';
    for (const f of features) {
      const p = f.properties, s = stil(f), linie = f.geometry.type === 'LineString';
      if (/^(Boundary|AreaObstacle|WorkedArea)Style$/.test(s) && linie && f.geometry.coordinates.length > 2) {
        const r = f.geometry.coordinates, a = r[0], b = r[r.length - 1];
        f.geometry = { type: 'Polygon', coordinates: [a[0] === b[0] && a[1] === b[1] ? r : [...r, a]] };
      }
      if (s === 'BoundaryStyle') { p.art = 'schlag'; p.name = p.name || name; feld.push(f); }
      else if (s === 'WorkedAreaStyle') { p.art = 'flaeche'; p.name = p.name || 'Bearbeitete Fläche'; feld.push(f); }
      else if (s === 'AreaObstacleStyle' || s === 'Caution') { p.art = 'hindernis'; feld.push(f); }
      else if (s === 'WaylineStyle') { p.art = 'spurlinie'; spur = p.name = p.name || 'Spurlinie'; spuren.push(f); }
      else if (/^Paddle[AB]$/.test(s)) { p.art = 'punkt'; p.name = p.name || s.slice(-1); if (spur) p.spurlinie = spur; spuren.push(f); }
      else feld.push(f);
    }
    const n = spuren.filter(f => f.properties.art === 'spurlinie').length;
    const ebenen = [];
    if (feld.length) ebenen.push(ebene(name, datei.name, 'KML', feld));
    if (spuren.length) ebenen.push(Object.assign(ebene(name + ' – Spurlinien', datei.name, 'KML', spuren, [n + (n === 1 ? ' Referenzlinie' : ' Referenzlinien') + ' aus der Datei. Die parallelen Spuren daneben stehen nicht in der Datei.']), { farbe: '#d9480f' }));
    return ebenen;
  }
  // .ini neben der .kml: enthält nur Angaben wie den Feldnamen, keine Linien
  function iniLesen(datei) {
    const m = td.decode(datei.daten).match(/^\s*NAME\s*=\s*"?([^"\r\n]*)/im);
    return { name: m ? m[1].trim() : '' };
  }
  function kmlLesen(datei, doc, ini) {
    doc = doc || xml(datei.daten);
    const features = [], stile = new Map();
    for (const pm of alle(doc, 'Placemark')) {
      const p = {};
      const n = kind(pm, 'name'); if (n) p.name = n.textContent.trim();
      const d = kind(pm, 'description'); if (d && d.textContent.trim()) p.beschreibung = d.textContent.trim().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 500);
      for (const sd of alle(pm, 'SimpleData')) { const v = sd.textContent.trim(); p[sd.getAttribute('name')] = v !== '' && !isNaN(+v) ? +v : v; }
      for (const da of alle(pm, 'Data')) { const v = (kind(da, 'value') || {}).textContent || ''; p[da.getAttribute('name')] = v !== '' && !isNaN(+v) ? +v : v; }
      const st = kind(pm, 'styleUrl'); if (st) stile.set(p, st.textContent.trim().replace(/^.*#/, ''));
      const geoms = [...pm.children].flatMap(kmlGeom).filter(g => g.coordinates && g.coordinates.length);
      if (!geoms.length) continue;
      const typ = geoms[0].type;
      if (geoms.length > 1 && geoms.every(g => g.type === typ)) features.push(feature({ type: 'Multi' + typ, coordinates: geoms.map(g => g.coordinates) }, p));
      else geoms.forEach(g => { const q = Object.assign({}, p); stile.set(q, stile.get(p)); features.push(feature(g, q)); });
    }
    return feldexport(datei, features, stile, ini) || ebene(basis(datei.name), datei.name, 'KML', features);
  }
  function gpxLesen(datei, doc) {
    doc = doc || xml(datei.daten);
    const pt = e => [rund(+e.getAttribute('lon')), rund(+e.getAttribute('lat'))];
    const props = e => { const p = {}; for (const k of ['name', 'desc', 'ele', 'time', 'type', 'cmt']) { const x = kind(e, k); if (x) p[k === 'desc' ? 'beschreibung' : k === 'time' ? 'datum' : k] = k === 'ele' ? +x.textContent : x.textContent.trim(); } return p; };
    const features = [];
    for (const w of alle(doc, 'wpt')) features.push(feature({ type: 'Point', coordinates: pt(w) }, Object.assign(props(w), { art: 'punkt' })));
    for (const t of alle(doc, 'trk')) {
      const segs = alle(t, 'trkseg').map(s => alle(s, 'trkpt').map(pt)).filter(s => s.length > 1);
      if (segs.length) features.push(feature(segs.length === 1 ? { type: 'LineString', coordinates: segs[0] } : { type: 'MultiLineString', coordinates: segs }, props(t)));
    }
    for (const r of alle(doc, 'rte')) { const c = alle(r, 'rtept').map(pt); if (c.length > 1) features.push(feature({ type: 'LineString', coordinates: c }, props(r))); }
    return ebene(basis(datei.name), datei.name, 'GPX', features);
  }

  // ---------- ISO-XML (ISO 11783-10) ----------
  // DDI-Tabelle: nur sicher bekannte Einträge, sonst „DDI 0x…“ mit Rohwert
  const DDI = {
    1: ['Sollmenge Volumen', 0.01, 'l/ha'], 2: ['Istmenge Volumen', 0.01, 'l/ha'],
    6: ['Sollmenge Masse', 0.01, 'kg/ha'], 7: ['Istmenge Masse', 0.01, 'kg/ha'],
    11: ['Sollmenge Anzahl', 0.001, 'Stück/m²'], 12: ['Istmenge Anzahl', 0.001, 'Stück/m²'],
    67: ['Arbeitsbreite', 0.001, 'm'], 116: ['Fläche gesamt', 0.0001, 'ha'], 141: ['Arbeitsstatus', 1, ''],
  };
  function ddiInfo(ddi) { const d = DDI[ddi]; return d ? { name: d[0], faktor: d[1], einheit: d[2] } : { name: 'DDI 0x' + ddi.toString(16).toUpperCase().padStart(4, '0'), faktor: 1, einheit: '' }; }
  const rund4 = z => Math.round(z * 10000) / 10000;

  function isoLesen(dateien) {
    const map = {};
    for (const f of dateien) map[basis(f.name).toUpperCase() + '.' + endung(f.name).toUpperCase()] = f;
    const haupt = map['TASKDATA.XML'];
    const doc = xml(haupt.daten);
    const wurzel = doc.documentElement;
    // externe Dateien (XFR) einhängen
    for (const x of alle(wurzel, 'XFR')) {
      const f = map[(x.getAttribute('A') || '').toUpperCase() + '.XML'];
      if (!f) continue;
      const ext = xml(f.daten).documentElement;
      for (const k of [...ext.children]) wurzel.appendChild(doc.importNode(k, true));
    }
    const hinweise = [];
    const nachId = tag => { const m = {}; for (const e of alle(wurzel, tag)) m[e.getAttribute('A')] = e; return m; };
    const ctp = nachId('CTP'), frm = nachId('FRM'), ctr = nachId('CTR'), pdt = nachId('PDT'), pfdM = nachId('PFD');
    const bez = (m, id) => id && m[id] ? m[id].getAttribute('B') || '' : '';
    const pnt = e => [rund(+e.getAttribute('D')), rund(+e.getAttribute('C'))];
    const lsgPunkte = l => { const c = kinder(l, 'PNT').map(pnt); return c; };
    const schliessen = r => { if (r.length && (r[0][0] !== r[r.length - 1][0] || r[0][1] !== r[r.length - 1][1])) r.push(r[0].slice()); return r; };
    function plnGeom(pln) {
      const lsg = kinder(pln, 'LSG');
      const aussen = lsg.filter(l => l.getAttribute('A') === '1').map(l => schliessen(lsgPunkte(l)));
      const innen = lsg.filter(l => l.getAttribute('A') === '2').map(l => schliessen(lsgPunkte(l)));
      if (!aussen.length) return null;
      const polys = aussen.map(a => [a]);
      for (const i of innen) (polys.find(p => imRing(i[0], p[0])) || polys[0]).push(i);
      return polys.length === 1 ? { type: 'Polygon', coordinates: polys[0] } : { type: 'MultiPolygon', coordinates: polys };
    }
    const PLN_ART = { 1: 'schlag', 2: 'teilflaeche', 3: 'wasser', 4: 'gebaeude', 5: 'weg', 6: 'hindernis', 7: 'markierung', 8: 'flaeche', 9: 'schlag', 10: 'vorgewende', 11: 'pufferzone', 12: 'windschutz' };
    const LSG_ART = { 3: 'fahrgasse', 4: 'probenahme', 5: 'spurlinie', 6: 'drainage', 7: 'zaun', 8: 'markierung', 9: 'hindernis' };

    const grenzen = [], linien = [], punkte = [];
    for (const pfd of Object.values(pfdM)) {
      const basisP = { name: pfd.getAttribute('C') || '', schlag_id: pfd.getAttribute('A'), kultur: bez(ctp, pfd.getAttribute('G')), betrieb: bez(frm, pfd.getAttribute('F')), kunde: bez(ctr, pfd.getAttribute('E')) };
      if (pfd.getAttribute('D')) basisP.flaeche_iso_ha = rund4(+pfd.getAttribute('D') / 10000);
      for (const pln of kinder(pfd, 'PLN')) {
        const g = plnGeom(pln); if (!g) continue;
        const art = PLN_ART[pln.getAttribute('A')] || 'flaeche';
        grenzen.push(feature(g, Object.assign({}, basisP, { art, name: pln.getAttribute('B') || basisP.name })));
      }
      const leitName = new Map();
      alle(pfd, 'GPN').forEach(g => kinder(g, 'LSG').forEach(l => leitName.set(l, g.getAttribute('B') || '')));
      for (const l of [...kinder(pfd, 'LSG'), ...leitName.keys()]) {
        const c = lsgPunkte(l); if (c.length < 2) continue;
        linien.push(feature({ type: 'LineString', coordinates: c }, Object.assign({}, basisP, { art: LSG_ART[l.getAttribute('A')] || 'linie', name: l.getAttribute('B') || leitName.get(l) || basisP.name })));
      }
      for (const p of kinder(pfd, 'PNT')) punkte.push(feature({ type: 'Point', coordinates: pnt(p) }, Object.assign({}, basisP, { art: 'punkt', name: p.getAttribute('B') || basisP.name })));
    }

    const ebenen = [];
    const quelle = haupt.name;
    if (grenzen.length) ebenen.push(ebene('Schläge (ISO-XML)', quelle, 'ISO-XML', grenzen));
    if (linien.length) ebenen.push(ebene('Linien (ISO-XML)', quelle, 'ISO-XML', linien));
    if (punkte.length) ebenen.push(ebene('Punkte (ISO-XML)', quelle, 'ISO-XML', punkte));

    // Geräte mit fest hinterlegter Arbeitsbreite (DDI 67 tatsächlich, 68 Standard, 70 größte)
    const alleDvc = alle(wurzel, 'DVC').map(d => {
      const w = {}; for (const x of alle(d, 'DPT')) { const i = parseInt(x.getAttribute('B'), 16), v = +x.getAttribute('C'); if (v > 0) w[i] = Math.max(w[i] || 0, v); }
      return { id: d.getAttribute('A'), name: d.getAttribute('B') || '', breite: (w[67] || w[68] || w[70] || 0) / 1000 };
    });
    for (const tsk of alle(wurzel, 'TSK')) {
      const tname = tsk.getAttribute('B') || tsk.getAttribute('A');
      const pfdE = pfdM[tsk.getAttribute('E')], pfdName = pfdE ? pfdE.getAttribute('C') || '' : '';
      const zonen = {};
      const zoneWerte = tzn => kinder(tzn, 'PDV').map(pdv => {
        const ddi = parseInt(pdv.getAttribute('A'), 16), info = ddiInfo(ddi);
        return { ddi, roh: +pdv.getAttribute('B'), wert: rund4(+pdv.getAttribute('B') * info.faktor), einheit: info.einheit, groesse: info.name, produkt: bez(pdt, pdv.getAttribute('C')) };
      });
      const tzProps = (tzn, w) => {
        const p = { art: 'teilflaeche', name: tzn.getAttribute('B') || 'Zone ' + tzn.getAttribute('A'), auftrag: tname, schlag: pfdName, zone: +tzn.getAttribute('A') };
        if (w[0]) Object.assign(p, { wert: w[0].wert, einheit: w[0].einheit, groesse: w[0].groesse, produkt: w[0].produkt });
        w.slice(1).forEach((x, i) => { p['wert_' + (i + 2)] = x.wert; p['einheit_' + (i + 2)] = x.einheit; p['produkt_' + (i + 2)] = x.produkt; });
        return p;
      };
      const tz = [];
      for (const tzn of kinder(tsk, 'TZN')) {
        const w = zoneWerte(tzn); zonen[tzn.getAttribute('A')] = { tzn, w };
        for (const pln of kinder(tzn, 'PLN')) { const g = plnGeom(pln); if (g) tz.push(feature(g, tzProps(tzn, w))); }
      }
      // Raster (GRD)
      for (const grd of kinder(tsk, 'GRD')) {
        const f = map[(grd.getAttribute('G') || '').toUpperCase() + '.BIN'];
        if (!f) { hinweise.push('Rasterdatei ' + grd.getAttribute('G') + '.BIN fehlt'); continue; }
        const lat0 = +grd.getAttribute('A'), lon0 = +grd.getAttribute('B'), dlat = +grd.getAttribute('C'), dlon = +grd.getAttribute('D');
        const spalten = +grd.getAttribute('E'), reihen = +grd.getAttribute('F'), typ = +grd.getAttribute('I');
        const v = new DataView(f.daten.buffer, f.daten.byteOffset, f.daten.byteLength);
        const zone2 = zonen[grd.getAttribute('J')];
        const n2 = typ === 2 ? Math.max(1, zone2 ? zone2.w.length : 1) : 1;
        for (let r = 0; r < reihen; r++) for (let s = 0; s < spalten; s++) {
          const i = r * spalten + s;
          let p;
          if (typ === 1) {
            if (i >= v.byteLength) continue;
            const z = zonen[v.getUint8(i)]; if (!z || !z.w.length) continue;
            p = tzProps(z.tzn, z.w);
          } else {
            const o = i * 4 * n2; if (o + 4 > v.byteLength) continue;
            const roh = v.getInt32(o, true); if (!roh) continue;
            const info = zone2 && zone2.w[0] ? ddiInfo(zone2.w[0].ddi) : { faktor: 1, einheit: '', name: 'Wert' };
            p = { art: 'teilflaeche', name: 'Rasterzelle', auftrag: tname, schlag: pfdName, wert: rund4(roh * info.faktor), einheit: info.einheit, groesse: info.name, produkt: zone2 && zone2.w[0] ? zone2.w[0].produkt : '' };
          }
          const a = lat0 + r * dlat, b = lon0 + s * dlon;
          tz.push(feature({ type: 'Polygon', coordinates: [[[rund(b), rund(a)], [rund(b + dlon), rund(a)], [rund(b + dlon), rund(a + dlat)], [rund(b), rund(a + dlat)], [rund(b), rund(a)]]] }, p));
        }
      }
      if (tz.length) ebenen.push(ebene('Applikationskarte ' + tname, quelle, 'ISO-XML', tz));
      // Aufzeichnungen (TLG)
      const dan = kinder(tsk, 'DAN').flatMap(d => [...d.attributes].map(a => a.value)).filter(v => /^DVC/.test(v));
      const geraete = alleDvc.filter(d => !dan.length || dan.includes(d.id));
      for (const tlg of kinder(tsk, 'TLG')) {
        const id = (tlg.getAttribute('A') || '').toUpperCase();
        const k = map[id + '.XML'], b = map[id + '.BIN'];
        if (!k || !b) { hinweise.push('Aufzeichnung ' + id + ' unvollständig'); continue; }
        try {
          const e = tlgLesen(k.daten, b.daten, tname);
          if (e.features.length) {
            e.quelle = quelle;
            if (e.spur) Object.assign(e.spur, { auftrag: tname, feld: pfdName || '', maschine: geraete.map(d => d.name).filter(Boolean).join(' + ') });
            if (e.spur && !e.spur.breite) e.spur.breite = geraete.reduce((m, d) => Math.max(m, d.breite), 0);
            ebenen.push(e);
          }
        } catch (err) { hinweise.push('Aufzeichnung ' + id + ': ' + err.message); }
      }
    }
    if (!ebenen.length) ebenen.push(ebene('ISO-XML', quelle, 'ISO-XML', [], ['Keine Geometrien gefunden']));
    ebenen[0].hinweise.push(...hinweise);
    return ebenen;
  }

  function tlgLesen(kopfDaten, bin, tname) {
    const tim = alle(xml(kopfDaten), 'TIM')[0];
    if (!tim) throw new Error('Kopfdatei ohne TIM');
    const leer = (e, a) => e && e.hasAttribute(a) && e.getAttribute(a) === '';
    const ptn = kind(tim, 'PTN');
    const PTN = [['A', 4, 'i'], ['B', 4, 'i'], ['C', 4, 'i'], ['D', 1, 'u'], ['E', 2, 'u'], ['F', 2, 'u'], ['G', 1, 'u'], ['H', 4, 'u'], ['I', 2, 'u']];
    const ptnFelder = PTN.filter(([a]) => leer(ptn, a));
    const festLat = ptn && ptn.getAttribute('A') ? +ptn.getAttribute('A') : null, festLon = ptn && ptn.getAttribute('B') ? +ptn.getAttribute('B') : null;
    const dlvs = kinder(tim, 'DLV').map(d => ({ ddi: parseInt(d.getAttribute('A'), 16), el: d.getAttribute('C') || '', fest: d.getAttribute('B') }));
    const ddiAnzahl = {}; dlvs.forEach(d => ddiAnzahl[d.ddi] = (ddiAnzahl[d.ddi] || 0) + 1);
    const namen = dlvs.map(d => { const i = ddiInfo(d.ddi); return (i.name + (i.einheit ? ' (' + i.einheit + ')' : '')) + (ddiAnzahl[d.ddi] > 1 ? ' ' + d.el : ''); });
    const zeitA = leer(tim, 'A'), zeitB = leer(tim, 'B'), dauerC = leer(tim, 'C');
    const v = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);

    // Bearbeitete Abschnitte aus allen Punkten, unabhängig vom Ausdünnen der Anzeige.
    // DDI 67 = tatsächliche Arbeitsbreite, 141 = Gerät ein/aus, 161–176 = Teilbreiten ein/aus (je 2 Bit, 01 = ein)
    const iBreite = [], iSchalter = [], iKg = dlvs.findIndex(d => d.ddi === 7), iL = dlvs.findIndex(d => d.ddi === 2);
    dlvs.forEach((d, i) => { if (d.ddi === 67) iBreite.push(i); if (d.ddi === 141 || (d.ddi >= 161 && d.ddi <= 176)) iSchalter.push(i); });
    const teileAn = w => { let n = 0; for (let b = 0; b < 32; b += 2) if (((w >>> b) & 3) === 1) n++; return n; };
    const spur = { abschnitte: [], schalter: iSchalter.length > 0, breite: 0, teilbreiten: false, von: '', bis: '', kg: iKg >= 0, l: iL >= 0 };
    let offen = null, vor = null;
    const schluss = () => {
      if (offen && offen.k.length > 1) {
        const a = { k: offen.k, b: offen.b };
        if (iKg >= 0) a.kg = rund4(offen.kg / offen.d); if (iL >= 0) a.l = rund4(offen.l / offen.d);
        spur.abschnitte.push(a);
      }
      offen = null;
    };
    const punkt = (lat, lon, z, status) => {
      if (status === 0 || status === 14 || lat === null || lon === null || (!lat && !lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) { schluss(); vor = null; return; }
      let c = [rund(lon), rund(lat)];
      const b = iBreite.reduce((m, i) => Math.max(m, z[i] || 0), 0) / 1000;
      let an = !iSchalter.length;
      for (const i of iSchalter) if (z[i] !== null) { if (dlvs[i].ddi === 141) an = an || (z[i] & 3) === 1; else { const t = teileAn(z[i]); an = an || t > 0; for (let k = 0; t && k < 32; k += 2) if (((z[i] >>> k) & 3) === 0) spur.teilbreiten = true; } }
      if (iBreite.some(i => z[i] !== null) && !b) an = false; // Breite 0 = nichts im Einsatz
      // Ein Punkt gilt bis zum nächsten
      if (vor && vor.an) {
        const d = Math.hypot((c[0] - vor.c[0]) * 111320 * Math.cos(c[1] * Math.PI / 180), (c[1] - vor.c[1]) * 111320);
        if (d > 50) schluss(); // Lücke im Empfang
        else if (d > 0.01) {
          if (offen && (offen.b !== vor.b || offen.k.length >= 200)) schluss();
          if (!offen) offen = { k: [vor.c], b: vor.b, d: 0, kg: 0, l: 0 };
          offen.k.push(c); offen.d += d; offen.kg += d * vor.kg; offen.l += d * vor.l;
          if (vor.b > spur.breite) spur.breite = vor.b;
        } else c = vor.c; // steht
      } else schluss();
      vor = { c, b, an, kg: iKg >= 0 ? Math.max(0, z[iKg] || 0) * 0.01 : 0, l: iL >= 0 ? Math.max(0, z[iL] || 0) * 0.01 : 0 };
      if (!an) schluss();
    };

    function lauf(cb) {
      let p = 0, n = 0;
      const zustand = dlvs.map(d => d.fest !== null && d.fest !== '' ? +d.fest : null);
      while (p < v.byteLength) {
        let ms = 0, tage = 0, lat = festLat, lon = festLon, status = null;
        if (zeitA) { ms = v.getUint32(p, true); tage = v.getUint16(p + 4, true); p += 6; }
        if (zeitB) p += 6;
        if (dauerC) p += 4;
        for (const [a, l, t] of ptnFelder) {
          const w = l === 4 ? (t === 'i' ? v.getInt32(p, true) : v.getUint32(p, true)) : l === 2 ? v.getUint16(p, true) : v.getUint8(p);
          if (a === 'A') lat = w * 1e-7; if (a === 'B') lon = w * 1e-7; if (a === 'D') status = w;
          p += l;
        }
        if (p >= v.byteLength) break;
        const k = v.getUint8(p); p++;
        for (let i = 0; i < k; i++) { const idx = v.getUint8(p); const w = v.getInt32(p + 1, true); p += 5; if (idx < zustand.length) zustand[idx] = w; }
        if (p > v.byteLength) break;
        if (cb) cb(n, ms, tage, lat, lon, zustand);
        else {
          punkt(lat, lon, zustand, status);
          if (zeitA) { const t = tage * 864e5 + ms; if (spur.t0 === undefined || t < spur.t0) spur.t0 = t; if (spur.t1 === undefined || t > spur.t1) spur.t1 = t; }
        }
        n++;
      }
      return n;
    }
    const gesamt = lauf(null);
    schluss();
    // Zeiten stehen in der Datei als Ortszeit
    if (spur.t0 !== undefined) { const t = v => new Date(Date.UTC(1980, 0, 1) + v).toISOString().slice(0, 16); spur.von = t(spur.t0); spur.bis = t(spur.t1); }
    delete spur.t0; delete spur.t1;
    // Punkte auf gerader Strecke weglassen (Abweichung höchstens 2 cm)
    for (const a of spur.abschnitte) if (a.k.length > 2) { const um = SPUREN.ebeneUm(a.k[0][0], a.k[0][1]), m = new Map(); const l = a.k.map(c => { const q = um.hin(c); m.set(q, c); return q; }); a.k = SPUREN.vereinfachen(l, 0.02).map(q => m.get(q)); }
    const schritt = Math.max(1, Math.ceil(gesamt / MAX_PUNKTE));
    const features = [];
    const iWert = [7, 2, 12, 6, 1, 11].map(d => dlvs.findIndex(x => x.ddi === d)).find(i => i >= 0);
    lauf((n, ms, tage, lat, lon, z) => {
      if (n % schritt || lat === null || lon === null || (!lat && !lon)) return;
      const p = { art: 'messpunkt', auftrag: tname };
      if (zeitA) p.datum = new Date(Date.UTC(1980, 0, 1) + tage * 864e5 + ms).toISOString().replace('.000Z', 'Z');
      z.forEach((w, i) => { if (w !== null) p[namen[i]] = rund4(w * ddiInfo(dlvs[i].ddi).faktor); });
      if (iWert !== undefined && z[iWert] !== null) { const inf = ddiInfo(dlvs[iWert].ddi); p.wert = rund4(z[iWert] * inf.faktor); p.einheit = inf.einheit; p.groesse = inf.name; }
      features.push(feature({ type: 'Point', coordinates: [rund(lon), rund(lat)] }, p));
    });
    const h = schritt > 1 ? ['Sehr viele Messpunkte (' + gesamt.toLocaleString('de-DE') + '): jeder ' + schritt + '. Punkt übernommen.'] : [];
    if (!spur.schalter) h.push('Gerät ein/aus steht nicht in der Aufzeichnung. Die bearbeitete Fläche ist damit nur eine Schätzung.');
    return Object.assign(ebene('Aufzeichnung ' + tname, '', 'ISO-XML', features, h), spur.abschnitte.length ? { spur } : {});
  }

  // ---------- StanForD 2010 HPR ----------
  function hprLesen(datei, doc) {
    const arten = {};
    for (const s of alle(doc, 'SpeciesGroupDefinition')) {
      const k = kind(s, 'SpeciesGroupKey'), n = kind(s, 'SpeciesGroupName');
      if (k) arten[k.textContent.trim()] = n ? n.textContent.trim() : k.textContent.trim();
    }
    const features = [];
    for (const st of alle(doc, 'Stem')) {
      const ko = alle(st, 'StemCoordinates')[0];
      if (!ko) continue;
      const la = kind(ko, 'Latitude'), lo = kind(ko, 'Longitude');
      if (!la || !lo) continue;
      let lat = zahl(la.textContent), lon = zahl(lo.textContent);
      if (/south/i.test(la.getAttribute('latitudeCategory') || '')) lat = -lat;
      if (/west/i.test(lo.getAttribute('longitudeCategory') || '')) lon = -lon;
      const p = { art: 'stamm' };
      const txt = n => { const e = alle(st, n)[0]; return e ? e.textContent.trim() : ''; };
      p.name = 'Stamm ' + txt('StemKey');
      const sg = txt('SpeciesGroupKey'); p.kultur = arten[sg] || sg;
      if (txt('HarvestDate')) p.datum = txt('HarvestDate');
      if (txt('DBH')) p.bhd_mm = zahl(txt('DBH'));
      let sub = 0, sob = 0, n = 0;
      for (const lg of alle(st, 'Log')) {
        n++;
        for (const lv of kinder(lg, 'LogVolume')) {
          const kat = lv.getAttribute('logVolumeCategory') || '';
          if (/m3sub/i.test(kat)) sub += zahl(lv.textContent); else if (/m3sob/i.test(kat)) sob += zahl(lv.textContent);
        }
      }
      p.abschnitte = n;
      if (sub) p.volumen_m3_oR = rund4(sub);
      if (sob) p.volumen_m3_mR = rund4(sob);
      if (sub || sob) { p.wert = rund4(sub || sob); p.einheit = sub ? 'Fm o. R.' : 'Fm m. R.'; p.groesse = 'Volumen'; }
      features.push(feature({ type: 'Point', coordinates: [rund(lon), rund(lat)] }, p));
    }
    return ebene(basis(datei.name), datei.name, 'StanForD HPR', features, features.length ? [] : ['Keine Stämme mit Koordinaten gefunden']);
  }

  // ---------- GML und allgemeines XML (z. B. ELDAT) ----------
  function gmlKoord(el) {
    const pl = alle(el, 'posList')[0] || alle(el, 'pos')[0];
    if (pl) {
      const dim = +(pl.getAttribute('srsDimension') || el.getAttribute('srsDimension') || 2);
      const z = pl.textContent.trim().split(/\s+/).map(Number), r = [];
      if (pl.localName === 'pos') return alle(el, 'pos').map(p => { const q = p.textContent.trim().split(/\s+/).map(Number); return [q[0], q[1]]; });
      for (let i = 0; i + 1 < z.length; i += dim) r.push([z[i], z[i + 1]]);
      return r;
    }
    const c = alle(el, 'coordinates')[0];
    if (c) return c.textContent.trim().split(/\s+/).map(t => t.split(',').map(Number)).map(q => [q[0], q[1]]);
    return [];
  }
  function gmlGeom(g) {
    const n = g.localName;
    if (n === 'Point') return { type: 'Point', coordinates: gmlKoord(g)[0] };
    if (n === 'LineString' || n === 'Curve') return { type: 'LineString', coordinates: gmlKoord(g) };
    if (n === 'Polygon' || n === 'PolygonPatch') {
      const ringe = [...alle(g, 'exterior'), ...alle(g, 'outerBoundaryIs'), ...alle(g, 'interior'), ...alle(g, 'innerBoundaryIs')].map(gmlKoord).filter(r => r.length > 3);
      return ringe.length ? { type: 'Polygon', coordinates: ringe } : null;
    }
    return null;
  }
  function blaetter(el, p) {
    for (const a of el.attributes) if (!/^(xmlns|gml:id|srsName|xsi)/.test(a.name)) p[a.localName] = p[a.localName] !== undefined ? p[a.localName] : wertVon(a.value);
    for (const k of el.children) if (blatt(k) && k.textContent.trim() !== '' && p[k.localName] === undefined) p[k.localName] = wertVon(k.textContent.trim());
    return p;
  }
  const wertVon = s => s !== '' && /^-?\d+([.,]\d+)?$/.test(s) ? zahl(s) : s;

  function xmlAllgemein(datei, doc, opt) {
    const features = [];
    const hinweise = [];
    // 1) GML-Geometrien
    const geoms = [...doc.getElementsByTagName('*')].filter(e => /Point|LineString|Polygon|Curve/.test(e.localName) && e.namespaceURI && /gml/i.test(e.namespaceURI) && !/(Point|LineString|Polygon|Curve)/.test(e.parentElement && e.parentElement.namespaceURI && /gml/i.test(e.parentElement.namespaceURI) ? e.parentElement.localName : ''));
    if (geoms.length) {
      let tr = null;
      for (const g of geoms) {
        const geo = gmlGeom(g); if (!geo || !geo.coordinates || !geo.coordinates.length) continue;
        let srs = null, e = g; while (e && e.nodeType === 1) { if (e.getAttribute('srsName')) { srs = e.getAttribute('srsName'); break; } e = e.parentElement; }
        let obj = g; while (obj.parentElement && !/member/i.test(obj.parentElement.localName) && obj.parentElement !== doc.documentElement) obj = obj.parentElement;
        const p = {}; blaetter(obj, p); for (const k of obj.children) if (!blatt(k) && !alle(k, g.localName).length) blaetter(k, p);
        if (!tr) { const c = ersteKoord(geo); tr = umrechner(bestimmeKbs(KBS.ausName(srs), c[0], c[1], opt)); }
        features.push(feature(geomUm(geo, tr), p));
      }
      if (features.length) return ebene(basis(datei.name), datei.name, 'GML', features);
    }
    // 2) Elemente mit Koordinatenfeldern (z. B. ELDAT-Polter)
    let tr = null, geo = null;
    const gefunden = new Set();
    for (const el of [...doc.getElementsByTagName('*')]) {
      if ([...gefunden].some(g => g.contains(el))) continue;
      const f = blaetter(el, {});
      const schl = Object.keys(f);
      const k = re => schl.find(s => re.test(s) && !isNaN(zahl(f[s])));
      let x, y, istGeo = false;
      const lo = k(LON), la = k(LAT);
      if (lo && la) { x = zahl(f[lo]); y = zahl(f[la]); istGeo = true; }
      else { const r = k(RW), h = k(HW); if (!r || !h) continue; x = zahl(f[r]); y = zahl(f[h]); }
      if (!x && !y) continue;
      gefunden.add(el);
      if (!tr) { geo = istGeo; tr = umrechner(bestimmeKbs(istGeo ? KBS.def(4326) : null, x, y, opt)); }
      const p = Object.assign({}, f);
      if (el.parentElement && el.parentElement !== doc.documentElement) blaetter(el.parentElement, p);
      if (/polter/i.test(el.localName + ' ' + (el.parentElement ? el.parentElement.localName : ''))) p.art = 'polter';
      features.push(feature({ type: 'Point', coordinates: tr(x, y) }, p));
    }
    if (!features.length) hinweise.push('Keine Koordinaten im XML gefunden. Bitte eine Beispieldatei schicken, dann wird die Erkennung ergänzt.');
    else hinweise.push('Allgemeine XML-Erkennung: bitte Ergebnis prüfen.');
    return ebene(basis(datei.name), datei.name, /eldat/i.test(doc.documentElement.localName + datei.name) ? 'ELDAT' : 'XML', features, hinweise);
  }

  function xmlLesen(datei, opt) {
    const doc = xml(datei.daten);
    const w = doc.documentElement.localName;
    if (/^kml$/i.test(w)) return kmlLesen(datei, doc);
    if (/^gpx$/i.test(w)) return gpxLesen(datei, doc);
    if (/HarvestedProduction/i.test(w) || alle(doc, 'StemCoordinates').length) return hprLesen(datei, doc);
    return xmlAllgemein(datei, doc, opt);
  }

  // ---------- Verteilung ----------
  async function sammeln(fileList) {
    const dateien = [];
    for (const f of fileList) {
      const daten = new Uint8Array(await f.arrayBuffer());
      const name = f.webkitRelativePath || f.name;
      if (/^(zip|kmz)$/.test(endung(name))) {
        for (const z of await ZIP.lesen(daten.buffer)) {
          const n = (endung(name) === 'kmz' ? basis(name) + '/' : basis(name) + '/') + z.name;
          if (/^zip$/.test(endung(z.name))) for (const zz of await ZIP.lesen(z.daten.buffer)) dateien.push({ name: n + '/' + zz.name, daten: zz.daten });
          else dateien.push({ name: n, daten: z.daten });
        }
      } else dateien.push({ name, daten });
    }
    return dateien;
  }

  async function lesen(fileList, opt) {
    opt = opt || {};
    const dateien = await sammeln(fileList);
    const ergebnis = [], fehler = [];
    const verbraucht = new Set();
    const stamm = n => n.replace(/\.[^.\/]+$/, '').toLowerCase();
    // ISO-XML: pro Ordner mit TASKDATA.XML
    const tasks = dateien.filter(f => /^taskdata\.xml$/i.test(f.name.replace(/^.*\//, '')));
    for (const t of tasks) {
      const o = ordner(t.name);
      const gruppe = dateien.filter(f => ordner(f.name) === o || (tasks.length === 1 && /^(TLG|GRD|PFD|TSK|CTR|FRM|CTP|PDT|DVC|WKR|VPN|CPC|CCT|CLD|CTP|PGP|OTQ|LIN|XFC|[A-Z]{3})\d+\.(xml|bin)$/i.test(f.name.replace(/^.*\//, ''))));
      gruppe.forEach(f => verbraucht.add(f));
      try { ergebnis.push(...isoLesen(gruppe)); } catch (e) { fehler.push(t.name + ': ' + e.message); }
    }
    // Shape: nach Grundnamen gruppieren
    const shapes = {};
    for (const f of dateien) {
      const e = endung(f.name);
      if (['shp', 'dbf', 'prj', 'cpg', 'shx', 'sbn', 'sbx', 'qmd', 'qix', 'xml'].includes(e)) {
        const k = f.name.replace(/\.[^.]+$/, '').replace(/\.shp$/i, '').toLowerCase();
        if (e === 'xml' && !/\.shp\.xml$/i.test(f.name)) continue;
        (shapes[k] = shapes[k] || {})[e] = f;
      }
    }
    for (const g of Object.values(shapes)) {
      Object.values(g).forEach(f => verbraucht.add(f));
      if (!g.shp) { if (g.dbf) fehler.push(g.dbf.name + ': die passende .shp-Datei fehlt'); continue; }
      try { ergebnis.push(shapeLesen(g, opt)); } catch (e) { fehler.push(g.shp.name + ': ' + e.message); }
    }
    for (const f of dateien) {
      if (verbraucht.has(f)) continue;
      const e = endung(f.name);
      try {
        if (e === 'geojson' || e === 'json') ergebnis.push(geojsonLesen(f, opt));
        else if (e === 'kml') { const i = dateien.find(x => endung(x.name) === 'ini' && stamm(x.name) === stamm(f.name)); ergebnis.push(...[].concat(kmlLesen(f, null, i && iniLesen(i)))); }
        else if (e === 'ini') { if (!dateien.some(x => endung(x.name) === 'kml' && stamm(x.name) === stamm(f.name))) fehler.push(f.name + ': enthält nur Angaben wie den Feldnamen, keine Linien. Bitte die gleichnamige .kml-Datei dazu auswählen.'); }
        else if (e === 'gpx') ergebnis.push(gpxLesen(f));
        else if (['xml', 'hpr', 'gml', 'eldat'].includes(e)) ergebnis.push(...[].concat(xmlLesen(f, opt)));
        else if (e === 'csv' || e === 'txt') ergebnis.push(csvLesen(f, opt));
        else if (!['bin', 'png', 'jpg', 'pdf', 'ds_store', 'qpj', 'shx'].includes(e) && f.name.replace(/^.*\//, '')[0] !== '.') fehler.push(f.name + ': Dateiformat wird nicht unterstützt');
      } catch (err) { fehler.push(f.name + ': ' + err.message); }
    }
    return { ebenen: ergebnis, fehler };
  }

  window.LESEN = { lesen, wktLesen, zahl, ddiInfo };
})();

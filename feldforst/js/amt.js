// Amtliche Flächen aus Baden-Württemberg über offene Dienste (WFS, GeoJSON). Übertragen wird nur der Kartenausschnitt.
// OGC API Features gibt es beim LGL erst als Beta und ohne FIONA-Flächen (Stand 28.12.2026: https://ogcapi.lgl-bw.de/beta/ldproxy/).
(function () {
  const QUELLEN = {
    fiona: {
      name: 'Schläge aus dem Gemeinsamen Antrag (FIONA)', jahre: [2025, 2024, 2023], maxSeite: 5000,
      url: 'https://owsproxy.lgl-bw.de/owsproxy/wfs/WFS_LW-BW_FIONA_Flaecheninformation_ab2023', typ: j => 'lw:v_fiona_flaecheninformation_' + j,
      quelle: j => 'Datengrundlage: MLR (' + j + '), Datenlizenz Deutschland - Namensnennung - Version 2.0, https://mlr.baden-wuerttemberg.de',
      kurz: p => p.Bezeichnung || 'Fläche',
      felder: (p, j) => ({ kultur: p.Bezeichnung || undefined, nutz_code: p.NC || undefined, antragsjahr: p.Antragsjahr || j, geo_id: p.geo_id || undefined }),
    },
    flurstueck: {
      name: 'Flurstücke (Liegenschaftskataster)', maxSeite: 1500,
      url: 'https://owsproxy.lgl-bw.de/owsproxy/wfs/WFS_LGL-BW_ALKIS', typ: () => 'nora:v_al_flurstueck',
      quelle: (j, jetzt) => 'LGL-BW (' + jetzt + ') Datenlizenz Deutschland - Namensnennung - Version 2.0, www.lgl-bw.de',
      kurz: p => 'Flurstück ' + (p.flurstueckstext || ''),
      felder: p => ({ flurstueck: p.flurstueckstext || undefined, gemarkung: p.gemarkung_name || undefined, amtliche_flaeche_m2: p.amtliche_flaeche || undefined }),
    },
  };
  const HOECHSTENS = 1000;

  // box in Grad [Länge min, Breite min, Länge max, Breite max] -> {features, mehr}
  // Abfrage in EPSG 25832, weil der Dienst Grad auf 4 Stellen (rund 10 m) rundet
  async function laden(art, jahr, box) {
    const q = QUELLEN[art], e = [[0, 1], [2, 1], [2, 3], [0, 3]].map(([i, j]) => KBS.vonWgs(box[i], box[j], 25832));
    const x = e.map(c => c[0]), y = e.map(c => c[1]), b = [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)];
    if (Math.max(b[2] - b[0], b[3] - b[1]) > q.maxSeite) throw new Error('Der Ausschnitt ist zu groß. Bitte näher an dein Feld heranzoomen und noch einmal suchen.');
    const p = new URLSearchParams({ service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: q.typ(jahr), outputFormat: 'application/json', srsName: 'EPSG:25832', count: HOECHSTENS, bbox: b.map(v => v.toFixed(1)).join(',') + ',urn:ogc:def:crs:EPSG::25832' });
    let j;
    try {
      const r = await window.fetch(q.url + '?' + p, { credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      j = await r.json();
    } catch (err) { throw new Error('Der Dienst des Landes antwortet gerade nicht. Bitte später noch einmal versuchen (' + err.message + ').'); }
    const features = [], rund = c => c.map(v => Math.round(v * 1e8) / 1e8);
    for (const f of j.features || []) {
      const g = f.geometry; if (!g || !/Polygon$/.test(g.type)) continue;
      for (const poly of g.type === 'Polygon' ? [g.coordinates] : g.coordinates) {
        const pr = Object.assign({ kurz: q.kurz(f.properties || {}) }, q.felder(f.properties || {}, jahr));
        for (const k of Object.keys(pr)) if (pr[k] === undefined) delete pr[k];
        features.push({ type: 'Feature', geometry: { type: 'Polygon', coordinates: poly.map(r => r.map(c => rund(KBS.zuWgs(c[0], c[1], 25832)))) }, properties: pr });
      }
    }
    return { features, mehr: (j.numberMatched || 0) > (j.features || []).length };
  }
  // „Dalkingen 3187“ oder „Dalkingen 3187/2“: Flurstück über Gemarkung oder Gemeinde -> [{name, box, flurstueck, gemarkung}]
  async function flurstueckSuchen(text) {
    const m = text.trim().match(/^(\D*[^\d\s,])[\s,]+(\d{1,6})(?:\s*\/\s*(\d{1,5}))?$/);
    if (!m) return [];
    const ort = m[1].replace(/\b(gemarkung|flurst(ü|ue)ck|flst)\b\.?/gi, '').replace(/[%_]/g, '').trim().replace(/'/g, "''");
    if (!ort) return [];
    const p = new URLSearchParams({ service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: QUELLEN.flurstueck.typ(), outputFormat: 'application/json', srsName: 'EPSG:25832', count: 6,
      cql_filter: "(gemarkung_name ILIKE '" + ort + "' OR gemeinde_name ILIKE '" + ort + "') AND zaehler=" + m[2] + (m[3] ? ' AND nenner=' + m[3] : '') });
    const r = await window.fetch(QUELLEN.flurstueck.url + '?' + p, { credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return ((await r.json()).features || []).filter(f => f.geometry && /Polygon$/.test(f.geometry.type)).map(f => {
      const c = f.geometry.coordinates.flat(f.geometry.type === 'Polygon' ? 1 : 2).map(k => KBS.zuWgs(k[0], k[1], 25832)), x = c.map(k => k[0]), y = c.map(k => k[1]), q = f.properties;
      return { name: 'Flurstück ' + q.flurstueckstext + ', Gemarkung ' + q.gemarkung_name, box: [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)], flurstueck: q.flurstueckstext, gemarkung: q.gemarkung_name };
    });
  }
  // Postleitzahl, Ort oder Adresse über Nominatim (OpenStreetMap). Nur auf Knopfdruck, wie es deren Regeln verlangen.
  async function ortSuchen(text) {
    const p = new URLSearchParams({ format: 'jsonv2', countrycodes: 'de', limit: 6, 'accept-language': 'de', q: text.trim() });
    const r = await window.fetch('https://nominatim.openstreetmap.org/search?' + p, { credentials: 'omit' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const l = (await r.json()).map(o => ({ name: String(o.display_name || '').replace(/, Deutschland$/, ''), mitte: [+o.lon, +o.lat] })).filter(o => o.name && o.mitte.every(Number.isFinite));
    return l.filter((o, i) => l.findIndex(q => q.name === o.name) === i);
  }
  window.AMT = { QUELLEN, laden, flurstueckSuchen, ortSuchen };
})();

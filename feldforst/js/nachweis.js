// Bearbeitete Fläche aus einer Aufzeichnung: gefahrene Spur × Arbeitsbreite, auf einem feinen Raster je Feld.
// Jede Stelle zählt einmal, mehrfach Bearbeitetes und Fläche außerhalb der Grenze werden getrennt ausgewiesen.
(function () {
  const MAX_ZELLEN = 4e6, STUECK = 5; // m

  // abschnitte: [{k: [[lon, lat], …], b: Breite in m (0 = unbekannt), kg, l: Menge je ha}]
  // poly: Polygon-Koordinaten, Löcher = Hindernisse. breite gilt für Abschnitte ohne eigene Breite, mit fest für alle.
  function rechnen({ poly, abschnitte, breite, fest }) {
    const lon = poly[0].map(c => c[0]), lat = poly[0].map(c => c[1]);
    const mm = l => l.reduce(([a, b], v) => [Math.min(a, v), Math.max(b, v)], [Infinity, -Infinity]);
    const [lon0, lon1] = mm(lon), [lat0, lat1] = mm(lat);
    const um = SPUREN.ebeneUm((lon0 + lon1) / 2, (lat0 + lat1) / 2), ringe = poly.map(r => r.map(um.hin));
    const bVon = a => fest ? breite : a.b || breite;
    const bMax = abschnitte.reduce((m, a) => Math.max(m, bVon(a) || 0), 0);
    // So weit neben der Grenze zählt eine Fahrt noch zu diesem Feld
    const rand = Math.max(bMax, 10);
    const [ax, bx] = mm(ringe[0].map(p => p[0])), [ay, by] = mm(ringe[0].map(p => p[1]));
    const x0 = ax - rand - bMax, y0 = ay - rand - bMax, wx = bx - ax + 2 * (rand + bMax), wy = by - ay + 2 * (rand + bMax);
    const z = Math.max(0.1, Math.sqrt(wx * wy / MAX_ZELLEN)), nx = Math.ceil(wx / z), ny = Math.ceil(wy / z);
    const drin = new Uint8Array(nx * ny), oft = new Uint8Array(nx * ny), zuletzt = new Float32Array(nx * ny).fill(-1e6);
    // Feld: 1, Hindernis: 2
    const fuellen = (rs, wert) => {
      for (let j = 0; j < ny; j++) {
        const y = y0 + (j + 0.5) * z, xs = [];
        for (const r of rs) for (let i = 0, k = r.length - 1; i < r.length; k = i++) if ((r[i][1] > y) !== (r[k][1] > y)) xs.push(r[i][0] + (r[k][0] - r[i][0]) * (y - r[i][1]) / (r[k][1] - r[i][1]));
        xs.sort((a, b) => a - b);
        for (let i = 0; i + 1 < xs.length; i += 2) for (let c = Math.max(0, Math.ceil((xs[i] - x0) / z - 0.5)), e = Math.min(nx, Math.ceil((xs[i + 1] - x0) / z - 0.5)); c < e; c++) drin[j * nx + c] = wert;
      }
    };
    fuellen([ringe[0]], 1);
    for (const r of ringe.slice(1)) fuellen([r], 2);
    // Konvexes Vieleck ausmalen. s = gefahrene Strecke: dieselbe Stelle kurz danach ist dieselbe Überfahrt.
    const malen = (p, s, b) => {
      const [u, v] = mm(p.map(q => q[1]));
      for (let j = Math.max(0, Math.ceil((u - y0) / z - 0.5)), je = Math.min(ny, Math.ceil((v - y0) / z - 0.5)); j < je; j++) {
        const y = y0 + (j + 0.5) * z; let l = Infinity, r = -Infinity;
        for (let i = 0, k = p.length - 1; i < p.length; k = i++) if ((p[i][1] > y) !== (p[k][1] > y)) { const x = p[i][0] + (p[k][0] - p[i][0]) * (y - p[i][1]) / (p[k][1] - p[i][1]); l = Math.min(l, x); r = Math.max(r, x); }
        for (let c = Math.max(0, Math.ceil((l - x0) / z - 0.5)), e = Math.min(nx, Math.ceil((r - x0) / z - 0.5)); c < e; c++) {
          const i = j * nx + c;
          if (s - zuletzt[i] > 3 * b) { if (oft[i] < 255) oft[i]++; }
          zuletzt[i] = s;
        }
      }
    };
    const nahe = p => p[0] > ax - rand && p[0] < bx + rand && p[1] > ay - rand && p[1] < by + rand && (SPUREN.inFlaeche(p, [ringe[0]]) || SPUREN.abstLinie(p, ringe[0]) <= rand);
    let s = 0, gefahren = 0, kg = 0, l = 0, laengeDrin = 0, vorEnde = null, vorN = null;
    const benutzt = [];
    for (const a of abschnitte) {
      const b = bVon(a), k = a.k.map(um.hin); let dabei = false;
      if (!(b > 0)) continue;
      if (!vorEnde || Math.hypot(k[0][0] - vorEnde[0], k[0][1] - vorEnde[1]) > 0.05) { s += 1000; vorN = null; }
      for (let i = 1; i < k.length; i++) {
        const p = k[i - 1], q = k[i], d = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (d < 1e-6) continue;
        const n = [-(q[1] - p[1]) / d * b / 2, (q[0] - p[0]) / d * b / 2];
        // Lücke außen in der Kurve schließen
        if (vorN && nahe(p)) for (const v of [1, -1]) malen([p, [p[0] + v * vorN[0], p[1] + v * vorN[1]], [p[0] + v * n[0], p[1] + v * n[1]]], s, b);
        const teile = Math.ceil(d / STUECK);
        for (let t = 0; t < teile; t++) {
          const m = f => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f], u = m(t / teile), w = m((t + 1) / teile), mitte = m((t + 0.5) / teile);
          s += d / teile;
          if (!nahe(mitte)) continue;
          dabei = true;
          malen([[u[0] + n[0], u[1] + n[1]], [w[0] + n[0], w[1] + n[1]], [w[0] - n[0], w[1] - n[1]], [u[0] - n[0], u[1] - n[1]]], s, b);
          const ha = d / teile * b / 1e4;
          gefahren += ha; kg += ha * (a.kg || 0); l += ha * (a.l || 0);
          if (SPUREN.inFlaeche(mitte, [ringe[0]])) laengeDrin += d / teile;
        }
        vorN = n;
      }
      vorEnde = k[k.length - 1];
      if (dabei) benutzt.push(a);
    }
    let soll = 0, fertig = 0, doppelt = 0, aussen = 0;
    for (let i = 0; i < drin.length; i++) {
      if (drin[i] === 1) { soll++; if (oft[i]) fertig++; if (oft[i] > 1) doppelt++; } else if (oft[i]) aussen++;
    }
    const ha = n => n * z * z / 1e4;
    return {
      soll: ha(soll), fertig: ha(fertig), doppelt: ha(doppelt), aussen: ha(aussen), gefahren, kg, l, laengeDrin, rand, benutzt,
      raster: { drin, oft, nx, ny, box: [...um.zurueck([x0, y0]), ...um.zurueck([x0 + nx * z, y0 + ny * z])] },
    };
  }

  const FARBEN = { fertig: [111, 174, 91], doppelt: [38, 104, 56], offen: [217, 164, 65], aussen: [150, 88, 62], hindernis: [150, 150, 144] };
  // Raster als Bild, Norden oben. ganz: Feld ohne Aufzeichnung als bearbeitet (true) oder offen färben
  function bild(raster, hoechstens = 1200) {
    const { drin, oft, nx, ny } = raster, f = Math.max(1, Math.max(nx, ny) / hoechstens), w = Math.floor(nx / f), h = Math.floor(ny / f);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d'), d = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = Math.min(ny - 1, Math.floor((h - 1 - y + 0.5) * f)) * nx + Math.min(nx - 1, Math.floor((x + 0.5) * f));
      const k = drin[i] === 1 ? (oft[i] > 1 ? 'doppelt' : oft[i] ? 'fertig' : 'offen') : oft[i] ? 'aussen' : drin[i] === 2 ? 'hindernis' : '';
      if (k) d.data.set([...FARBEN[k], 255], (y * w + x) * 4);
    }
    ctx.putImageData(d, 0, 0);
    return c;
  }
  const laengeIn = (abschnitte, poly) => { // gefahrene Meter im Feld, grob zum Zuordnen
    const um = SPUREN.ebeneUm(poly[0][0][0], poly[0][0][1]), r = [poly[0].map(um.hin)]; let s = 0;
    const [ax, bx] = [Math.min(...r[0].map(p => p[0])), Math.max(...r[0].map(p => p[0]))], [ay, by] = [Math.min(...r[0].map(p => p[1])), Math.max(...r[0].map(p => p[1]))];
    for (const a of abschnitte) for (let i = 1, p = um.hin(a.k[0]); i < a.k.length; i++) {
      const q = um.hin(a.k[i]), d = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.min(200, Math.ceil(d / 10));
      for (let j = 0; j < t; j++) { const f = (j + 0.5) / t, m = [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; if (m[0] > ax && m[0] < bx && m[1] > ay && m[1] < by && SPUREN.inFlaeche(m, r)) s += d / t; }
      p = q;
    }
    return s;
  };

  window.NACHWEIS = { rechnen, bild, laengeIn, FARBEN };
})();

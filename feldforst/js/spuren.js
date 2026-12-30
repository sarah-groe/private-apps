// Parallele Spuren aus einer Referenzlinie: Linie im Abstand der Arbeitsbreite wiederholen und an der Feldgrenze abschneiden.
// Gerechnet wird in Metern in einer lokalen Ebene um die Feldmitte (WGS84-Krümmungsradien, auf Feldgröße unter 1 cm genau).
(function () {
  const MAX_SPUREN = 3000, SCHRITT = 5, MIN_LAENGE = 1;

  function ebeneUm(lon0, lat0) {
    const a = 6378137, e2 = 0.00669437999014, r = Math.PI / 180, s = Math.sin(lat0 * r), w = Math.sqrt(1 - e2 * s * s);
    const mx = a / w * Math.cos(lat0 * r) * r, my = a * (1 - e2) / (w * w * w) * r;
    return { hin: c => [(c[0] - lon0) * mx, (c[1] - lat0) * my], zurueck: p => [+(p[0] / mx + lon0).toFixed(9), +(p[1] / my + lat0).toFixed(9)] };
  }
  const abst = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  function abstStrecke(p, a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
    const t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0;
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
  }
  const abstLinie = (p, l) => { let m = Infinity; for (let i = 1; i < l.length; i++) m = Math.min(m, abstStrecke(p, l[i - 1], l[i])); return m; };
  function inFlaeche(p, ringe) {
    let drin = false;
    for (const r of ringe) for (let i = 0, j = r.length - 1; i < r.length; j = i++)
      if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) drin = !drin;
    return drin;
  }
  // Überflüssige Punkte entfernen (Douglas-Peucker)
  function vereinfachen(l, tol) {
    const bleibt = new Set([0, l.length - 1]), offen = [[0, l.length - 1]];
    while (offen.length) {
      const [a, b] = offen.pop(); let m = tol, k = -1;
      for (let i = a + 1; i < b; i++) { const d = abstStrecke(l[i], l[a], l[b]); if (d > m) { m = d; k = i; } }
      if (k > 0) { bleibt.add(k); offen.push([a, k], [k, b]); }
    }
    return l.filter((_, i) => bleibt.has(i));
  }
  // An beiden Enden geradeaus verlängern, damit die Spuren bis zum Feldrand reichen
  function verlaengern(l, um) {
    const ende = pkt => {
      const p = pkt[0]; let q = pkt[pkt.length - 1];
      for (const c of pkt) if (abst(p, c) >= 5) { q = c; break; }
      const d = abst(p, q);
      return [p[0] + (p[0] - q[0]) / d * um, p[1] + (p[1] - q[1]) / d * um];
    };
    return [ende(l), ...l, ende([...l].reverse())];
  }
  function verdichten(l) {
    const r = [l[0]];
    for (let i = 1; i < l.length; i++) {
      const n = Math.ceil(abst(l[i - 1], l[i]) / SCHRITT);
      for (let k = 1; k <= n; k++) r.push([l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k / n, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k / n]);
    }
    return r;
  }
  // Linie seitlich versetzen (d > 0 links). In engen Kurven fallen die Punkte weg, die der Linie sonst zu nahe kämen.
  function versetzen(l, d, kasten) {
    const roh = [];
    for (let i = 1; i < l.length; i++) {
      const a = l[i - 1], b = l[i], w = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2;
      if (i > 1) { // außen um die Ecke herum
        const v = Math.atan2(a[1] - l[i - 2][1], a[0] - l[i - 2][0]) + Math.PI / 2;
        let dw = w - v; while (dw > Math.PI) dw -= 2 * Math.PI; while (dw < -Math.PI) dw += 2 * Math.PI;
        const n = dw * d < 0 ? Math.floor(Math.abs(dw) / 0.15) : 0;
        for (let k = 1; k <= n; k++) { const u = v + dw * k / (n + 1); roh.push([a[0] + Math.cos(u) * d, a[1] + Math.sin(u) * d]); }
      }
      const nx = Math.cos(w) * d, ny = Math.sin(w) * d;
      roh.push([a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny]);
    }
    if (l.length === 2) return roh;
    const m = 20, nah = Math.abs(d) - 0.02;
    return verdichten(roh).filter(p => p[0] < kasten[0] - m || p[0] > kasten[2] + m || p[1] < kasten[1] - m || p[1] > kasten[3] + m || abstLinie(p, l) >= nah);
  }
  // Teile der Linie innerhalb des Felds
  function abschneiden(l, ringe) {
    const stuecke = []; let akt = null;
    for (let i = 1; i < l.length; i++) {
      const a = l[i - 1], b = l[i], dx = b[0] - a[0], dy = b[1] - a[1], ts = [0, 1];
      if (!dx && !dy) continue;
      for (const r of ringe) for (let j = 1; j < r.length; j++) {
        const c = r[j - 1], ex = r[j][0] - c[0], ey = r[j][1] - c[1], n = dx * ey - dy * ex;
        if (!n) continue;
        const t = ((c[0] - a[0]) * ey - (c[1] - a[1]) * ex) / n, u = ((c[0] - a[0]) * dy - (c[1] - a[1]) * dx) / n;
        if (t > 0 && t < 1 && u >= 0 && u <= 1) ts.push(t);
      }
      ts.sort((x, y) => x - y);
      const pkt = t => [a[0] + dx * t, a[1] + dy * t];
      for (let k = 1; k < ts.length; k++) {
        if (ts[k] - ts[k - 1] < 1e-12) continue;
        if (inFlaeche(pkt((ts[k] + ts[k - 1]) / 2), ringe)) { if (!akt) akt = [pkt(ts[k - 1])]; akt.push(pkt(ts[k])); }
        else if (akt) { stuecke.push(akt); akt = null; }
      }
    }
    if (akt) stuecke.push(akt);
    return stuecke;
  }
  const laenge = l => { let s = 0; for (let i = 1; i < l.length; i++) s += abst(l[i - 1], l[i]); return s; };

  // ---------- Wenden ----------
  // Kürzester fahrbarer Weg vorwärts mit Mindestradius r zwischen zwei Stellungen [x, y, Richtung] (Dubins). Alle Varianten, kürzeste zuerst.
  function wendewege(von, nach, r) {
    const P2 = 2 * Math.PI, mod = w => { w = ((w % P2) + P2) % P2; return w > P2 - 1e-6 ? 0 : w; };
    const halb = (x, y, w0, w1) => { // Varianten, die rechts beginnen; links = gespiegelt
      const d = Math.hypot(x, y) / r, th = Math.atan2(y, x), a = w0 - th, b = w1 - th;
      const sa = Math.sin(a), sb = Math.sin(b), ca = Math.cos(a), cb = Math.cos(b), cab = Math.cos(a - b), l = [];
      let q = 2 + d * d - 2 * cab + 2 * d * (sb - sa);
      if (q >= 0) { const t = Math.atan2(ca - cb, d - sa + sb); l.push([[-1, mod(a - t)], [0, Math.sqrt(q)], [-1, mod(t - b)]]); }
      q = d * d - 2 + 2 * cab - 2 * d * (sa + sb);
      if (q >= 0) { const g = Math.sqrt(q), t = Math.atan2(ca + cb, d - sa - sb) - Math.atan2(2, g); l.push([[-1, mod(a - t)], [0, g], [1, mod(b - t)]]); }
      q = (6 - d * d + 2 * cab + 2 * d * (sa - sb)) / 8;
      if (Math.abs(q) <= 1) { const m = mod(P2 - Math.acos(q)), t = mod(a - Math.atan2(ca - cb, d - sa + sb) + m / 2); l.push([[-1, t], [1, m], [-1, mod(a - b - t + m)]]); }
      return l;
    };
    const dx = nach[0] - von[0], dy = nach[1] - von[1];
    const alle = [...halb(dx, dy, von[2], nach[2]), ...halb(dx, -dy, -von[2], -nach[2]).map(t => t.map(([k, w]) => [-k, w]))];
    return alle.map(teile => {
      let [x, y, w] = von; const koord = [[x, y]];
      for (const [k, m] of teile) {
        if (m < 1e-9) continue;
        const n = k ? Math.ceil(m / 0.15) : Math.max(1, Math.ceil(m * r / SCHRITT)), h = m / n;
        for (let i = 0; i < n; i++) {
          if (k) { x += k * r * (Math.sin(w + k * h) - Math.sin(w)); y -= k * r * (Math.cos(w + k * h) - Math.cos(w)); w += k * h; }
          else { x += Math.cos(w) * h * r; y += Math.sin(w) * h * r; }
          koord.push([x, y]);
        }
      }
      return { laenge: teile.reduce((s, t) => s + t[1], 0) * r, koord };
    }).filter(v => abst(v.koord[v.koord.length - 1], nach) < 0.05).sort((a, b) => a.laenge - b.laenge);
  }

  // Linien mit festem Abstand zum Feldrand: Höhenlinien des Randabstands auf einem Gitter. Kommt auch mit Engstellen und Hindernissen zurecht.
  function randlinien(ringe, kasten, stufen) {
    const b = kasten[2] - kasten[0], h = kasten[3] - kasten[1], g = Math.max(0.5, Math.sqrt(b * h / 150000));
    const nx = Math.ceil(b / g) + 3, ny = Math.ceil(h / g) + 3, x0 = kasten[0] - g, y0 = kasten[1] - g;
    const einfach = ringe.map(r => r.length > 200 ? vereinfachen(r, 0.05) : r), D = new Float64Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const p = [x0 + i * g, y0 + j * g]; D[j * nx + i] = Math.min(...einfach.map(r => abstLinie(p, r))) * (inFlaeche(p, einfach) ? 1 : -1); }
    return stufen.map(st => {
      const punkte = new Map(), nachbar = new Map();
      const pkt = (i, j, quer) => { // Schnitt auf der Gitterkante ab (i, j) nach rechts oder oben
        const k = (j * nx + i) * 2 + (quer ? 1 : 0);
        if (!punkte.has(k)) { const a = D[j * nx + i], c = quer ? D[(j + 1) * nx + i] : D[j * nx + i + 1], t = (st - a) / (c - a); punkte.set(k, [x0 + (i + (quer ? 0 : t)) * g, y0 + (j + (quer ? t : 0)) * g]); nachbar.set(k, []); }
        return k;
      };
      for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const a = D[j * nx + i] >= st, c = D[j * nx + i + 1] >= st, d = D[(j + 1) * nx + i + 1] >= st, e = D[(j + 1) * nx + i] >= st, k = [];
        if (a !== c) k.push(pkt(i, j, false)); if (c !== d) k.push(pkt(i + 1, j, true)); if (d !== e) k.push(pkt(i, j + 1, false)); if (e !== a) k.push(pkt(i, j, true));
        for (let m = 0; m + 1 < k.length; m += 2) { nachbar.get(k[m]).push(k[m + 1]); nachbar.get(k[m + 1]).push(k[m]); }
      }
      const ringeNeu = [], fertig = new Set();
      for (const s0 of punkte.keys()) {
        if (fertig.has(s0)) continue;
        const r = []; let k = s0;
        while (k !== undefined) { fertig.add(k); r.push(punkte.get(k)); k = nachbar.get(k).find(n => !fertig.has(n)); }
        if (r.length > 3) { r.push(r[0]); if (laenge(r) > 5) ringeNeu.push(vereinfachen(r, 0.1)); }
      }
      return ringeNeu;
    });
  }

  // Reihenfolge der Spuren: nebeneinander oder so, dass für die Wende mindestens „sprung“ Spuren Platz sind
  function reihenfolge(n, sprung) {
    const offen = Array.from({ length: n }, (_, i) => i), folge = [offen.shift()];
    while (offen.length) {
      const c = folge[folge.length - 1]; let k = offen.findIndex(i => Math.abs(i - c) >= sprung);
      if (k < 0) k = offen.reduce((b, v, i) => Math.abs(v - c) > Math.abs(offen[b] - c) ? i : b, 0);
      folge.push(offen.splice(k, 1)[0]);
    }
    return folge;
  }
  // Übereinander liegende Stücke benachbarter Spuren zu Blöcken zusammenfassen (Buchten und Hindernisse teilen Spuren)
  function bloecke(stuecke, breite) {
    const fertig = []; let aktiv = [];
    const mitte = s => s.p[Math.floor(s.p.length / 2)];
    const nrn = [...new Set(stuecke.map(s => s.nr))].sort((a, b) => a - b);
    for (const nr of nrn) {
      const neu = stuecke.filter(s => s.nr === nr), naechste = [];
      const vorher = aktiv.filter(b => b[b.length - 1].nr === nr - 1);
      const nah = (b, s) => abstLinie(mitte(s), b[b.length - 1].p) < breite * 1.5 || abstLinie(mitte(b[b.length - 1]), s.p) < breite * 1.5;
      for (const s of neu) {
        const pass = vorher.filter(b => nah(b, s));
        if (pass.length === 1 && neu.filter(x => nah(pass[0], x)).length === 1) { pass[0].push(s); naechste.push(pass[0]); }
        else { const b = [s]; fertig.push(b); naechste.push(b); }
      }
      aktiv = naechste;
    }
    return fertig;
  }

  // Spuren mit Vorgewende und Wenden.
  // o: {breite, radius, umfahrten (leer = automatisch), springen}
  // Ergebnis: {spuren, wenden, vorgewende, umfahrten, ausserhalb, breite}, Spuren in Fahrreihenfolge und Fahrtrichtung
  function planen(linie, feld, o) {
    const { breite, radius } = o, basis = grundlage(linie, feld, breite), { um, ringe, kasten } = basis;
    // Randabstand entlang jeder Spur einmal messen
    const roh = basis.stuecke.map(s => {
      const p = [s.p[0]];
      for (let i = 1; i < s.p.length; i++) { const n = Math.ceil(abst(s.p[i - 1], s.p[i])); for (let k = 1; k <= n; k++) p.push([s.p[i - 1][0] + (s.p[i][0] - s.p[i - 1][0]) * k / n, s.p[i - 1][1] + (s.p[i][1] - s.p[i - 1][1]) * k / n]); }
      return { nr: s.nr, p, d: p.map(q => Math.min(...ringe.map(r => abstLinie(q, r)))) };
    });
    const innen = tiefe => {
      const erg = [];
      for (const s of roh) {
        let akt = null;
        const ende = () => { if (akt && laenge(akt) >= Math.max(MIN_LAENGE, breite / 2)) erg.push({ nr: s.nr, p: akt }); akt = null; };
        const grenze = i => { const t = (tiefe - s.d[i - 1]) / (s.d[i] - s.d[i - 1]); return [s.p[i - 1][0] + (s.p[i][0] - s.p[i - 1][0]) * t, s.p[i - 1][1] + (s.p[i][1] - s.p[i - 1][1]) * t]; };
        s.p.forEach((q, i) => {
          if (s.d[i] >= tiefe) { if (!akt) akt = i && s.d[i - 1] < tiefe ? [grenze(i)] : []; akt.push(q); }
          else if (akt) { akt.push(grenze(i)); ende(); }
        });
        ende();
      }
      return erg;
    };
    const richtung = (p, amEnde) => { // Fahrtrichtung am Anfang oder Ende, über rund 2 m gemittelt
      const l = amEnde ? [...p].reverse() : p, a = l[0], q = l.find(c => abst(a, c) >= 2) || l[l.length - 1];
      return amEnde ? Math.atan2(a[1] - q[1], a[0] - q[0]) : Math.atan2(q[1] - a[1], q[0] - a[0]);
    };
    const sprung = o.springen ? Math.max(1, Math.ceil(2 * radius / breite - 1e-9)) : 1;
    const versuch = n => {
      const st = innen(n * breite); if (!st.length) return null;
      const offen = bloecke(st, breite).map(b => reihenfolge(b.length, sprung).map(i => b[i]));
      const folge = [];
      const anfang = b => [b[0].p[0], b[0].p[b[0].p.length - 1]];
      while (offen.length) {
        let k = 0;
        if (folge.length) { const z = folge[folge.length - 1].ende; const w = b => Math.min(...anfang(b).map(p => abst(p, z))); k = offen.reduce((m, b, i) => w(b) < w(offen[m]) ? i : m, 0); }
        offen.splice(k, 1)[0].forEach((s, i) => {
          let p = s.p; const v = folge[folge.length - 1];
          // im Block immer hin und her, beim Blockwechsel am näheren Ende beginnen
          if (v && (i ? Math.cos(richtung(p, false) - v.w0) > 0 : abst(p[p.length - 1], v.ende) < abst(p[0], v.ende))) p = [...p].reverse();
          folge.push({ nr: s.nr, p, w0: richtung(p, false), ende: p[p.length - 1], block: i === 0 });
        });
      }
      const wenden = []; let ausserhalb = 0;
      for (let i = 1; i < folge.length; i++) {
        const a = folge[i - 1], b = folge[i];
        const wege = wendewege([...a.ende, richtung(a.p, true)], [...b.p[0], b.w0], radius);
        const drin = wege.find(w => w.koord.every(q => inFlaeche(q, ringe)));
        if (!drin) ausserhalb++;
        wenden.push({ p: (drin || wege[0]).koord, laenge: (drin || wege[0]).laenge, drin: !!drin, wechsel: b.block, von: a.ende, nach: b.p[0] });
      }
      return { n, folge, wenden, ausserhalb };
    };
    let best = null;
    if (Number.isInteger(o.umfahrten)) best = versuch(o.umfahrten);
    else {
      const platz = 2 * radius <= breite * sprung + 1e-9 ? radius : radius + Math.sqrt(Math.max(0, 4 * radius * radius - (radius + breite / 2) ** 2));
      const n0 = Math.max(1, Math.ceil((platz + breite / 2) / breite - 1e-9));
      for (let n = n0; n <= n0 + 3; n++) { const v = versuch(n); if (!v) break; if (!best || v.ausserhalb < best.ausserhalb) best = v; if (!best.ausserhalb) break; }
      for (let n = n0 - 1; !best && n > 0; n--) best = versuch(n); // kleines Feld: so viel Vorgewende, wie passt
    }
    if (!best) throw new Error('Mit diesem Vorgewende bleibt keine Spur übrig. Bitte weniger Umfahrten oder eine kleinere Breite wählen.');
    const stufen = Array.from({ length: best.n }, (_, i) => (i + 0.5) * breite), mitte = best.n * breite / 2;
    const linien = best.n ? randlinien(ringe, kasten, [...stufen, best.n * breite, mitte]) : [];
    const mittelringe = linien.pop() || [], innenringe = linien.pop() || [];
    // Blockwechsel, der sonst übers Nachbarfeld ginge, im Vorgewende entlang führen
    for (const w of best.wenden) {
      if (w.drin || !w.wechsel) continue;
      const nah = (r, p) => r.reduce((m, q, i) => abst(q, p) < abst(r[m], p) ? i : m, 0);
      const r = mittelringe.map(verdichten).sort((a, b) => abstLinie(w.von, a) + abstLinie(w.nach, a) - abstLinie(w.von, b) - abstLinie(w.nach, b))[0];
      if (!r) continue;
      const k = r.slice(0, -1), i = nah(k, w.von), j = nah(k, w.nach), weg = d => { const l = [k[i]]; for (let m = i; m !== j;) { m = (m + d + k.length) % k.length; l.push(k[m]); } return [w.von, ...l, w.nach]; };
      w.p = [weg(1), weg(-1)].sort((a, b) => laenge(a) - laenge(b))[0]; w.laenge = laenge(w.p); w.drin = true; best.ausserhalb--;
    }
    // Vorgewende als Fläche: Feld ohne die Hauptfläche; um Hindernisse im Feld ein eigenes Stück
    const imRing = (p, r) => inFlaeche(p, [r]);
    const inseln = innenringe.filter(r => innenringe.some(x => x !== r && imRing(r[0], x))), haupt = innenringe.filter(r => !inseln.includes(r));
    const loecher = ringe.slice(1), flaechen = innenringe.length ? [[ringe[0], ...haupt, ...loecher.filter(l => !innenringe.some(r => imRing(l[0], r)))], ...inseln.map(r => [r, ...loecher.filter(l => imRing(l[0], r))])] : [];
    const raus = (p, tol) => vereinfachen(p, tol).map(um.zurueck);
    return {
      umfahrten: best.n, ausserhalb: best.ausserhalb,
      spuren: best.folge.map(s => ({ nr: s.nr, abstand: s.nr * breite, laenge: laenge(s.p), koord: raus(s.p, 0.01) })),
      wenden: best.wenden.map(w => ({ laenge: w.laenge, wechsel: w.wechsel, drin: w.drin, koord: raus(w.p, 0.02) })),
      vorgewendeFlaeche: flaechen.map(f => f.map(r => r.map(um.zurueck))),
      vorgewende: linien.flatMap((l, i) => l.map(r => ({ runde: i + 1, laenge: laenge(r), koord: r.map(um.zurueck) }))),
    };
  }

  // linie: Koordinaten der Referenzlinie, feld: Koordinaten des Polygons (mit Löchern), breite in m
  // Ergebnis: [{nr, abstand, laenge, koord}], nr 0 = auf der Referenzlinie, + links, − rechts davon
  function berechnen(linie, feld, breite) {
    const { um, stuecke } = grundlage(linie, feld, breite);
    return stuecke.map(s => ({ nr: s.nr, abstand: s.nr * breite, laenge: laenge(s.p), koord: vereinfachen(s.p, 0.01).map(um.zurueck) }));
  }
  function grundlage(linie, feld, breite) {
    const lons = feld[0].map(c => c[0]), lats = feld[0].map(c => c[1]);
    const um = ebeneUm((Math.min(...lons) + Math.max(...lons)) / 2, (Math.min(...lats) + Math.max(...lats)) / 2);
    const ringe = feld.map(r => { const m = r.map(um.hin); if (abst(m[0], m[m.length - 1]) > 0) m.push(m[0]); return m; });
    let ref = linie.map(um.hin).filter((p, i, l) => !i || abst(p, l[i - 1]) > 0.001);
    if (ref.length < 2) throw new Error('Die Referenzlinie hat keine Länge.');
    const geschlossen = ref.length > 3 && abst(ref[0], ref[ref.length - 1]) < 1;
    const xs = ringe[0].map(p => p[0]), ys = ringe[0].map(p => p[1]);
    const kasten = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    // so weit reicht das Feld höchstens von der Linie weg
    const ecken = [[kasten[0], kasten[1]], [kasten[0], kasten[3]], [kasten[2], kasten[1]], [kasten[2], kasten[3]]];
    const weit = Math.max(...ecken.map(e => abst(e, ref[0])));
    if (weit / breite > MAX_SPUREN) throw new Error('Das ergäbe zu viele Spuren. Bitte die Arbeitsbreite prüfen.');
    if (!geschlossen) ref = verlaengern(ref, weit + 50);
    ref = vereinfachen(ref, 0.02);
    const erg = [];
    const n = Math.ceil(weit / breite);
    for (let k = -n; k <= n; k++) {
      const l = k ? versetzen(ref, k * breite, kasten) : ref;
      for (const s of abschneiden(l, ringe)) {
        if (laenge(s) >= MIN_LAENGE) erg.push({ nr: k, p: s });
      }
    }
    return { um, ringe, kasten, stuecke: erg };
  }

  // Lange Seiten des Felds als mögliche Referenzlinien, eine halbe Arbeitsbreite innerhalb der Grenze.
  // Eine Seite endet an Ecken ab 30 Grad; sanfte Bögen bleiben eine Seite. Ergebnis: [{lage, laenge, gerade, koord}], längste zuerst
  function seiten(feld, breite, hoechstens) {
    const lons = feld[0].map(c => c[0]), lats = feld[0].map(c => c[1]);
    const um = ebeneUm((Math.min(...lons) + Math.max(...lons)) / 2, (Math.min(...lats) + Math.max(...lats)) / 2);
    const ringe = feld.map(r => { const m = r.map(um.hin); if (abst(m[0], m[m.length - 1]) > 0) m.push(m[0]); return m; });
    let r = ringe[0].slice(0, -1).filter((p, i, l) => abst(p, l[(i + 1) % l.length]) > 0.01);
    // am weitesten entfernten Punkt teilen, damit das Vereinfachen am Ring funktioniert
    const fern = r.reduce((m, p, i) => abst(p, r[0]) > abst(r[m], r[0]) ? i : m, 0);
    r = [...vereinfachen(r.slice(0, fern + 1), 0.3).slice(0, -1), ...vereinfachen([...r.slice(fern), r[0]], 0.3).slice(0, -1)];
    const n = r.length; if (n < 3) return [];
    const w = i => { const a = r[(i + n) % n], b = r[(i + 1) % n]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
    const ecken = r.map((_, i) => i).filter(i => Math.cos(w(i) - w(i - 1)) < Math.cos(Math.PI / 6));
    if (!ecken.length) ecken.push(0);
    const links = r.reduce((f, p, i) => f + p[0] * r[(i + 1) % n][1] - r[(i + 1) % n][0] * p[1], 0) > 0; // Feld liegt links der Umlaufrichtung
    const kasten = [Math.min(...r.map(p => p[0])), Math.min(...r.map(p => p[1])), Math.max(...r.map(p => p[0])), Math.max(...r.map(p => p[1]))];
    const LAGE = ['Ost', 'Nordost', 'Nord', 'Nordwest', 'West', 'Südwest', 'Süd', 'Südost'];
    return ecken.map((e, i) => {
      const bis = ecken[(i + 1) % ecken.length] + (i + 1 >= ecken.length ? n : 0), l = [];
      for (let k = e; k <= bis; k++) l.push(r[k % n]);
      const stueck = abschneiden(versetzen(l, (links ? 1 : -1) * breite / 2, kasten), ringe).sort((a, b) => laenge(b) - laenge(a))[0];
      if (!stueck) return null;
      const a = stueck[0], b = stueck[stueck.length - 1], gerade = vereinfachen(stueck, 0.2).length === 2;
      const aussen = Math.atan2(l[l.length - 1][1] - l[0][1], l[l.length - 1][0] - l[0][0]) + (links ? -1 : 1) * Math.PI / 2;
      return { lage: LAGE[((Math.round(aussen / (Math.PI / 4)) % 8) + 8) % 8], laenge: laenge(l), gerade, koord: (gerade ? [a, b] : vereinfachen(stueck, 0.05)).map(um.zurueck) };
    }).filter(x => x && x.laenge >= 15).sort((a, b) => b.laenge - a.laenge).slice(0, hoechstens || 6);
  }

  // Arbeitsbreite aus dem Namen der Linie, z. B. „Spursegmente 3 m“ oder „AB 7,5m“
  function breiteAusName(name) {
    const m = String(name || '').match(/(\d+(?:[.,]\d+)?)\s*m(?![a-zäöü²\d])/i);
    return m ? parseFloat(m[1].replace(',', '.')) : null;
  }
  // Abstand der Linie zum Feld in m (0 = Mitte der Linie liegt im Feld)
  function abstandZumFeld(linie, feld) {
    const um = ebeneUm(linie[0][0], linie[0][1]), l = linie.map(um.hin), r = feld.map(x => x.map(um.hin));
    if (l.some(p => inFlaeche(p, r)) || inFlaeche([(l[0][0] + l[l.length - 1][0]) / 2, (l[0][1] + l[l.length - 1][1]) / 2], r)) return 0;
    return Math.min(...l.map(p => abstLinie(p, r[0])));
  }

  window.SPUREN = { ebeneUm, vereinfachen, inFlaeche, abstLinie, berechnen, planen, seiten, wendewege, breiteAusName, abstandZumFeld };
})();

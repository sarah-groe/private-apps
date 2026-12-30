// Einfache Karte ohne Bibliothek: Hintergrundkacheln (Web Mercator) + eigene Ebenen auf einem Canvas.
(function () {
  const H = 20037508.342789244;
  const HINTERGRUND = {
    topplus: { url: 'https://sgx.geodatenzentrum.de/wmts_topplus_open/tile/1.0.0/web/default/WEBMERCATOR/{z}/{y}/{x}.png', max: 18, quelle: 'Karte: © BKG (dl-de/by-2-0), TopPlusOpen' },
    osm: { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', max: 19, quelle: '© OpenStreetMap-Mitwirkende' },
    luftbild: { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', max: 19, quelle: 'Luftbild: © Esri, Maxar, Earthstar Geographics' },
    ohne: null,
  };

  // Luftbild: Ebenenfarbe -> helle Entsprechung, berechnete Ebenen nach Art
  const LUFT = { '#2f6b3a': '#b9f04b', '#b5651d': '#ffb03b', '#3f6fa0': '#6fd3ff', '#8a6d1d': '#ffe25a', '#6b4a8a': '#cbb2ff', '#1f7a72': '#4df0d2', '#9a3b2e': '#ff8a5c', '#4f5d2f': '#e3ec9a' };
  const LUFT_ART = { spurlinie: '#ff8a1f', spur: '#ffffff', wende: '#4cc9ff', vorgewende: '#ffd400' };
  function aufhellen(f) {
    const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(f);
    if (!m) return '#ffffff';
    if (f === '#000000') return '#e6e6e6';
    const c = m.slice(1).map(x => parseInt(x, 16)), k = 255 / Math.max(...c, 1);
    return '#' + c.map(v => Math.round(v * k + (255 - v * k) * 0.35).toString(16).padStart(2, '0')).join('');
  }

  function erstellen(box, opt) {
    opt = opt || {};
    const canvas = document.createElement('canvas');
    const quelle = document.createElement('div');
    quelle.className = 'karte-quelle';
    box.append(canvas, quelle);
    const ctx = canvas.getContext('2d');
    let breite = 0, hoehe = 0, dpr = 1;
    let cx = 1110000, cy = 6600000, res = 1200; // Mitte Deutschland
    let hg = 'topplus', ebenen = [], auswahl = null;
    let felder = []; // {id, name, m: [x0, y0, x1, y1] in Web Mercator}: Marken, wenn die Felder in der Übersicht zu klein sind
    // Werkzeug: {typ:'zeichnen', p:[[x,y] in Web Mercator], onAendern} oder {typ:'wahl', features, gewaehlt:Set, onAendern}
    let bild = null; // {canvas, m: Box in Mercator}: Flächennachweis über den Ebenen
    let nur = null; // Set von Features, die gezeigt werden; null = alle
    let wz = null, ziehe = -1, zusatz = '';
    const kacheln = new Map();
    const cache = new WeakMap();
    let geplant = false;

    function groesse() {
      dpr = window.devicePixelRatio || 1;
      breite = box.clientWidth; hoehe = box.clientHeight;
      canvas.width = Math.round(breite * dpr); canvas.height = Math.round(hoehe * dpr);
      canvas.style.width = breite + 'px'; canvas.style.height = hoehe + 'px';
      zeichnen();
    }
    const zuBild = (x, y) => [(x - cx) / res + breite / 2, (cy - y) / res + hoehe / 2];
    const zuMerc = (px, py) => [cx + (px - breite / 2) * res, cy - (py - hoehe / 2) * res];

    function merc(features) {
      let m = cache.get(features);
      if (m) return m;
      const um = c => KBS.mercVor(c[0], c[1]);
      const geo = g => {
        if (!g) return null;
        switch (g.type) {
          case 'Point': return { t: 'P', k: [um(g.coordinates)] };
          case 'MultiPoint': return { t: 'P', k: g.coordinates.map(um) };
          case 'LineString': return { t: 'L', k: [g.coordinates.map(um)] };
          case 'MultiLineString': return { t: 'L', k: g.coordinates.map(l => l.map(um)) };
          case 'Polygon': return { t: 'F', k: [g.coordinates.map(r => r.map(um))] };
          case 'MultiPolygon': return { t: 'F', k: g.coordinates.map(p => p.map(r => r.map(um))) };
          case 'GeometryCollection': return g.geometries.length ? geo(g.geometries[0]) : null;
        }
        return null;
      };
      m = features.map(f => geo(f.geometry));
      cache.set(features, m);
      return m;
    }

    function kachel(z, x, y) {
      const def = HINTERGRUND[hg];
      const n = 1 << z;
      const xx = ((x % n) + n) % n;
      const k = hg + '/' + z + '/' + xx + '/' + y;
      let img = kacheln.get(k);
      if (!img) {
        img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => planen();
        img.onerror = () => { img.fehler = true; setTimeout(() => { if (kacheln.get(k) === img) kacheln.delete(k); }, 3000); }; // beim nächsten Zeichnen neu versuchen
        img.src = def.url.replace('{z}', z).replace('{x}', xx).replace('{y}', y);
        kacheln.set(k, img);
        if (kacheln.size > 600) kacheln.delete(kacheln.keys().next().value);
      }
      return img.complete && !img.fehler && img.naturalWidth ? img : null;
    }

    function farbeFuer(e, f) {
      if (!e.farbeNach || !e._bereich) return null;
      const v = f.properties ? f.properties[e.farbeNach] : null;
      if (typeof v !== 'number') return '#bbb';
      const [a, b] = e._bereich, t = b > a ? (v - a) / (b - a) : 0.5;
      return rampe(t);
    }

    const mitten = () => wz.p.length < 2 ? [] : wz.p.map((a, i) => { const b = wz.p[(i + 1) % wz.p.length]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }).slice(0, wz.p.length < 3 ? 1 : undefined);
    function werkzeugZeichnen() {
      const pfad = r => r.forEach((c, j) => { const [x, y] = zuBild(c[0], c[1]); j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.lineJoin = 'round';
      if (wz.typ === 'wahl') {
        merc(wz.features).forEach((g, i) => {
          const an = wz.gewaehlt.has(i);
          ctx.beginPath(); for (const p of g.k) for (const r of p) pfad(r);
          ctx.fillStyle = an ? 'rgba(255,212,0,.45)' : 'rgba(255,255,255,.12)'; ctx.fill('evenodd');
          ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = an ? 6 : 4; ctx.stroke();
          ctx.strokeStyle = an ? '#ffd400' : '#fff'; ctx.lineWidth = an ? 3 : 1.6; ctx.stroke();
        });
      } else if (wz.p.length) {
        ctx.beginPath(); pfad(wz.p); if (wz.p.length > 2) ctx.closePath();
        if (wz.p.length > 2) { ctx.fillStyle = 'rgba(255,212,0,.25)'; ctx.fill(); }
        ctx.strokeStyle = 'rgba(0,0,0,.65)'; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = '#ffd400'; ctx.lineWidth = 3; ctx.stroke();
        const punkt = (c, r, f) => { const [x, y] = zuBild(c[0], c[1]); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = f; ctx.fill(); ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 2; ctx.stroke(); };
        mitten().forEach(c => punkt(c, 5, 'rgba(255,255,255,.75)'));
        wz.p.forEach((c, i) => punkt(c, 8, i === ziehe ? '#ff8a1f' : '#fff'));
      }
      ctx.lineJoin = 'miter';
    }
    // Ecke (oder Kantenmitte, die dabei zur Ecke wird) unter dem Finger
    function eckeBei(x, y, finger) {
      const nah = (l, r) => { let b = -1, bd = r; l.forEach((c, i) => { const [px, py] = zuBild(c[0], c[1]), d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; b = i; } }); return b; };
      const e = nah(wz.p, finger ? 24 : 14);
      if (e >= 0) return e;
      const m = nah(mitten(), finger ? 18 : 10);
      if (m < 0) return -1;
      wz.p.splice(m + 1, 0, mitten()[m]);
      return m + 1;
    }

    // Auf dem Luftbild gehen dunkle Naturtöne unter: helle Farben, dazu dunkler statt weißer Rand
    const farbeVon = e => hg === 'luftbild' ? LUFT_ART[e.art] || LUFT[String(e.farbe).toLowerCase()] || aufhellen(e.farbe) : e.farbe;

    function zeichnen() {
      geplant = false;
      if (!breite) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#eef0e6';
      ctx.fillRect(0, 0, breite, hoehe);
      const def = HINTERGRUND[hg];
      if (def) {
        const z = Math.max(0, Math.min(def.max, Math.round(Math.log2(2 * H / 256 / res))));
        const n = 1 << z, kg = 2 * H / n; // Kachelgröße in m
        const [x0, y0] = zuMerc(0, 0), [x1, y1] = zuMerc(breite, hoehe);
        const ix0 = Math.floor((x0 + H) / kg), ix1 = Math.floor((x1 + H) / kg);
        const iy0 = Math.max(0, Math.floor((H - y0) / kg)), iy1 = Math.min(n - 1, Math.floor((H - y1) / kg));
        const px = kg / res;
        for (let y = iy0; y <= iy1; y++) for (let x = ix0; x <= ix1; x++) {
          const img = kachel(z, x, y);
          const [sx, sy] = zuBild(x * kg - H, H - y * kg);
          if (img) ctx.drawImage(img, Math.floor(sx), Math.floor(sy), Math.ceil(px) + 1, Math.ceil(px) + 1);
        }
        quelle.textContent = def.quelle + (zusatz ? ' · ' + zusatz : '');
      } else quelle.textContent = zusatz;

      const luft = hg === 'luftbild', saum = luft ? 'rgba(0,0,0,.65)' : '#fff';
      for (const e of ebenen) {
        if (!e.sichtbar) continue;
        const farbe = farbeVon(e);
        const ms = merc(e.features);
        const viele = e.features.length > 5000;
        ms.forEach((g, i) => {
          if (!g) return;
          const f = e.features[i];
          if (nur && !nur.has(f)) return;
          const fc = farbeFuer(e, f);
          ctx.lineWidth = 2;
          ctx.strokeStyle = farbe;
          if (g.t === 'P') {
            ctx.fillStyle = fc || farbe;
            for (const c of g.k) {
              const [x, y] = zuBild(c[0], c[1]);
              if (x < -10 || y < -10 || x > breite + 10 || y > hoehe + 10) continue;
              if (viele) ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
              else if (/^[AB]$/.test((f.properties || {}).name)) { // Anfang und Ende einer Spurlinie
                ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
                ctx.fillStyle = luft ? '#1b1b1b' : '#fff'; ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(f.properties.name, x, y + 0.5); ctx.fillStyle = fc || farbe;
              } else { ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke(); }
            }
          } else if (g.t === 'L') {
            ctx.beginPath();
            for (const l of g.k) l.forEach((c, j) => { const [x, y] = zuBild(c[0], c[1]); j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
            // heller Rand, damit die Linie auch direkt neben einer Feldgrenze und auf dem Luftbild zu sehen ist
            ctx.lineJoin = ctx.lineCap = 'round';
            if (['spur', 'wende', 'vorgewende'].includes((f.properties || {}).art)) { if (luft && res < 0.35) { ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 3.6; ctx.stroke(); } ctx.strokeStyle = fc || farbe; ctx.lineWidth = luft ? (res < 0.35 ? 1.6 : 0.9) : 1.3; ctx.stroke(); } // viele dicht nebeneinander: dünn
            else {
              ctx.strokeStyle = saum; ctx.lineWidth = 7; ctx.stroke();
              ctx.strokeStyle = fc || farbe; ctx.lineWidth = 4; ctx.stroke();
            }
            ctx.lineJoin = 'miter'; ctx.lineCap = 'butt';
          } else {
            ctx.beginPath();
            for (const p of g.k) for (const r of p) r.forEach((c, j) => { const [x, y] = zuBild(c[0], c[1]); j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
            ctx.fillStyle = fc ? fc : farbe + (luft ? '26' : '40');
            ctx.globalAlpha = fc ? 0.75 : 1;
            ctx.fill('evenodd');
            ctx.globalAlpha = 1;
            if (!viele || !fc) {
              if (luft && !fc) { ctx.strokeStyle = saum; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = farbe; ctx.lineWidth = 2.5; }
              ctx.stroke();
            }
          }
        });
      }
      if (bild) {
        const [x0, y0] = zuBild(bild.m[0], bild.m[3]), [x1, y1] = zuBild(bild.m[2], bild.m[1]);
        ctx.globalAlpha = 0.85; ctx.imageSmoothingEnabled = false; ctx.drawImage(bild.canvas, x0, y0, x1 - x0, y1 - y0); ctx.imageSmoothingEnabled = true; ctx.globalAlpha = 1;
      }
      if (wz) { werkzeugZeichnen(); return; }
      const belegt = [];
      for (const f of felderKlein(120)) {
        const [x, y] = f.p;
        if (x < -20 || y < -20 || x > breite + 20 || y > hoehe + 20) continue;
        const halb = Math.max(f.m[2] - f.m[0], f.m[3] - f.m[1]) / res / 2, ab = halb < 14 ? 14 : halb + 4; // Name neben der Marke bzw. dem Umriss
        if (halb < 14) { ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fillStyle = luft ? '#b9f04b' : '#2f6b3a'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = luft ? '#1b1b1b' : '#fff'; ctx.stroke(); }
        ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        const w = ctx.measureText(f.name).width, links = x + ab + 10 + w > breite - 60, r = [links ? x - ab - 10 - w : x + ab, y - 11, w + 10, 22];
        if (belegt.some(q => r[0] < q[0] + q[2] && q[0] < r[0] + r[2] && r[1] < q[1] + q[3] && q[1] < r[1] + r[3])) continue; // überlappende Namen weglassen
        belegt.push(r);
        ctx.fillStyle = 'rgba(255,253,248,.92)'; ctx.fillRect(...r); ctx.fillStyle = '#2f332b'; ctx.fillText(f.name, r[0] + 5, y);
      }
      if (auswahl) {
        const g = merc(auswahl.ebene.features)[auswahl.ebene.features.indexOf(auswahl.feature)];
        if (g) {
          ctx.beginPath();
          if (g.t === 'P') for (const c of g.k) { const [x, y] = zuBild(c[0], c[1]); ctx.moveTo(x + 9, y); ctx.arc(x, y, 9, 0, 7); }
          else for (const p of (g.t === 'L' ? [g.k] : g.k)) for (const r of p) r.forEach((c, j) => { const [x, y] = zuBild(c[0], c[1]); j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
          ctx.strokeStyle = luft ? '#1b1b1b' : '#fff'; ctx.lineWidth = 5; ctx.stroke();
          ctx.strokeStyle = luft ? '#fff' : '#1b1b1b'; ctx.lineWidth = 3; ctx.setLineDash([6, 4]); ctx.stroke(); ctx.setLineDash([]);
        }
      }
    }
    const felderKlein = (px = 28) => felder.filter(f => Math.max(f.m[2] - f.m[0], f.m[3] - f.m[1]) / res < px).map(f => Object.assign({ p: zuBild((f.m[0] + f.m[2]) / 2, (f.m[1] + f.m[3]) / 2) }, f));
    // Ausschnitt für einen Bereich; rechts bleibt Platz für die Kartenknöpfe
    const RAND = () => breite > 200 ? 56 : 0;
    const resFuer = ([x0, y0, x1, y1]) => Math.max(0.05, (x1 - x0) / Math.max(breite - 40 - RAND(), 50), (y1 - y0) / Math.max(hoehe - 40, 50), x1 - x0 || y1 - y0 ? 0 : 0.3);
    const zeigeMerc = m => { res = resFuer(m); cx = (m[0] + m[2]) / 2 + RAND() / 2 * res; cy = (m[1] + m[3]) / 2; planen(); };
    const boxMerc = b => [...KBS.mercVor(b[0], b[1]), ...KBS.mercVor(b[2], b[3])];
    const huelle = l => [Math.min(...l.map(m => m[0])), Math.min(...l.map(m => m[1])), Math.max(...l.map(m => m[2])), Math.max(...l.map(m => m[3]))];
    function planen() { if (!geplant) { geplant = true; requestAnimationFrame(zeichnen); } }

    function zoomUm(faktor, px, py) {
      const [mx, my] = zuMerc(px, py);
      res = Math.max(0.05, Math.min(80000, res / faktor));
      cx = mx - (px - breite / 2) * res; cy = my + (py - hoehe / 2) * res;
      planen();
    }

    // ---------- Antippen ----------
    function imRing(p, r) {
      let in_ = false;
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) in_ = !in_;
      return in_;
    }
    function abstandStrecke(p, a, b) {
      const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
      let t = l ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l : 0; t = Math.max(0, Math.min(1, t));
      return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
    }
    function treffer(px, py) {
      const p = zuMerc(px, py), tol = 9 * res;
      for (let n = ebenen.length - 1; n >= 0; n--) {
        const e = ebenen[n]; if (!e.sichtbar) continue;
        const ms = merc(e.features);
        let best = null, bd = Infinity;
        for (let i = ms.length - 1; i >= 0; i--) {
          const g = ms[i]; if (!g || (nur && !nur.has(e.features[i]))) continue;
          if (g.t === 'P') for (const c of g.k) { const d = Math.hypot(c[0] - p[0], c[1] - p[1]); if (d < tol && d < bd) { bd = d; best = i; } }
          else if (g.t === 'L') for (const l of g.k) for (let j = 1; j < l.length; j++) { const d = abstandStrecke(p, l[j - 1], l[j]); if (d < tol && d < bd) { bd = d; best = i; } }
          else if (best === null) for (const poly of g.k) if (imRing(p, poly[0]) && !poly.slice(1).some(r => imRing(p, r))) { best = i; bd = tol; break; }
        }
        if (best !== null) return { ebene: e, feature: e.features[best] };
      }
      return null;
    }

    // ---------- Gesten ----------
    const zeiger = new Map();
    let start = null, pinch = null;
    canvas.addEventListener('pointerdown', ev => {
      canvas.setPointerCapture(ev.pointerId);
      zeiger.set(ev.pointerId, [ev.offsetX, ev.offsetY]);
      if (zeiger.size === 1) {
        start = { x: ev.offsetX, y: ev.offsetY, cx, cy, bewegt: false };
        ziehe = wz && wz.typ === 'zeichnen' ? eckeBei(ev.offsetX, ev.offsetY, ev.pointerType === 'touch') : -1;
        if (ziehe >= 0) planen();
      } else ziehe = -1;
      if (zeiger.size === 2) { const [a, b] = [...zeiger.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), res, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; }
    });
    canvas.addEventListener('pointermove', ev => {
      if (!zeiger.has(ev.pointerId)) return;
      zeiger.set(ev.pointerId, [ev.offsetX, ev.offsetY]);
      if (zeiger.size === 2 && pinch) {
        const [a, b] = [...zeiger.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        const [mx, my] = zuMerc(pinch.m[0], pinch.m[1]);
        res = Math.max(0.05, Math.min(80000, pinch.res * pinch.d / Math.max(d, 1)));
        cx = mx - (pinch.m[0] - breite / 2) * res; cy = my + (pinch.m[1] - hoehe / 2) * res;
        if (start) start.bewegt = true;
        planen();
      } else if (start && zeiger.size === 1) {
        const dx = ev.offsetX - start.x, dy = ev.offsetY - start.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) start.bewegt = true;
        if (ziehe >= 0) { if (start.bewegt) { wz.p[ziehe] = zuMerc(ev.offsetX, ev.offsetY); wz.onAendern(); planen(); } }
        else if (start.bewegt) { cx = start.cx - dx * res; cy = start.cy + dy * res; planen(); }
      }
    });
    const ende = ev => {
      zeiger.delete(ev.pointerId);
      if (zeiger.size < 2) pinch = null;
      if (zeiger.size === 0 && start) {
        if (wz) {
          if (ziehe < 0 && !start.bewegt && ev.type === 'pointerup') {
            const m = zuMerc(ev.offsetX, ev.offsetY);
            if (wz.typ === 'zeichnen') wz.p.push(m);
            else {
              const i = merc(wz.features).findIndex(g => g.k.some(p => imRing(m, p[0]) && !p.slice(1).some(r => imRing(m, r))));
              if (i >= 0) { if (!wz.gewaehlt.delete(i)) wz.gewaehlt.add(i); }
            }
          }
          ziehe = -1; wz.onAendern(); planen();
        } else if (!start.bewegt && ev.type === 'pointerup') {
          const marke = felderKlein().find(f => Math.hypot(f.p[0] - ev.offsetX, f.p[1] - ev.offsetY) < 20);
          if (marke && opt.onFeld) { start = null; opt.onFeld(marke.id); return; }
          auswahl = treffer(ev.offsetX, ev.offsetY);
          planen();
          if (opt.onTipp) opt.onTipp(auswahl);
        }
        start = null;
      } else if (zeiger.size === 1) { const [p] = [...zeiger.values()]; start = { x: p[0], y: p[1], cx, cy, bewegt: true }; }
    };
    canvas.addEventListener('pointerup', ende);
    canvas.addEventListener('pointercancel', ende);
    canvas.addEventListener('wheel', ev => { ev.preventDefault(); zoomUm(Math.pow(1.0018, -ev.deltaY), ev.offsetX, ev.offsetY); }, { passive: false });
    canvas.addEventListener('dblclick', ev => { if (!wz) zoomUm(2, ev.offsetX, ev.offsetY); });
    new ResizeObserver(groesse).observe(box);
    groesse();

    return {
      setzeEbenen(liste) {
        ebenen = liste;
        for (const e of ebenen) {
          if (e.farbeNach) {
            let a = Infinity, b = -Infinity;
            for (const f of e.features) { const v = f.properties && f.properties[e.farbeNach]; if (typeof v === 'number') { if (v < a) a = v; if (v > b) b = v; } }
            e._bereich = isFinite(a) ? [a, b] : null;
          } else e._bereich = null;
        }
        if (auswahl && !ebenen.includes(auswahl.ebene)) auswahl = null;
        planen();
      },
      zeigeAlles(nur) {
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (const e of nur ? [].concat(nur) : ebenen) {
          if (!nur && !e.sichtbar) continue;
          for (const g of merc(e.features)) {
            if (!g) continue;
            const pts = g.t === 'P' ? g.k : g.t === 'L' ? g.k.flat() : g.k.flat(2);
            for (const c of pts) { if (c[0] < x0) x0 = c[0]; if (c[0] > x1) x1 = c[0]; if (c[1] < y0) y0 = c[1]; if (c[1] > y1) y1 = c[1]; }
          }
        }
        if (!isFinite(x0)) return;
        zeigeMerc([x0, y0, x1, y1]);
      },
      zeichnen(ring, onAendern) { auswahl = null; ziehe = -1; wz = { typ: 'zeichnen', p: (ring || []).map(c => KBS.mercVor(c[0], c[1])), onAendern }; planen(); },
      waehlen(features, onAendern, vorwahl) { auswahl = null; ziehe = -1; wz = { typ: 'wahl', features, gewaehlt: new Set(vorwahl || []), onAendern }; planen(); },
      werkzeugEnde() { wz = null; ziehe = -1; planen(); },
      ecken: () => wz && wz.typ === 'zeichnen' ? wz.p.map(c => KBS.mercZurueck(c[0], c[1]).map(v => Math.round(v * 1e8) / 1e8)) : [],
      eckeZurueck() { if (wz && wz.p) { wz.p.pop(); wz.onAendern(); planen(); } },
      gewaehlt: () => wz && wz.typ === 'wahl' ? [...wz.gewaehlt].map(i => wz.features[i]) : [],
      zusatzQuelle(t) { zusatz = t; planen(); },
      nurZeigen(menge) { nur = menge; if (nur && auswahl && !nur.has(auswahl.feature)) auswahl = null; planen(); },
      ueberlagern(canvas, box) { bild = canvas ? { canvas, m: boxMerc(box) } : null; planen(); },
      // Boxen in Grad: [Länge min, Breite min, Länge max, Breite max]
      setzeFelder(liste) { felder = liste.map(f => ({ id: f.id, name: f.name, m: boxMerc(f.box) })); planen(); },
      zeigeBoxen(l) { if (l.length) zeigeMerc(huelle(l.map(boxMerc))); },
      zeigeBox(b) { zeigeMerc(boxMerc(b)); },
      // Sind die Felder noch zu erkennen, wenn alle zugleich zu sehen sind?
      passtAlles(boxen) { const m = boxen.map(boxMerc), r = resFuer(huelle(m)); return m.filter(q => Math.max(q[2] - q[0], q[3] - q[1]) / r >= 45).length * 2 >= m.length; },
      ausschnittGrad: () => [...KBS.mercZurueck(...zuMerc(0, hoehe)), ...KBS.mercZurueck(...zuMerc(breite, 0))],
      ausschnitt: () => { const [x0, y0] = zuMerc(0, hoehe), [x1, y1] = zuMerc(breite, 0); return { m: [x0, y0, x1, y1], res }; },
      hintergrund(name) { hg = name in HINTERGRUND ? name : 'topplus'; planen(); },
      zoom(f) { zoomUm(f, breite / 2, hoehe / 2); },
      auswaehlen(a) { auswahl = a; planen(); },
      farbe: farbeVon,
      neu: planen,
      sofort: zeichnen,
    };
  }

  // Farbverlauf für Mengen: hell (wenig) -> dunkelgrün (viel)
  const STUFEN = [[247, 236, 190], [214, 226, 150], [150, 196, 110], [80, 150, 80], [30, 95, 55]];
  function rampe(t) {
    t = Math.max(0, Math.min(1, t)) * (STUFEN.length - 1);
    const i = Math.min(STUFEN.length - 2, Math.floor(t)), f = t - i;
    const c = STUFEN[i].map((v, k) => Math.round(v + (STUFEN[i + 1][k] - v) * f));
    return 'rgb(' + c.join(',') + ')';
  }

  window.KARTE = { erstellen, rampe, HINTERGRUND };
})();

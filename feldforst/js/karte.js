// Einfache Karte ohne Bibliothek: Hintergrundkacheln (Web Mercator) + eigene Ebenen auf einem Canvas.
(function () {
  const H = 20037508.342789244;
  const HINTERGRUND = {
    topplus: { url: 'https://sgx.geodatenzentrum.de/wmts_topplus_open/tile/1.0.0/web/default/WEBMERCATOR/{z}/{y}/{x}.png', max: 18, quelle: 'Karte: © BKG (dl-de/by-2-0), TopPlusOpen' },
    osm: { url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', max: 19, quelle: '© OpenStreetMap-Mitwirkende' },
    luftbild: { url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', max: 19, quelle: 'Luftbild: © Esri, Maxar, Earthstar Geographics' },
    ohne: null,
  };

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
        img.onerror = () => { img.fehler = true; };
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
        quelle.textContent = def.quelle;
      } else quelle.textContent = '';

      for (const e of ebenen) {
        if (!e.sichtbar) continue;
        const ms = merc(e.features);
        const viele = e.features.length > 5000;
        ms.forEach((g, i) => {
          if (!g) return;
          const f = e.features[i];
          const fc = farbeFuer(e, f);
          ctx.lineWidth = 2;
          ctx.strokeStyle = e.farbe;
          if (g.t === 'P') {
            ctx.fillStyle = fc || e.farbe;
            for (const c of g.k) {
              const [x, y] = zuBild(c[0], c[1]);
              if (x < -10 || y < -10 || x > breite + 10 || y > hoehe + 10) continue;
              if (viele) ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
              else if (/^[AB]$/.test((f.properties || {}).name)) { // Anfang und Ende einer Spurlinie
                ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
                ctx.fillStyle = '#fff'; ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(f.properties.name, x, y + 0.5); ctx.fillStyle = fc || e.farbe;
              } else { ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; ctx.stroke(); }
            }
          } else if (g.t === 'L') {
            ctx.beginPath();
            for (const l of g.k) l.forEach((c, j) => { const [x, y] = zuBild(c[0], c[1]); j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
            // heller Rand, damit die Linie auch direkt neben einer Feldgrenze und auf dem Luftbild zu sehen ist
            ctx.lineJoin = ctx.lineCap = 'round';
            if (['spur', 'wende', 'vorgewende'].includes((f.properties || {}).art)) { ctx.strokeStyle = fc || e.farbe; ctx.lineWidth = 1.3; ctx.stroke(); } // viele dicht nebeneinander: dünn
            else {
              ctx.strokeStyle = '#fff'; ctx.lineWidth = 7; ctx.stroke();
              ctx.strokeStyle = fc || e.farbe; ctx.lineWidth = 4; ctx.stroke();
            }
            ctx.lineJoin = 'miter'; ctx.lineCap = 'butt';
          } else {
            ctx.beginPath();
            for (const p of g.k) for (const r of p) r.forEach((c, j) => { const [x, y] = zuBild(c[0], c[1]); j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
            ctx.fillStyle = fc ? fc : e.farbe + '40';
            ctx.globalAlpha = fc ? 0.75 : 1;
            ctx.fill('evenodd');
            ctx.globalAlpha = 1;
            if (!viele || !fc) ctx.stroke();
          }
        });
      }
      if (auswahl) {
        const g = merc(auswahl.ebene.features)[auswahl.ebene.features.indexOf(auswahl.feature)];
        if (g) {
          ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 3; ctx.setLineDash([6, 4]);
          ctx.beginPath();
          if (g.t === 'P') for (const c of g.k) { const [x, y] = zuBild(c[0], c[1]); ctx.moveTo(x + 9, y); ctx.arc(x, y, 9, 0, 7); }
          else for (const p of (g.t === 'L' ? [g.k] : g.k)) for (const r of p) r.forEach((c, j) => { const [x, y] = zuBild(c[0], c[1]); j ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
          ctx.stroke(); ctx.setLineDash([]);
        }
      }
    }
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
          const g = ms[i]; if (!g) continue;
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
      if (zeiger.size === 1) start = { x: ev.offsetX, y: ev.offsetY, cx, cy, bewegt: false };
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
        if (start.bewegt) { cx = start.cx - dx * res; cy = start.cy + dy * res; planen(); }
      }
    });
    const ende = ev => {
      zeiger.delete(ev.pointerId);
      if (zeiger.size < 2) pinch = null;
      if (zeiger.size === 0 && start) {
        if (!start.bewegt && ev.type === 'pointerup') {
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
    canvas.addEventListener('dblclick', ev => zoomUm(2, ev.offsetX, ev.offsetY));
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
        for (const e of nur ? [nur] : ebenen) {
          if (!nur && !e.sichtbar) continue;
          for (const g of merc(e.features)) {
            if (!g) continue;
            const pts = g.t === 'P' ? g.k : g.t === 'L' ? g.k.flat() : g.k.flat(2);
            for (const c of pts) { if (c[0] < x0) x0 = c[0]; if (c[0] > x1) x1 = c[0]; if (c[1] < y0) y0 = c[1]; if (c[1] > y1) y1 = c[1]; }
          }
        }
        if (!isFinite(x0)) return;
        cx = (x0 + x1) / 2; cy = (y0 + y1) / 2;
        res = Math.max(0.3, Math.max((x1 - x0) / Math.max(breite - 40, 50), (y1 - y0) / Math.max(hoehe - 40, 50)));
        planen();
      },
      hintergrund(name) { hg = name in HINTERGRUND ? name : 'topplus'; planen(); },
      zoom(f) { zoomUm(f, breite / 2, hoehe / 2); },
      auswaehlen(a) { auswahl = a; planen(); },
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

/* Abgleich zwischen Geräten (z. B. iPhone und Mac) über eine Datei, ohne Cloud-Dienst.
   Gleiches Prinzip wie im Wochenplaner:
   - Bei jedem Speichern merkt sich die App pro Buch und pro Einstellung, wann es geändert oder gelöscht wurde
     (nur Prüfsummen und Zeitstempel, localStorage „lesespur-abgleich“).
   - „Stand senden“ speichert alles plus Zeitstempel als Datei, „Stand holen“ führt beide Stände zusammen:
     pro Buch gewinnt die neuere Änderung, Gelöschtes bleibt gelöscht.
   Braucht window.LS aus index.html (books, settings, save, render, toast, toastUndo, herunterladen, esc). */
window.AB = (() => {
  const KEY = "lesespur-abgleich", FORMAT = "lesespur-abgleich";
  const L = window.LS;
  let m = null;

  const daten = () => ({ books: L.books, settings: L.settings });
  const clone = x => JSON.parse(JSON.stringify(x));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const isObj = v => v && typeof v === "object" && !Array.isArray(v);
  function hash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + s.length.toString(36); }
  /* Einträge: jedes Buch (nach id) und jeder Schlüssel der Einstellungen */
  function flat(d) {
    const b = {}, st = {};
    (Array.isArray(d.books) ? d.books : []).forEach(x => { if (x && x.id != null) b[String(x.id)] = x; });
    if (isObj(d.settings)) Object.keys(d.settings).forEach(k => st[k] = d.settings[k]);
    return { books: b, settings: st };
  }
  function hashes(d) { const f = flat(d), h = {}; Object.keys(f).forEach(p => { h[p] = {}; Object.keys(f[p]).forEach(x => h[p][x] = hash(JSON.stringify(f[p][x]))); }); return h; }

  function load() {
    try { m = JSON.parse(localStorage.getItem(KEY)); } catch (e) { m = null; }
    if (!m || !m.h) m = { dev: uid(), h: hashes(daten()), t: {}, del: {}, change: 0, send: 0, get: 0, used: false };
    m.t = m.t || {}; m.del = m.del || {};
    persist();
  }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) {} }

  function track() {
    if (!m) return;
    const now = Date.now(), h = hashes(daten()), cut = now - 120 * 864e5;
    let changed = false;
    Object.keys(h).forEach(p => { const old = m.h[p] || {};
      Object.keys(h[p]).forEach(x => { if (old[x] !== h[p][x]) { (m.t[p] = m.t[p] || {})[x] = now; if (m.del[p]) delete m.del[p][x]; changed = true; } });
      Object.keys(old).forEach(x => { if (!(x in h[p])) { (m.del[p] = m.del[p] || {})[x] = now; if (m.t[p]) delete m.t[p][x]; changed = true; } }); });
    Object.keys(m.del).forEach(p => Object.keys(m.del[p]).forEach(x => { if (m.del[p][x] < cut) delete m.del[p][x]; }));
    m.h = h;
    if (changed) m.change = now;
    persist();
  }

  function merge(file) {
    if (!file || file.format !== FORMAT || !isObj(file.daten)) throw new Error("Das ist keine Abgleich-Datei");
    if (file.dev === m.dev) return { self: true, n: 0 };
    const R = { d: clone(file.daten), t: file.t || {}, del: file.del || {} };
    /* Noch nie abgeglichen und hier nichts geändert: Stand des anderen Geräts komplett übernehmen */
    if (!m.used && !m.change) {
      const before = JSON.stringify(daten());
      L.books = Array.isArray(R.d.books) ? R.d.books : []; L.settings = isObj(R.d.settings) ? R.d.settings : {};
      m.t = clone(R.t); m.del = clone(R.del); m.h = hashes(daten()); m.get = Date.now(); m.used = true; m.peer = file.geraet || ""; persist();
      return { ganz: true, n: before === JSON.stringify(daten()) ? 0 : 1 };
    }
    const Lc = { d: clone(daten()), t: m.t, del: m.del };
    const fl = flat(Lc.d), fr = flat(R.d), nt = {}, nd = {}, res = {};
    let n = 0;
    ["books", "settings"].forEach(p => {
      const il = fl[p], ir = fr[p]; res[p] = {}; nt[p] = {}; nd[p] = {};
      const keys = new Set([...Object.keys(il), ...Object.keys(ir), ...Object.keys(Lc.t[p] || {}), ...Object.keys(R.t[p] || {}), ...Object.keys(Lc.del[p] || {}), ...Object.keys(R.del[p] || {})]);
      keys.forEach(x => {
        const st = (S, it) => x in it ? ((S.t[p] || {})[x] || 0) : ((S.del[p] || {})[x] ?? -1);
        const lt = st(Lc, il), rt = st(R, ir), useR = rt > lt, S = useR ? ir : il, t = Math.max(lt, rt, 0);
        if (x in S) { res[p][x] = S[x]; nt[p][x] = useR ? rt : lt; } else if (t > 0) nd[p][x] = t;
        if (useR && JSON.stringify(il[x]) !== JSON.stringify(ir[x])) n++;
      });
    });
    /* Reihenfolge der Bücher: erst die bisherigen, dann neue vom anderen Gerät */
    const order = [...new Set([...Object.keys(fl.books), ...Object.keys(fr.books)])];
    L.books = order.filter(x => x in res.books).map(x => res.books[x]);
    L.settings = res.settings;
    m.t = nt; m.del = nd; m.h = hashes(daten()); m.get = Date.now(); m.used = true; m.peer = file.geraet || "";
    persist();
    return { n };
  }

  function geraet() { const u = navigator.userAgent; return /iPhone/.test(u) ? "iPhone" : /iPad/.test(u) ? "iPad" : /Android/.test(u) ? "Android" : /Mac/.test(u) ? "Mac" : "Computer"; }
  function senden() {
    track();
    const d = new Date(), stamp = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") + "-" + String(d.getHours()).padStart(2, "0") + String(d.getMinutes()).padStart(2, "0");
    const file = { format: FORMAT, version: 1, gesendet: d.toISOString(), dev: m.dev, geraet: geraet(), daten: daten(), t: m.t, del: m.del };
    L.herunterladen(JSON.stringify(file), "lesespur-abgleich-" + stamp + ".json", "application/json");
    m.send = Date.now(); m.used = true; persist();
    L.toast("Stand gesendet. Auf dem anderen Gerät „Stand holen“ tippen.");
    L.render();
  }
  function holen(d) {
    const snap = JSON.stringify(daten()), mm = JSON.stringify(m);
    const r = merge(d);
    if (r.self) { L.toast("Diese Datei kommt von diesem Gerät. Wähle die Datei vom anderen Gerät."); return; }
    L.save(); L.render();
    const undo = () => { const s = JSON.parse(snap); L.books = s.books; L.settings = s.settings; m = JSON.parse(mm); persist(); L.save(); L.render(); };
    const msg = r.ganz ? (r.n ? "Stand vom anderen Gerät übernommen" : "Alles war schon auf dem gleichen Stand")
      : r.n ? r.n + (r.n === 1 ? " Änderung" : " Änderungen") + " vom anderen Gerät übernommen" : "Alles war schon auf dem gleichen Stand";
    L.toastUndo(msg, undo);
  }

  const when = t => { if (!t) return "noch nie"; const d = new Date(t), hm = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    return d.toDateString() === new Date().toDateString() ? "heute " + hm : d.getDate() + "." + (d.getMonth() + 1) + ". " + hm; };
  const offen = () => m && m.used && m.change > Math.max(m.send || 0, m.get || 0);
  function panel() {
    if (!m) return "";
    return `<div class="card" id="abgleich"><h2><svg class="sym"><use href="#i-refresh"/></svg> iPhone &amp; Mac abgleichen</h2>
      <span class="muted">Ohne Cloud-Dienst: Der Stand wandert als Datei von Gerät zu Gerät, am besten über iCloud Drive. Beim Holen werden beide Stände zusammengeführt. Pro Buch gilt die neuere Änderung.</span>
      <ol class="muted"><li>Am Gerät, an dem du zuletzt etwas eingetragen hast: <b>Stand senden</b>.</li><li>Am anderen Gerät: <b>Stand holen</b> und die neueste Datei <i>lesespur-abgleich-…</i> wählen.</li></ol>
      <div class="quick"><button type="button" class="primary" data-ab="send"><svg class="sym"><use href="#i-upload"/></svg>Stand senden</button>
        <label class="ghost" style="cursor:pointer"><svg class="sym"><use href="#i-download"/></svg>Stand holen<input type="file" accept=".json,application/json" data-ab="file" hidden></label></div>
      <span class="muted">Dieses Gerät (${L.esc(geraet())}): zuletzt gesendet ${when(m.send)}, zuletzt geholt ${when(m.get)}${offen() ? ". <b>Seitdem geändert.</b>" : "."}</span></div>`;
  }
  document.addEventListener("click", e => { if (e.target.closest('[data-ab="send"]')) senden(); });
  document.addEventListener("change", e => {
    const t = e.target; if (t.dataset.ab !== "file" || !t.files[0]) return;
    const f = t.files[0]; t.value = "";
    f.text().then(s => { try { holen(JSON.parse(s)); } catch (err) { L.toast(err instanceof SyntaxError ? "Datei nicht lesbar" : err.message); } });
  });

  /* load() erst, wenn die Bücher geladen sind: index.html ruft AB.start() auf */
  /* Hinweis unter der Kopfzeile, wenn seit dem letzten Senden geändert */
  const hinweis = () => { const el = document.getElementById("abHinweis"); if (el) el.hidden = !offen(); };
  const sub = document.getElementById("sub");
  if (sub) { const p = document.createElement("p"); p.id = "abHinweis"; p.hidden = true; p.style.cssText = "margin:6px 0 0;font-size:13px";
    p.innerHTML = 'Seit dem letzten Abgleich geändert. <button type="button" class="ghost" data-ab="send" style="padding:3px 10px;font-size:13px">Stand senden</button>'; sub.after(p); }
  const t0 = track; const trackAndHint = () => { t0(); hinweis(); };
  function start() { if (!m) load(); hinweis(); }
  return { start, track: trackAndHint, merge, holen, panel, isFile: d => d && d.format === FORMAT, _m: () => m };
})();

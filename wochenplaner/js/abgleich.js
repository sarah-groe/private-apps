/* Abgleich zwischen Geräten (z. B. Handy und Mac) über eine Datei, ohne Cloud-Dienst.
   - Bei jedem Speichern merkt sich die App, welcher Eintrag wann geändert oder gelöscht wurde
     (nur Prüfsummen und Zeitstempel, im localStorage „wochenplaner-abgleich“).
   - „Stand senden“ speichert alle Daten plus diese Zeitstempel als Datei (z. B. nach iCloud Drive).
   - „Stand holen“ liest so eine Datei und führt beide Stände zusammen: pro Eintrag gewinnt die neuere Änderung.
   Eintrag = ein Rezept, ein Vorrat, eine Aufgabe, ein Routine-Punkt, ein Tag im Plan, ein Trainingstag usw. */
const AB = (() => {
  const KEY = "wochenplaner-abgleich", FORMAT = "wochenplaner-abgleich";
  const AREAS = ["essen", "haushalt", "sport", "einstellungen"];
  const WEEKS = ["plan", "cooked", "leftover", "away", "dismissed", "checked"]; // hängen an essen.weekStart
  let m = null;

  const daten = () => ({ essen: state, haushalt: hh, sport: sp, einstellungen: cfg });
  const clone = x => JSON.parse(JSON.stringify(x));
  function hash(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + s.length.toString(36); }
  const isObj = v => v && typeof v === "object" && !Array.isArray(v);
  /* Art eines Felds: c = Liste mit ids, i = Liste einfacher Werte (pro Stelle), m = Objekt (pro Schlüssel), a = als Ganzes */
  function kind(v) {
    if (Array.isArray(v)) {
      if (v.length && v.every(x => isObj(x) && x.id != null)) return "c";
      if (v.every(x => x === null || typeof x !== "object")) return "i";
      return "a";
    }
    return isObj(v) ? "m" : "a";
  }
  function items(v, k) {
    const o = {};
    if (k === "c") v.forEach(x => o[String(x.id)] = x);
    else if (k === "i") v.forEach((x, i) => o[i] = x);
    else if (k === "m") Object.keys(v).forEach(x => o[x] = v[x]);
    else o[""] = v;
    return o;
  }
  /* Alle Einträge als { "bereich.feld": { art, einträge } } */
  function flat(d) {
    const out = {};
    AREAS.forEach(a => { const o = d[a]; if (!isObj(o)) return;
      Object.keys(o).forEach(f => { if (a === "essen" && (WEEKS.includes(f) || f === "weeks" || f === "weekStart")) return;
        const v = o[f], k = kind(v); out[a + "." + f] = { k, it: items(v, k) }; }); });
    /* Essensplan & Co. mit festem Wochendatum als Schlüssel, damit Blättern zwischen Wochen keine „Änderung“ ist */
    const e = d.essen;
    if (isObj(e)) { const it = {};
      const add = (ws, w) => WEEKS.forEach(f => { const o = w && w[f]; if (!isObj(o)) return;
        Object.keys(o).forEach(k => { const v = o[k]; if (!v || (isObj(v) && !Object.values(v).some(Boolean))) return; it[ws + "|" + f + "|" + k] = v; }); });
      Object.keys(e.weeks || {}).forEach(ws => add(ws, e.weeks[ws]));
      if (e.weekStart) add(e.weekStart, e);
      out["essen.~w"] = { k: "m", it }; }
    return out;
  }
  function hashes(d) { const f = flat(d), h = {}; Object.keys(f).forEach(p => { h[p] = {}; Object.keys(f[p].it).forEach(x => h[p][x] = hash(JSON.stringify(f[p].it[x]) ?? "u")); }); return h; }

  function load() {
    try { m = TESTMODUS ? null : JSON.parse(localStorage.getItem(KEY)); } catch (e) { m = null; }
    if (!m || !m.h) m = { dev: uid(), h: hashes(daten()), t: {}, del: {}, change: 0, send: 0, get: 0, used: false };
    m.t = m.t || {}; m.del = m.del || {};
    if (!m.h["essen.~w"]) { m.h = hashes(daten()); [...WEEKS, "weeks", "weekStart"].forEach(f => { delete m.t["essen." + f]; delete m.del["essen." + f]; }); }
    persist();
  }
  function persist() { if (TESTMODUS) return; try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) {} }

  /* Nach jedem Speichern: geänderte und gelöschte Einträge mit Zeitstempel versehen */
  function track() {
    if (!m || !state) return;
    const now = Date.now(), h = hashes(daten()), cut = now - 120 * 864e5;
    let changed = false;
    Object.keys(h).forEach(p => { const old = m.h[p] || {};
      Object.keys(h[p]).forEach(x => { if (old[x] !== h[p][x]) { (m.t[p] = m.t[p] || {})[x] = now; if (m.del[p]) delete m.del[p][x]; changed = true; } });
      Object.keys(old).forEach(x => { if (!(x in h[p])) { (m.del[p] = m.del[p] || {})[x] = now; if (m.t[p]) delete m.t[p][x]; changed = true; } }); });
    Object.keys(m.h).forEach(p => { if (!h[p]) Object.keys(m.h[p]).forEach(x => { (m.del[p] = m.del[p] || {})[x] = now; changed = true; }); });
    Object.keys(m.del).forEach(p => Object.keys(m.del[p]).forEach(x => { if (m.del[p][x] < cut) delete m.del[p][x]; }));
    m.h = h;
    if (changed) m.change = now;
    persist();
  }

  /* ---------- Zusammenführen ---------- */
  function merge(file) {
    if (!file || file.format !== FORMAT || !isObj(file.daten)) throw new Error("Das ist keine Abgleich-Datei");
    if (file.dev === m.dev) return { n: 0, self: true };
    /* Noch nie abgeglichen und hier nichts geändert (z. B. frisch installiert mit Beispieldaten):
       den Stand des anderen Geräts komplett übernehmen. */
    if (!m.used && !m.change) {
      const R0 = clone(file.daten), before = JSON.stringify(daten());
      if (R0.essen) state = normalize(R0.essen);
      if (R0.haushalt) { hh = { tasks: [], routines: [], ...R0.haushalt }; hh.meta = { review: "", note: "", who: "all", ...(hh.meta || {}) }; }
      if (R0.sport) sp = SP.normalize(R0.sport);
      if (R0.einstellungen) cfg = { bereiche: { essen: true, haushalt: true, sport: true, ...(R0.einstellungen.bereiche || {}) } };
      m.t = clone(file.t || {}); m.del = clone(file.del || {}); m.h = hashes(daten()); m.get = Date.now(); m.used = true; persist();
      return { n: before === JSON.stringify(daten()) ? 0 : 1, self: false, ganz: true };
    }
    const L = { d: clone(daten()), t: m.t, del: m.del };
    const R = { d: clone(file.daten), t: file.t || {}, del: file.del || {} };
    AREAS.forEach(a => { if (!isObj(R.d[a])) R.d[a] = clone(L.d[a]); });
    const st = (S, p, x) => (S.t[p] || {})[x] || 0;
    const gone = (S, p, x) => (S.del[p] || {})[x] ?? -1;

    /* Sport: Tage zählen ab sport.start. Bei anderem Start gewinnt der neuere Plan als Ganzes. */
    let sportWhole = null;
    if (L.d.sport && R.d.sport && L.d.sport.start !== R.d.sport.start) sportWhole = st(R, "sport.start", "") > st(L, "sport.start", "") ? R : L;

    const fl = flat(L.d), fr = flat(R.d), out = {}, nt = {}, nd = {};
    let n = 0;
    const paths = new Set([...Object.keys(fl), ...Object.keys(fr), ...Object.keys(L.t), ...Object.keys(R.t), ...Object.keys(L.del), ...Object.keys(R.del)]);
    paths.forEach(p => {
      const [a, f] = p.split(".");
      if (!AREAS.includes(a)) return;
      if (a === "sport" && sportWhole) { if (sportWhole === R && fr[p] && JSON.stringify(fl[p]) !== JSON.stringify(fr[p])) n++; return; }
      const el = fl[p], er = fr[p];
      let k = (el || er || {}).k || "a";
      if (el && er && el.k !== er.k) k = "a";
      const il = el ? (el.k === k ? el.it : { "": (L.d[a] || {})[f] }) : {}, ir = er ? (er.k === k ? er.it : { "": (R.d[a] || {})[f] }) : {};
      const keys = new Set([...Object.keys(il), ...Object.keys(ir), ...Object.keys(L.t[p] || {}), ...Object.keys(R.t[p] || {}), ...Object.keys(L.del[p] || {}), ...Object.keys(R.del[p] || {})]);
      const res = {}; nt[p] = {}; nd[p] = {};
      keys.forEach(x => {
        if (k !== "a" && x === "" && !(x in il) && !(x in ir)) return;
        const lt = x in il ? st(L, p, x) : gone(L, p, x), rt = x in ir ? st(R, p, x) : gone(R, p, x);
        const useR = rt > lt, S = useR ? ir : il, t = Math.max(lt, rt, 0);
        if (x in S) { res[x] = S[x]; nt[p][x] = useR ? rt : lt; }
        else if (t > 0) nd[p][x] = t;
        if (useR && JSON.stringify(il[x]) !== JSON.stringify(ir[x])) n++;
      });
      /* Ergebnis wieder in die ursprüngliche Form bringen */
      let v;
      if (k === "c") {
        const winR = Math.max(0, ...Object.values(R.t[p] || {})) > Math.max(0, ...Object.values(L.t[p] || {}));
        const first = winR ? (er ? Object.keys(ir) : []) : (el ? Object.keys(il) : []), second = winR ? Object.keys(il) : Object.keys(ir);
        v = [...new Set([...first, ...second])].filter(x => x in res).map(x => res[x]);
      } else if (k === "i") {
        const len = Math.max(-1, ...Object.keys(res).map(Number)) + 1;
        v = []; for (let i = 0; i < len; i++) v.push(i in res ? res[i] : (i in il ? il[i] : ir[i] ?? null));
      } else if (p === "essen.~w") {
        const ws = L.d.essen.weekStart, wk = {};
        Object.keys(res).forEach(x => { const [w, f, ...r] = x.split("|"), kk = r.join("|"); wk[w] = wk[w] || blankWeek();
          if (f === "plan") wk[w].plan[kk] = { f: null, m: null, a: null, ...res[x] }; else wk[w][f][kk] = res[x]; });
        const cur = wk[ws] || blankWeek(); delete wk[ws];
        out.essen = out.essen || {}; WEEKS.forEach(f => out.essen[f] = cur[f]); out.essen.weeks = wk; out.essen.weekStart = ws;
        return;
      } else if (k === "m") v = res;
      else { if (!("" in res)) return; v = res[""]; }
      (out[a] = out[a] || {})[f] = v;
    });
    if (sportWhole) out.sport = sportWhole.d.sport;

    /* Übernehmen wie beim Laden */
    state = normalize({ ...L.d.essen, ...(out.essen || {}) });
    hh = { tasks: [], routines: [], ...(out.haushalt || L.d.haushalt) }; hh.meta = { review: "", note: "", who: "all", ...(hh.meta || {}) };
    sp = SP.normalize(out.sport || L.d.sport);
    cfg = { bereiche: { essen: true, haushalt: true, sport: true, ...(((out.einstellungen || L.d.einstellungen) || {}).bereiche || {}) } };
    /* Zeitstempel beider Geräte übernehmen, damit der nächste Abgleich weiß, was neu ist */
    m.t = nt; m.del = nd;
    Object.keys(m.t).forEach(p => { if (!Object.keys(m.t[p]).length) delete m.t[p]; });
    Object.keys(m.del).forEach(p => { if (!Object.keys(m.del[p]).length) delete m.del[p]; });
    m.h = hashes(daten()); m.get = Date.now(); m.used = true; m.peer = file.geraet || "anderes Gerät";
    persist();
    return { n, self: false };
  }

  /* ---------- Senden und Holen ---------- */
  function senden() {
    track();
    const d = new Date(), stamp = iso(d) + "-" + String(d.getHours()).padStart(2, "0") + String(d.getMinutes()).padStart(2, "0");
    const file = { format: FORMAT, version: 1, gesendet: d.toISOString(), dev: m.dev, geraet: geraet(), daten: daten(), t: m.t, del: m.del };
    herunterladen(JSON.stringify(file), "wochenplaner-abgleich-" + stamp + ".json", "application/json");
    m.send = Date.now(); m.used = true; persist();
    toast("Stand gesendet. Auf dem anderen Gerät „Stand holen“ tippen.");
    render();
  }
  function holen(d, name) {
    const snap = JSON.stringify({ state, hh, sp, cfg }), mm = JSON.stringify(m);
    const r = merge(d);
    if (r.self) { toast("Diese Datei kommt von diesem Gerät. Wähle die Datei vom anderen Gerät."); return; }
    save(); fillNames(); render();
    if (r.ganz) toast(r.n ? "Stand vom anderen Gerät übernommen" : "Alles war schon auf dem gleichen Stand", () => { const s = JSON.parse(snap); state = s.state; hh = s.hh; sp = s.sp; cfg = s.cfg; m = JSON.parse(mm); persist(); save(); render(); });
    else toast(r.n ? r.n + (r.n === 1 ? " Änderung" : " Änderungen") + " vom anderen Gerät übernommen" : "Alles war schon auf dem gleichen Stand",
      () => { const s = JSON.parse(snap); state = s.state; hh = s.hh; sp = s.sp; cfg = s.cfg; m = JSON.parse(mm); persist(); save(); render(); });
  }
  function geraet() { const u = navigator.userAgent; return /iPhone/.test(u) ? "iPhone" : /iPad/.test(u) ? "iPad" : /Android/.test(u) ? "Android" : /Mac/.test(u) ? "Mac" : "Computer"; }

  /* ---------- Anzeige ---------- */
  const when = t => { if (!t) return "noch nie"; const d = new Date(t), td = iso(new Date()) === iso(d), hm = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    return td ? "heute " + hm : d.getDate() + "." + (d.getMonth() + 1) + ". " + hm; };
  const offen = () => m && m.used && m.change > Math.max(m.send || 0, m.get || 0);
  function panel() {
    return `<section class="panel stack" id="abgleich"><h3>${ic("refresh")}Handy &amp; Mac abgleichen</h3>
     <span class="small muted">Ohne Cloud-Dienst: Der Stand wandert als Datei von Gerät zu Gerät, am besten über iCloud Drive. Beim Holen werden beide Stände zusammengeführt. Pro Eintrag gilt die neuere Änderung, nichts wird einfach überschrieben.</span>
     <ol class="small" style="margin:0;padding-left:20px"><li>Am Gerät, an dem du zuletzt etwas eingetragen hast: <b>Stand senden</b>. Die Datei landet in „Downloads“, auf dem iPhone in iCloud Drive.</li><li>Am anderen Gerät: <b>Stand holen</b> und die neueste Datei <i>wochenplaner-abgleich-…</i> auswählen.</li></ol>
     <div class="row"><button class="btn primary" data-app="absend">${ic("upload")}Stand senden</button><label class="btn">${ic("download")}Stand holen<input type="file" accept=".json,application/json" data-app="abfile" hidden></label></div>
     <span class="small muted">Dieses Gerät (${esc(geraet())}): zuletzt gesendet ${when(m.send)}, zuletzt geholt ${when(m.get)}${offen() ? ". <b>Seitdem geändert.</b>" : "."}</span>
     <details class="small"><summary>Tipp für den Mac</summary>Safari → Einstellungen → Allgemein → „Ort für geladene Dateien“ auf <i>iCloud Drive › Downloads</i> stellen. Dann landen die Dateien von Mac und iPhone im selben Ordner.</details></section>`;
  }
  function hinweis() {
    if (!offen()) return "";
    return `<div class="note"><span><b>Abgleich:</b> Seit dem letzten Senden hast du hier etwas geändert. Vor dem Wechsel aufs andere Gerät „Stand senden“.</span><button class="btn sm" data-app="absend">${ic("upload")}Stand senden</button></div>`;
  }

  document.addEventListener("click", e => { const b = e.target.closest('[data-app="absend"]'); if (b) senden(); });
  document.addEventListener("change", e => {
    const t = e.target; if (t.dataset.app !== "abfile" || !t.files[0]) return;
    const f = t.files[0]; t.value = "";
    f.text().then(s => { try { holen(JSON.parse(s), f.name); } catch (err) { toast(err instanceof SyntaxError ? "Datei nicht lesbar" : err.message); } });
  });

  load();
  return { track, merge, holen, panel, hinweis, isFile: d => d && d.format === FORMAT, _m: () => m };
})();

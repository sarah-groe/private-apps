/* Wochenplaner – Reiter, Heute-Seite, Wochenübersicht, Einstellungen (Bereiche, Personen, Sichern) und Start. */
const TABS = [
  { id: "heute", label: "Heute", icon: "sun" },
  { id: "woche", label: "Woche", icon: "week" },
  { id: "essen", label: "Essen", icon: "pot", bereich: "essen" },
  { id: "einkauf", label: "Einkauf", icon: "cart", bereich: "essen" },
  { id: "vorrat", label: "Vorräte", icon: "box", bereich: "essen" },
  { id: "rezepte", label: "Rezepte", icon: "book", bereich: "essen" },
  { id: "haushalt", label: "Haushalt", icon: "l-house", bereich: "haushalt" },
  { id: "sport", label: "Sport", icon: "flame", bereich: "sport" },
  { id: "einstellungen", label: "Einstellungen", icon: "save" }
];
const BEREICHE = [["essen", "Essen", "pot", "Essensplan, Einkaufszettel, Vorräte, Rezepte"], ["haushalt", "Haushalt", "l-house", "Aufgaben, Routine, Wochenrückblick"], ["sport", "Sport", "flame", "Trainingsplan, geführtes Training, Verlauf"]];
const TAG = ["Sonntag", "Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag"];
const MON = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const icon = n => n.startsWith("l-") ? `<svg class="ic" aria-hidden="true"><use href="#${n}"/></svg>` : ic(n);
const heute0 = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const curMon = () => iso(mondayOf(new Date()));

function sichtbar(t) { return !t.bereich || bereichAn(t.bereich); }
function setTab(t) {
  const tab = TABS.find(x => x.id === t);
  ui.tab = tab && sichtbar(tab) ? t : "heute";
  ui.picker = null; ui.view = null; ui.edit = null; ui.away = null; ui.useup = null;
  /* Heute und Woche zeigen immer die laufende Kalenderwoche */
  if ((ui.tab === "heute" || ui.tab === "woche") && state.weekStart !== curMon()) { switchWeek(curMon()); ui.rolled = null; save(); }
  render(); window.scrollTo(0, 0);
}

/* ---------- Kopf ---------- */
function renderHead() {
  document.getElementById("kw").textContent = "KW " + isoWeek(new Date());
  const open = bereichAn("essen") ? shoppingList().filter(i => !state.checked[i.key]).length : 0;
  document.getElementById("tabs").innerHTML = TABS.filter(sichtbar).map(t =>
    `<button class="tab" role="tab" data-app="tab" data-t="${t.id}" aria-selected="${ui.tab === t.id}">${icon(t.icon)}${t.label}${t.id === "einkauf" && open ? `<span class="n">${open}</span>` : ""}</button>`).join("");
  const k = [];
  if (bereichAn("haushalt")) { const h = HH.kpis(); k.push(`<span class="kpi"><b>${h.due}</b> Aufgaben fällig</span>`, `<span class="kpi"><b>${h.rt}</b> Routine</span>`); }
  if (bereichAn("sport")) { const s = SP.onDate(heute0()); k.push(`<span class="kpi"><b>${s && s.name ? (s.done ? "✓ " : "") + esc(SHORT_SPORT(s)) : "frei"}</b> Sport</span>`); }
  if (bereichAn("essen")) k.push(`<span class="kpi"><b>${open}</b> auf dem Zettel</span>`);
  document.getElementById("kpis").innerHTML = k.join("");
}
const SHORT_SPORT = s => s.k === "J" ? "Lauf" : s.name.split(" ")[0];

/* ---------- Heute ---------- */
function heuteIdx() { return Math.round((heute0() - parseIso(state.weekStart)) / 864e5); }
function mahlzeitZeile(d, m, klein) {
  const rest = m === "m" && state.leftover[d] && lunchSource(d), r = rest || (state.plan[d][m] && recipe(state.plan[d][m]));
  const ck = !!state.cooked[d + "-" + m], aw = state.away[d + "-" + m];
  if (!planEaters(m, d).length && aw) return `<div class="wmeal empty"><span class="ml">${ic(MEAL_IC[m])}${MEALS[m]}</span><span class="nm">auswärts${aw.note ? ": " + esc(aw.note) : ""}</span></div>`;
  if (!r) return `<button class="wmeal empty" data-a="pick" data-d="${d}" data-m="${m}"><span class="ml">${ic(MEAL_IC[m])}${MEALS[m]}</span><span class="nm">+ Gericht wählen</span></button>`;
  const txt = (rest ? "Reste: " : "") + esc(r.name);
  if (klein) return `<button class="wmeal${ck ? " done" : ""}" data-a="view" data-id="${r.id}" data-d="${rest ? d - 1 : d}" data-m="${rest ? "a" : m}"><span class="ml">${ic(MEAL_IC[m])}${MEALS[m]}</span><span class="nm">${txt}</span></button>`;
  return `<div class="witem${ck ? " done" : ""}"><span class="ico">${ic(MEAL_IC[m])}</span><span class="nm"><button class="rlink" data-a="view" data-id="${r.id}" data-d="${rest ? d - 1 : d}" data-m="${rest ? "a" : m}"><b>${txt}</b></button><br><span class="small muted">${MEALS[m]}${sportTag(d) && !rest ? " " + sportBadges(r) : ""}</span></span>
    <button class="btn sm${ck ? "" : " primary"}" data-a="${rest ? "eat" : "cook"}" data-d="${d}" data-m="${m}" title="${ck ? "Rückgängig" : "Zutaten werden von den Vorräten abgezogen"}">${ck ? ic("refresh") + "Rückgängig" : ic("check") + (rest ? "Gegessen" : "Gekocht")}</button></div>`;
}
function heuteEssen() {
  const d = heuteIdx(), ms = activeMeals();
  if (d < 0 || d > 6) return `<p class="sub">Der Plan für diese Woche fehlt.</p><button class="btn sm" data-a="tab" data-t="essen">Zum Essensplan</button>`;
  const open = shoppingList().filter(i => !state.checked[i.key]).length, uu = useUpList().filter(x => !x.ok);
  const sp_ = sportTag(d);
  return (sp_ ? `<div class="note ok small"><span>${ic("flame")}<b>Sporttag:</b> ${esc(sp_)}. Schnelle und eiweißreiche Gerichte passen heute gut.</span></div>` : "") +
    (ms.length ? ms.map(m => mahlzeitZeile(d, m)).join("") : `<p class="sub">Niemand hat eine Mahlzeit ausgewählt.</p>`) +
    `<div class="row" style="margin-top:6px"><button class="btn sm" data-a="tab" data-t="einkauf">${ic("cart")}Einkaufszettel${open ? ` (${open})` : ""}</button><button class="btn sm ghost" data-a="tab" data-t="essen">Ganze Woche</button></div>` +
    (uu.length ? `<p class="small" style="margin:6px 0 0">${ic("box")}<b class="warn-t">Bald verbrauchen:</b> ${uu.slice(0, 4).map(x => esc(x.name)).join(", ")}</p>` : "");
}
function morgenText() {
  const t = new Date(heute0()); t.setDate(t.getDate() + 1); const parts = [];
  if (bereichAn("essen")) { const d = heuteIdx() + 1; if (d >= 0 && d <= 6) { const n = activeMeals().filter(m => m !== "f").map(m => { const r = state.plan[d][m] && recipe(state.plan[d][m]); return r ? r.name : (m === "m" && state.leftover[d] ? "Reste" : ""); }).filter(Boolean); if (n.length) parts.push("Essen: " + n.join(", ")); } }
  if (bereichAn("sport")) { const s = SP.onDate(t); if (s && s.name) parts.push("Sport: " + s.name); }
  if (bereichAn("haushalt")) { const h = HH.onDate(t); if (h.tasks.length) parts.push(h.tasks.length + (h.tasks.length === 1 ? " Aufgabe" : " Aufgaben")); }
  return parts.length ? `<p class="small muted" style="margin:0">${ic("calendar")}<b>Morgen (${TAG[t.getDay()]}):</b> ${parts.map(esc).join(" · ")}</p>` : "";
}
function bereichChips() {
  return `<div class="filters" role="group" aria-label="Bereiche ein- und ausblenden">${BEREICHE.map(([k, l, i]) => `<button class="fchip" data-app="bereich" data-k="${k}" aria-pressed="${bereichAn(k)}">${icon(i)} ${l}</button>`).join("")}</div>`;
}
function vHeute() {
  const d = heute0(), cards = [];
  if (bereichAn("essen")) cards.push(`<section class="panel stack" style="gap:8px"><h3>${ic("pot")}Essen heute</h3>${heuteEssen()}</section>`);
  if (bereichAn("sport")) cards.push(`<section class="panel stack" style="gap:8px"><h3>${ic("flame")}Sport heute</h3>${SP.heuteTeil()}</section>`);
  if (bereichAn("haushalt")) cards.push(`<section class="panel">${`<h3 style="display:flex;gap:6px;align-items:center">${HH.hic("house")}Haushalt heute</h3>`}${HH.heuteTeil()}</section>`);
  return `<div class="stack"><div class="spread"><div><div class="eyebrow">${ic("sun")}${TAG[d.getDay()]}, ${d.getDate()}. ${MON[d.getMonth()]}</div><h2>Heute</h2></div>${bereichChips()}</div>
    ${typeof AB !== "undefined" ? AB.hinweis() : ""}
    ${morgenText()}
    ${cards.length ? `<div class="heute-grid">${cards.join("")}</div>` : `<div class="panel muted">Alle Bereiche sind ausgeblendet. Tippe oben auf einen Bereich, um ihn wieder einzublenden.</div>`}</div>`;
}

/* ---------- Woche ---------- */
function vWoche() {
  const ws = parseIso(state.weekStart), td = iso(new Date()), ms = activeMeals();
  let h = "";
  for (let d = 0; d < 7; d++) {
    const dt = new Date(ws); dt.setDate(dt.getDate() + d); const k = iso(dt), past = k < td;
    const secs = [];
    if (bereichAn("essen") && ms.length) secs.push(`<div class="wsec"><span class="eyebrow">${ic("pot")}Essen${sportTag(d) ? ` <span class="chip ok" style="text-transform:none;letter-spacing:0">Sporttag</span>` : ""}</span>${ms.map(m => mahlzeitZeile(d, m, true)).join("")}</div>`);
    if (bereichAn("sport")) { const s = SP.onDate(dt); if (s && (s.name || s.walk)) secs.push(`<div class="wsec"><span class="eyebrow">${ic("flame")}Sport</span><button class="wmeal${s.done ? " done" : ""}" data-sp="sel" data-i="${s.i}"><span class="ml">${s.done ? ic("check") : ic("flame")}${s.mins ? s.mins + " Min." : ""}</span><span class="nm">${esc(s.name || "Bewegung")}${s.walk ? ` · +${s.walk.min} Min. draußen` : ""}</span></button></div>`); }
    if (bereichAn("haushalt")) {
      const hd = HH.onDate(dt); const items = hd.tasks.map(t => `<div class="witem"><span class="ico c${HH.areaCol(t.area || "Sonstiges")}">${HH.hic(HH.iconFor(t))}</span><span class="nm">${esc(t.name)}</span></div>`)
        .concat(hd.routines.map(r => `<div class="witem"><span class="ico c${HH.rCol(r)}">${HH.hic(HH.match(HH.NAME_IC, r.name, "sparkles"))}</span><span class="nm">${esc(r.name)}</span></div>`));
      if (items.length || hd.daily) secs.push(`<div class="wsec"><span class="eyebrow">${HH.hic("house")}Haushalt</span>${items.join("")}${hd.daily ? `<span class="small muted">+ ${hd.daily} tägliche Routine-Punkte</span>` : ""}</div>`);
    }
    h += `<article class="wday${k === td ? " today" : ""}${past ? " past" : ""}"><h3>${TAG[dt.getDay()]} <span class="d">${dt.getDate()}.${dt.getMonth() + 1}.${k === td ? " · heute" : ""}</span></h3>${secs.join("") || `<span class="small muted">Nichts geplant.</span>`}</article>`;
  }
  return `<div class="stack"><div class="spread"><div><div class="eyebrow">${ic("week")}KW ${isoWeek(ws)} · ${ws.getDate()}.${ws.getMonth() + 1}. bis ${new Date(ws.getFullYear(), ws.getMonth(), ws.getDate() + 6).getDate()}.${new Date(ws.getFullYear(), ws.getMonth(), ws.getDate() + 6).getMonth() + 1}.</div><h2>Die Woche im Überblick</h2></div>${bereichChips()}</div>
    <span class="small muted">Haushalt zeigt Aufgaben an dem Tag, an dem sie fällig werden, und Routine-Punkte mit festem Wochentag.</span>
    <div class="wdays-grid">${h}</div></div>`;
}

/* ---------- Einstellungen: Bereiche, Personen, Sichern ---------- */
function vEinstellungen() {
  return `<div class="stack"><div><div class="eyebrow">${ic("save")}Einstellungen</div><h2>Bereiche, Personen & Daten sichern</h2></div>
   <section class="panel stack"><h3>Bereiche ein- und ausblenden</h3><span class="small muted">Ausgeblendete Bereiche verschwinden aus Heute, Woche und den Reitern. Ihre Daten bleiben erhalten.</span>
    ${BEREICHE.map(([k, l, i, d]) => `<label class="opt"><input type="checkbox" data-app="bereichcb" data-k="${k}" ${bereichAn(k) ? "checked" : ""}><span><b>${icon(i)} ${l}</b><small>${d}</small></span></label>`).join("")}</section>
   <div class="cols"><div class="stack">${personenHtml()}</div>
   <aside class="stack">${typeof AB !== "undefined" ? AB.panel() : ""}<section class="panel stack"><h3>${ic("save")}Daten sichern</h3>
    <span class="small muted">Alle Daten liegen nur in diesem Browser auf diesem Gerät. Exportiere sie regelmäßig als Datei, z. B. vor einem Handywechsel.</span>
    <div class="row"><button class="btn primary" data-app="export">${ic("download")}Export (JSON)</button><label class="btn">${ic("upload")}Import<input type="file" accept=".json,application/json" multiple data-app="importfile" id="f-import" hidden></label></div>
    <b class="small">Für Excel (CSV)</b>
    <div class="row">${bereichAn("essen") ? `<button class="btn sm" data-app="csv" data-k="plan">Essensplan</button><button class="btn sm" data-app="csv" data-k="vorrat">Vorräte</button><button class="btn sm" data-a="csvshop">Einkaufszettel</button>` : ""}${bereichAn("haushalt") ? `<button class="btn sm" data-app="csv" data-k="aufgaben">Aufgaben</button>` : ""}${bereichAn("sport") ? `<button class="btn sm" data-app="csv" data-k="sport">Training</button>` : ""}</div>
    ${bereichAn("essen") ? `<button class="btn sm" data-a="rexport">${ic("download")}Nur Rezepte exportieren (zum Weitergeben)</button>` : ""}</section>
   <section class="panel stack"><h3>${ic("upload")}Daten einfügen</h3>
    <span class="small muted">Klappt der Datei-Import nicht, füg hier den Text einer Export-Datei ein. Erkannt werden: Wochenplaner, die Exporte aus den alten Apps „Wochentisch“, „Haushaltsplan“ und „Urlaubs-Training“ sowie Rezeptlisten.</span>
    <textarea id="importtext" rows="4" placeholder='{"format": "wochenplaner", …}' aria-label="Exportierte Daten einfügen"></textarea>
    <div class="row"><button class="btn" data-app="importtext">${ic("check")}Übernehmen</button></div></section>
   <section class="panel stack"><h3>Alles löschen</h3><span class="small muted">Löscht alle Daten dieser App auf diesem Gerät und startet mit Beispieldaten neu.</span>
    <div><button class="btn ghost del" data-app="wipe" data-confirm="Wirklich alles löschen? Tippe nochmal.">${ic("trash")}Alle Daten löschen</button></div></section></aside></div></div>`;
}
function wochenplanCsv() {
  const rows = [["Datum", "Tag", "Mahlzeit", "Gericht", "gekocht"]], ws = parseIso(state.weekStart);
  for (let d = 0; d < 7; d++) for (const m of activeMeals()) {
    const dt = new Date(ws); dt.setDate(dt.getDate() + d);
    const rest = m === "m" && state.leftover[d] && lunchSource(d), r = rest || (state.plan[d][m] && recipe(state.plan[d][m]));
    rows.push([iso(dt), DAYS[d], MEALS[m], r ? (rest ? "Reste: " : "") + r.name : "", state.cooked[d + "-" + m] ? "ja" : ""]);
  }
  return csvText(rows);
}
function vorratCsv() { return csvText([["Lebensmittel", "Menge", "Einheit", "Lagerort", "Kategorie", "Mindesthaltbar bis", "Gekauft am"], ...state.pantry.map(p => [p.name, String(p.qty).replace(".", ","), p.unit, LOCS[locOf(p)] || "", CATS[info(p.name).cat] || "", p.mhd || "", p.bought || ""])]); }
function exportAll() {
  herunterladen(JSON.stringify({ format: "wochenplaner", version: 1, exportiert: iso(new Date()), essen: state, haushalt: hh, sport: sp, einstellungen: cfg }, null, 1), "wochenplaner-" + iso(new Date()) + ".json", "application/json");
  toast("Export gespeichert");
}
/* Import: erkennt das eigene Format und die Exporte der alten Apps. Vorher wird ein Schnappschuss für „Rückgängig“ gemerkt. */
function importData(d, quelle) {
  const snap = JSON.stringify({ state, hh, sp, cfg }), done = [];
  const undo = () => { const s = JSON.parse(snap); state = s.state; hh = s.hh; sp = s.sp; cfg = s.cfg; commit(); };
  if (!d || typeof d !== "object") throw new Error("Keine gültigen Daten");
  if (typeof AB !== "undefined" && AB.isFile(d)) { AB.holen(d, quelle); return; }
  if (d.format === "wochenplaner") {
    if (d.essen) { state = normalize(d.essen); done.push("Essen"); }
    if (d.haushalt) { hh = { tasks: [], routines: [], ...d.haushalt, meta: { review: "", note: "", who: "all", ...(d.haushalt.meta || {}) } }; done.push("Haushalt"); }
    if (d.sport) { sp = SP.normalize(d.sport); done.push("Sport"); }
    if (d.einstellungen && d.einstellungen.bereiche) cfg = { bereiche: { essen: true, haushalt: true, sport: true, ...d.einstellungen.bereiche } };
  } else if (d.format === "wochentisch-daten" || (d.pantry && d.household)) {
    state = normalize(d.state || d); state.example = false; done.push("Essen (Wochentisch)");
  } else if (d.format === "haushaltsplan-daten" || (Array.isArray(d.tasks) && Array.isArray(d.routines))) {
    const n = HH.importOld(d); done.push("Haushalt (" + n + " Aufgaben und Routine-Punkte)");
  } else if (d.format === "training-daten" || (d.st && Array.isArray(d.st.plan))) {
    if (!SP.importOld(d)) throw new Error("Der Trainingsplan hat ein unbekanntes Format");
    ui.ssel = null; done.push("Sport (Trainingsplan und Verlauf)");
  } else {
    const rs = ownJson(d) || schemaRecipes(d);
    if (!rs || !rs.length) throw new Error("Unbekanntes Format");
    rs.forEach(r => { const c = { ...r }; delete c.on; state.recipes.push(c); }); done.push(rs.length + " Rezepte");
  }
  commit();
  toast("Übernommen" + (quelle ? " aus " + quelle : "") + ": " + done.join(", "), undo);
}
async function importFiles(files) {
  for (const f of files) {
    try { importData(JSON.parse(await f.text()), f.name); }
    catch (e) { toast(f.name + ": " + (e.message === "Unbekanntes Format" || e instanceof SyntaxError ? "Datei nicht erkannt" : e.message)); }
  }
}

/* ---------- Zeichnen ---------- */
function render() {
  if (!TABS.some(t => t.id === ui.tab && sichtbar(t))) ui.tab = "heute";
  const a = document.activeElement, keep = a && a.id && document.getElementById("main").contains(a) ? { id: a.id, s: a.selectionStart, e: a.selectionEnd } : null;
  renderHead();
  const v = { heute: vHeute, woche: vWoche, essen: V.essen, vorrat: V.vorrat, einkauf: V.einkauf, rezepte: V.rezepte, haushalt: HH.view, sport: SP.view, einstellungen: vEinstellungen }[ui.tab];
  document.getElementById("main").innerHTML = v();
  renderModal();
  SP.animate();
  if (keep) { const el = document.getElementById(keep.id); if (el) { el.focus({ preventScroll: true }); try { if (keep.s != null) el.setSelectionRange(keep.s, keep.e); } catch (e) {} } }
}
function fillNames() {
  document.getElementById("ingnames").innerHTML = [...new Set([...ING.map(i => i.name), ...Object.keys(state.customIng || {})])].sort((a, b) => a.localeCompare(b, "de")).map(n => `<option value="${esc(n)}">`).join("");
}

/* ---------- Ereignisse ---------- */
document.addEventListener("click", e => {
  const b = e.target.closest("[data-app]"); if (!b || b.tagName === "INPUT") return;
  if (b.dataset.confirm && !b.classList.contains("arm")) { b.classList.add("arm"); const o = b.innerHTML; b.textContent = b.dataset.confirm; setTimeout(() => { if (b.isConnected) { b.classList.remove("arm"); b.innerHTML = o; } }, 3500); return; }
  const k = b.dataset.k;
  switch (b.dataset.app) {
    case "tab": setTab(b.dataset.t); break;
    case "bereich": cfg.bereiche[k] = !bereichAn(k); save(); render(); toast(BEREICHE.find(x => x[0] === k)[1] + (bereichAn(k) ? " eingeblendet" : " ausgeblendet")); break;
    case "export": exportAll(); break;
    case "importtext": { const t = document.getElementById("importtext").value.trim(); if (!t) { toast("Erst Text einfügen"); break; }
      try { importData(JSON.parse(t), "eingefügtem Text"); } catch (err) { toast(err instanceof SyntaxError ? "Das ist kein gültiger Export-Text" : err.message === "Unbekanntes Format" ? "Format nicht erkannt" : err.message); } break; }
    case "csv": {
      const wk = "kw" + isoWeek(parseIso(state.weekStart));
      if (k === "plan") herunterladen(wochenplanCsv(), "essensplan-" + wk + ".csv", "text/csv");
      if (k === "vorrat") herunterladen(vorratCsv(), "vorraete.csv", "text/csv");
      if (k === "aufgaben") herunterladen(HH.csv(), "haushalt-aufgaben.csv", "text/csv");
      if (k === "sport") herunterladen(SP.csv(), "training.csv", "text/csv");
      break; }
    case "wipe": if (TESTMODUS) break; localStorage.removeItem(SPEICHER); location.reload(); break;
  }
});
document.addEventListener("change", e => {
  const t = e.target;
  if (t.dataset.app === "bereichcb") { cfg.bereiche[t.dataset.k] = t.checked; save(); render(); }
  if (t.dataset.app === "importfile") { importFiles([...t.files]); t.value = ""; }
});
window.addEventListener("storage", e => { if (!TESTMODUS && e.key === SPEICHER) location.reload(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden && iso(new Date()) !== render.tag) { render.tag = iso(new Date()); boot(); } });

/* ---------- Start ---------- */
function boot() {
  const d = loadAll();
  if (d && d.essen) {
    state = normalize(d.essen);
    hh = { tasks: [], routines: [], ...(d.haushalt || {}) }; hh.meta = { review: "", note: "", who: "all", ...(hh.meta || {}) };
    sp = SP.normalize(d.sport);
    cfg = { bereiche: { essen: true, haushalt: true, sport: true, ...((d.einstellungen || {}).bereiche || {}) } };
  } else {
    state = normalize(defaultState()); autoFill(true); sp = SP.blank();
  }
  render.tag = iso(new Date());
  save(); fillNames(); render();
}
boot();
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) { /* bewusst kein Service Worker: kein Cache-Ärger nach Updates */ }

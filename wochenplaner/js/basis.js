/* Wochenplaner – gemeinsame Helfer und Speicher.
   Alle Daten liegen nur in diesem Browser (localStorage). Sichern über Export/Import. */
const SPEICHER = "wochenplaner-daten";
/* Testmodus (tests.html lädt index.html?test): nichts wird gelesen oder gespeichert */
const TESTMODUS = new URLSearchParams(location.search).has("test");
if (TESTMODUS) window.__wochenplanerTest = code => (0, eval)(code);

/* state = Essen (Plan, Vorräte, Rezepte, Personen), hh = Haushalt (Aufgaben, Routine) */
let state = null;
let hh = { tasks: [], routines: [], meta: { review: "", note: "", who: "all" } };
/* sp = Sport (Trainingsplan), cfg = Einstellungen der App (welche Bereiche sichtbar sind) */
let sp = null;
let cfg = { bereiche: { essen: true, haushalt: true, sport: true } };
let ui = { tab: "heute", rf: "passt", rq: "", iq: "", picker: null, review: null, rimport: null, busy: null, ahv: "plan", ssel: null };
const bereichAn = k => cfg.bereiche[k] !== false;

function uid() { return Math.random().toString(36).slice(2, 10); }
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ic = (n, extra) => `<svg class="ic"${extra ? " " + extra : ""} aria-hidden="true"><use href="#i-${n}"/></svg>`;
function mondayOf(d) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; }
function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function parseIso(s) { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); }
function isoWeek(d) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const n = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - n); const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y) / 864e5 + 1) / 7); }

/* ---------- Speichern ---------- */
function loadAll() {
  if (TESTMODUS) return null;
  try { const d = JSON.parse(localStorage.getItem(SPEICHER)); if (d && d.format === "wochenplaner") return d; } catch (e) {}
  return null;
}
function save() {
  if (TESTMODUS) return;
  try { localStorage.setItem(SPEICHER, JSON.stringify({ format: "wochenplaner", version: 1, essen: state, haushalt: hh, sport: sp, einstellungen: cfg })); }
  catch (e) { toast("Speichern fehlgeschlagen. Bitte Daten exportieren."); return; }
  if (typeof AB !== "undefined") AB.track();
}
function commit() { save(); render(); }

/* ---------- Hinweis mit Rückgängig ---------- */
let undoFn = null;
function toast(msg, undo) {
  const t = document.getElementById("toast");
  document.getElementById("tmsg").textContent = msg;
  undoFn = undo || null;
  document.getElementById("tundo").hidden = !undo;
  t.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.hidden = true, undo ? 6000 : 2800);
}
document.getElementById("tundo").onclick = () => { document.getElementById("toast").hidden = true; if (undoFn) undoFn(); undoFn = null; };

/* ---------- Datei herunterladen ---------- */
function herunterladen(inhalt, dateiname, typ) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([inhalt], { type: typ }));
  a.download = dateiname;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function csvText(zeilen) {
  return "﻿" + zeilen.map(z => z.map(w => '"' + String(w ?? "").replace(/"/g, '""') + '"').join(";")).join("\n");
}

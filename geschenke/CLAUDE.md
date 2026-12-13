# Geschenkeliste – Besonderheiten

Es gelten zusätzlich die Regeln aus der `CLAUDE.md` im Hauptordner.

## Zweck
Personen mit Geburtstag anlegen, übers Jahr Geschenkideen sammeln, Status und Preis pflegen.
Oben stehen die nächsten Geburtstage; steht einer in den nächsten 14 Tagen an, erscheint ein gelber Hinweis.

## Dateien
- `index.html` – komplette App (HTML, CSS, JS in einer Datei)
- `manifest.json`, `icon.svg` – für „Zum Startbildschirm hinzufügen“

## Daten (localStorage-Schlüssel `geschenkeliste-daten`)
```json
{
  "personen": [{ "id": "…", "name": "Oma Hilde", "tag": 3, "monat": 5, "jahr": 1950, "budget": 50 }],
  "ideen": [{ "id": "…", "personId": "…", "titel": "Buch", "preis": 19.9, "anlass": "Geburtstag",
              "status": "idee", "erstellt": "2026-12-13", "gekauftAm": null, "verschenktAm": null }]
}
```
- `jahr` (Geburtsjahr) und `budget` sind optional (`null`). Mit Jahr wird „wird X“ angezeigt.
- `anlass`: Geburtstag, Weihnachten oder Sonstiges. Der Countdown gilt nur für Geburtstage.
- `status`: `idee`, `gekauft`, `verschenkt`. Beim Wechsel auf gekauft/verschenkt wird `gekauftAm` gesetzt,
  bei verschenkt zusätzlich `verschenktAm`. Zurück auf „Idee“ leert beide Daten.

## Berechnungen (Pastellgrün)
- Pro Person: Summe offen + gekauft (alles außer verschenkt), Ausgaben im laufenden Jahr, Budget und Rest.
- Budget gilt pro Kalenderjahr und wird mit den Ausgaben (gekauft + verschenkt, nach `gekauftAm`) verrechnet.
- Oben gesamt: Ausgaben im laufenden Jahr und Summe aller offenen Ideen.

## Regeln
- Wer am 29.2. Geburtstag hat, wird in Nicht-Schaltjahren am 28.2. angezeigt.
- Verschenkte Geschenke bleiben als Verlauf („Schon verschenkt“) bei der Person, damit man nichts doppelt schenkt.
- Preise werden mit Komma eingegeben und angezeigt; im CSV-Export ebenfalls mit Komma (für deutsches Excel).
- Import ersetzt nach Rückfrage alle Daten.

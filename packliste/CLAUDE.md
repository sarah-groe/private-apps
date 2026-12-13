# Packlisten – Besonderheiten

Es gelten zusätzlich alle Regeln aus der `CLAUDE.md` im Hauptordner.

## Zweck
Wiederverwendbare Packlisten für Urlaub, Sport und Auftritte der Kapelle. Punkte abhaken, mit einem Tipp alle Haken zurücksetzen, Listen kopieren (z. B. Sommerurlaub als Basis für Winterurlaub).

## Entscheidungen (mit der Nutzerin abgestimmt)
- Feste Kategorien: `Urlaub`, `Sport`, `Kapelle`, `Sonstiges` (Konstante `KATEGORIEN`). Startseite gruppiert danach.
- Punkte haben Name, optionale Menge und optionalen Abschnitt (z. B. Kleidung, Noten). Ohne Abschnitt → „Sonstiges“.
- Fortschritt in Pastellgrün: Zähler „12 von 20“ und Balken, auf der Startseite und in der Liste.
- Erledigte Punkte rutschen innerhalb ihres Abschnitts ans Ende und lassen sich ausblenden.
- App startet leer. Standardlisten gibt es als Vorlagen beim Anlegen (Chips unter den Kategorie-Kacheln); man bekommt eine eigene Kopie.
- Vorlagen stehen in `vorlagen.js`: Urlaub (Sommerurlaub, Skiurlaub, Städtetrip), Sport (Fitnessstudio, Schwimmen, Wandern / Radtour). Bewusst **keine** Kapellen-Vorlage.
- Reisedauer: Urlaubslisten (und Listen mit Tages-Punkten) haben ein Feld „Tage“ (1–60). Mengen mit Regel rechnen sich daraus: `aufrunden(Tage × proTag) + plus`, höchstens `max`. Bei Deckelung erscheint ein Waschhinweis. Bei 7 Tagen darf in den Vorlagen nichts gedeckelt sein.
- Eigene Punkte können „Menge gilt pro Tag“ bekommen (Regel ohne Zuschlag und ohne Obergrenze).
- Kopieren übernimmt alle Punkte, Regeln und Tage, setzt aber alle Haken zurück.

## Aussehen (mit der Nutzerin abgestimmt)
- Kein Rosa, keine gelbliche Feld-Hinterlegung. Wirkt sonst schnell „nach KI-Design“.
- Nicht farblos: Jede Kategorie hat eine eigene Pastellfarbe mit Symbol-Kachel (Klassen `f-urlaub`, `f-sport`, `f-kapelle`, `f-sonstiges`; Variablen `--pb` Hintergrund, `--pi` Symbol).
- Abschnitte bekommen ein Symbol nach Stichwort (`ABSCHNITT_SYMBOLE`) und eine Pastellfarbe aus `f-0` bis `f-5`.
- Hauptknöpfe pastellblau (`button.primaer`), übrige Knöpfe weiß mit Rand.
- Linien-Symbole als SVG-Satz oben in `index.html`, keine Emojis oder Textzeichen.

## Daten
- localStorage-Schlüssel: `packliste-daten`
- Aufbau: `{ version: 1, listen: [ { id, name, kategorie, tage?, punkte: [ { id, name, menge, abschnitt, erledigt, regel? } ] } ] }`
- `regel` = `{ proTag, plus, max }` (max darf `null` sein). Mit Regel bleibt `menge` leer.
- Einzelne Liste teilen („Liste teilen“): `{ typ: "packliste", version: 1, liste: { name, kategorie, tage?, punkte: [ { name, menge, abschnitt, regel? } ] } }` – ohne Haken und ohne ids.
- Der Import-Knopf erkennt beide Formate: Sicherung ersetzt alles (mit Rückfrage), einzelne Liste wird hinzugefügt (bei gleichem Namen mit „(importiert)“).
- CSV-Export: eine Zeile pro Punkt (Liste; Kategorie; Abschnitt; Punkt; Menge; Gepackt). Menge ist die aktuell berechnete.

## Navigation
- Geöffnete Liste steht in der Adresse (`#liste=<id>`), damit die Zurück-Taste am Handy funktioniert.

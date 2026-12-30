# Wochenplaner – Besonderheiten

Zusammengeführt aus drei Claude-Artefakten: „Wochentisch“ (Essensplan), „Haushaltsplan“ und „Urlaubs-Training Zuhause“ (Sport). Es gelten die Regeln aus `../CLAUDE.md`.

## Dateien
- `index.html` – Gerüst, SVG-Symbolsatz (i-* Essen/allgemein, l-* Haushalt, f-* Lebensmittel), Dialoge für Haushalt-Aufgaben
- `css/app.css` – alle Styles; Farben oben aus `_vorlage/`
- `js/basis.js` – globale Daten (`state`, `hh`, `sp`, `cfg`, `ui`), Speichern, Toast, Download/CSV-Helfer
- `js/essen-daten.js` – Lebensmittel, Rezepte r1–r28, Konstanten
- `js/essen.js` – Essens-Logik (Portionen, Vorräte, Einkaufszettel, Planung, Sporttag-Bewertung `isQuick`/`isProtein`/`sportTag`)
- `js/essen-ansichten.js` – Essens-Reiter, Dialoge, Aktionen (`data-a`, `data-c`, `data-e`, `data-f`)
- `js/haushalt.js` – Modul `HH` (Aktionen über `data-act`)
- `js/sport.js` – Modul `SP` (Aktionen über `data-sp`), dazu global `sportNameOn(datum)`
- `js/app.js` – Reiter, Heute, Woche, Einstellungen, Import/Export, Start (Aktionen über `data-app`)
- `tests.html` – Tests zur Trainingsplanung; lädt `index.html?test` (`TESTMODUS`: liest und speichert nichts). Bei Änderungen ergänzen, vor jedem Commit laufen lassen
- `js/abgleich.js` – Modul `AB`: Abgleich zwischen Geräten über eine Datei (Senden/Holen, Zusammenführen)

## Daten (localStorage „wochenplaner-daten“)
`{format:"wochenplaner", version:1, essen, haushalt, sport, einstellungen}`
- `essen`: Format wie Wochentisch (household, pantry, plan, recipes, …). Die Personen im Haushalt gelten auch für die Aufgabenverteilung (`task.who` = Personen-id).
- `haushalt`: `{tasks, routines, meta:{review, note, who}}`
- `sport`: `{start, plan[], done, log, walks, extra, zwei, wochen, kurs, time, rem}`. Tag i = start + i.
  - Der Urlaubsplan dauert 42 Tage ab 30.11.2026. Danach hängt `extend()` automatisch 4-Wochen-Blöcke an.
  - `kurs` ist der feste Kurs- oder Tanztermin (Tagtyp `K`). Er wird über `walks` eingetragen.
  - `extra[i] = 1`: Laufen zusätzlich zur Einheit an Tag i (nur bei A, B, C, D, M). Erledigt, sobald `walks[i]` existiert. `teile(i)` zählt alle Teile.
  - `zwei[i] = Einheit`: zweites Training an Tag i (bei A, B, C, D, M, K). Es läuft überall als Tag `i + 0.5`, also `done["28.5"]`, `log["28.5"]`. `streichen(i)` lässt es nachrücken, `zweiWeg(i)` entfernt es samt Einträgen.
  - `wochen[w] = {z, l, s, r}`: selbst geplante Woche w (Ziel, Stufe, Sätze, mehr Wdh.) aus „Block planen“. Ohne Eintrag gilt die Automatik; `stufe(w)` baut immer auf der Woche vor dem Block auf.
- `einstellungen.bereiche`: `{essen, haushalt, sport}` – sichtbar ja/nein

Der Import erkennt das eigene Format und diese Exporte:
- `wochentisch-daten`
- `haushaltsplan-daten` (Personen a/b → erste und zweite Haushaltsperson)
- `training-daten`
- Rezeptlisten

## Bewusst weggelassen (ging nur mit Claude)
- Fotos von Kassenbons und Rezepten lesen
- Rezeptbilder hochladen
- Automatische Synchronisierung zwischen Geräten (stattdessen Abgleich per Datei, siehe unten)

Kassenbon- und Rezepttext lassen sich weiter einfügen. Rezeptbilder sind gezeichnete Illustrationen.

## Design-Ausnahme
Das Kopfband im Sport-Bereich ist bewusst ein dezentes Koralle (#ffb199) wie im alten „Urlaubs-Training“ – ausdrücklicher Wunsch, gilt trotz Pastell-Regel. Sonst kein Rosa/Pink verwenden; Akzente aus `_vorlage/`.

## Abgleich zwischen Geräten (`js/abgleich.js`)
- Kein Server: `save()` ruft `AB.track()`. Das speichert pro Eintrag Prüfsumme und Änderungszeit (localStorage „wochenplaner-abgleich“: `{dev, h, t, del, change, send, get}`), Löschungen als Grabstein (120 Tage).
- Eintrag = Element einer Liste mit `id` (Rezepte, Vorräte, Aufgaben, Routine), Schlüssel eines Objekts (z. B. `sport.log`), Stelle einer Werteliste (`sport.plan`), sonst das Feld als Ganzes.
- Essens-Wochenfelder (`plan`, `cooked`, `leftover`, `away`, `dismissed`, `checked`, `weeks`) laufen als `essen.~w` mit Schlüssel `Wochenstart|Feld|Schlüssel` – Blättern zwischen Wochen ist so keine Änderung. Leere Einträge zählen nicht.
- Datei `{format:"wochenplaner-abgleich", dev, geraet, daten, t, del}`. Beim Holen gewinnt pro Eintrag der neuere Zeitstempel; anderer `sport.start` → Sport als Ganzes vom neueren Stand. Eigene Datei (gleiche `dev`) wird erkannt.
- Neue Felder in den Daten brauchen nichts Extra, solange sie in diese Arten passen. Beim Ändern des Datenformats an den Abgleich denken.

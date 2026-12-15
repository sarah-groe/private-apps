# Lesespur – Besonderheiten

Übernommen aus dem Claude-Artefakt „Lesespur“. Es gelten die Regeln aus `../CLAUDE.md`.

## Dateien
- `index.html` – ganze App (Styles, SVG-Symbolsatz, Logik). Reiter: Bücher, Auswertung, Daten.
- `claude-helfer/index.html` – Quelle des Claude-Artefakts „Lesespur-Helfer“ (https://claude.ai/artifact/8m34SNqD6stJ5SnaXxAgxy, slug 3ed5f72f-82a9-47ac-9a34-88e0d5d4f382, Fähigkeiten `sample` mit Bildern und `downloads`). Läuft nur in Claude. Nach Änderungen dort neu veröffentlichen.
- `js/abgleich.js` – Modul `AB`: Abgleich zwischen Geräten per Datei (gleiches Prinzip wie im Wochenplaner). Greift über `window.LS` auf die Daten zu.

## Daten (IndexedDB „lesespur“, Schlüssel „daten“)
- Ausnahme von der Regel „localStorage“: Mit Covern sind die Daten mehrere MB groß. localStorage hat (vor allem in Safari) nur rund 5 MB für alle Apps unter derselben Adresse. Dann scheiterte das Speichern, und nach dem Neuladen waren die Bücher weg. Die Daten bleiben trotzdem nur auf dem Gerät.
- Beim ersten Start wird ein alter Stand aus localStorage („lesespur-daten“, „lesespur-books“/„lesespur-settings“) nach IndexedDB übernommen und erst danach in localStorage gelöscht. Ohne IndexedDB wird wie früher in localStorage gespeichert.
- Automatische Sicherung: eine Kopie pro Tag („sicherung-JJJJ-MM-TT“, die letzten 7 Tage, Liste in „sicherungen“). Eine leere Bibliothek überschreibt keine Sicherung. Wiederherstellen unter Daten → Automatische Sicherung. „Alle Daten löschen“ lässt die Sicherungen stehen.
- Gespeichert wird erst, wenn der Stand geladen ist (`geladen`). Der Abgleich startet erst danach (`AB.start()`).
`{format:"lesespur", version:1, books:[…], settings:{abos:[{name, price, kind: ku|audio|geraet|other, from, to, limit}]}}`
- Abo `kind: "geraet"` = einmalige Anschaffung (z. B. Kindle): `price` einmalig, `from` = Kaufmonat, kein `to`. Zählt in den Kosten nur im Kaufmonat (nicht in der Tagesansicht). Unter Kosten steht, wie viel die seit dem Kauf günstiger gekauften E-Books (kindle/ku, `gespart`) schon eingespielt haben („noch … bis bezahlt“ bzw. „bezahlt, … im Plus“).
- Abo `limit`: Stunden pro Monat, nur bei Hörbuch-Abos (leer = unbegrenzt). Rechner „Kaufen oder Abo?“ nur im Buch-Formular (`buchRechner`, nur mit Hörbuch-Dauer, ausgeblendet bei Gelesen/Abgebrochen). Basis ist das laufende Hörbuch-Abo (`aboBasis`). Abo-Anteil = Abo-Preis × Hörstunden ÷ (Stunden des Abos oder, ohne Limit, Ø Hörzeit der letzten 6 Monate), verglichen mit dem Preis. Gelesenes zählt immer mit Kaufpreis. Den großen Rechner in der Auswertung gibt es bewusst nicht mehr (Sarahs Wunsch). Ein altes `settings.rechner` wird ignoriert.
- Buch: `{id, title, author, format: print|kindle|ku|audio, status: reading|want|wish|done|paused|abandoned, total, pos, start, end, rating, log:[{d,a,t}], tags, note, series, seriesNo, price, bought, preise:{print, kindle, audio} (optionale Vergleichspreise), release (Erscheinungsdatum JJJJ-MM-TT), cover (data-URL), history, timer}`. Bei `release` in der Zukunft zeigt die Kachel „erscheint am …“, und das Buch steht in der Wunschliste oben, nach Termin sortiert. Ersparnis (`gespart`): teuerster Vergleichspreis minus bezahlter `price`, nur bei gekauften Büchern; Summe unter Auswertung → Kosten. Ein Sonderangebot (z. B. Hörbuch für 0,99 €) ist einfach `price` 0,99 mit dem Normalpreis als Vergleichspreis, kein eigenes Abo. Ein reines Jahr wird nicht als Erscheinungsdatum übernommen (`relDate`). `total` ist immer in der Einheit des Formats (Seiten bzw. Minuten), `alt` optional die andere Angabe (Hörbuch: Seitenzahl der Buchausgabe, sonst Hörbuch-Dauer in Minuten). Nur `total` trägt Fortschritt und Auswertung. Bei einem Formatwechsel zwischen Seiten und Minuten tauschen beide die Rollen (`wechsleFormat`), die Position wird anteilig umgerechnet. `log` = gelesene Seiten/Minuten pro Tag.
- Import erkennt `lesespur`, `lesespur-daten` (Export der alten Claude-Lesespur), `lesespur-abgleich` und `lesespur-helfer`.
- `lesespur-helfer`: `{format, version, art: buecher|genres|wunsch|preise, buecher:[{title, author, format, status, pages, minutes, start, end, rating, price, preise, release, tags, note}]}`. Läuft durch die Import-Prüfliste (`zeigeHelfer`). Einträge mit `nurGenres:true` und `id` ergänzen nur Genres, Einträge mit `nurPreise:true` und `id` aktualisieren nur die Vergleichspreise `preise` (art „preise“, z. B. von Claude Code im Netz gesucht); vorhandene Bücher werden sonst nur ergänzt (`mergeBook`), der Lesestand bleibt. `note` (Notiz, max. 1000 Zeichen) wird an eine vorhandene Notiz angehängt. Ein Eintrag mit Status `wish` stuft ein Buch, das schon im Regal steht oder gelesen wird, nicht auf die Wunschliste zurück.
- Abgleich: pro Buch (id) und pro Einstellungs-Schlüssel Zeitstempel in „lesespur-abgleich“.

## Bewusst ausgelagert bzw. weggelassen
- Speichern im Claude-Konto (geräteübergreifend) → stattdessen Abgleich per Datei
- Bücher per Claude aus Text, PDF oder Foto erkennen und Genres ergänzen → im Lesespur-Helfer (Claude-Artefakt). Die App selbst hat nur einfache CSV- und Zeilenerkennung und keinen API-Schlüssel.
- PDF-Import in der App (brauchte eine Bibliothek aus dem Netz) → im Helfer
- Dunkelmodus (Vorlage ist hell)

## Design
Pastell aus `_vorlage/`. Formatfarben: Fläche pastell (`--print`, `--kindle`, `--ku`, `--audio`), Schrift/Symbole im dunklen Ton (`--…-ink`). Symbole als SVG (`#i-…`), keine Emojis.

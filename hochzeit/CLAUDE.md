# Hochzeitsplaner – Besonderheiten

Es gelten zusätzlich die Regeln aus der `CLAUDE.md` im Hauptordner.

## Dateien
- `index.html` – Gerüst, CSS, Symbolsatz
- `js/daten.js` – Daten, Berechnungen, Zusammenführen (ohne Oberfläche)
- `js/vorlagen.js` – Kategorien und Vorschlagslisten
- `js/ansichten.js` – Ansichten als HTML-Text (`ANSICHT`), Eingaben immer durch `esc()`
- `js/texte.js` – Texte an Anbieter (`mailText`), feste Bausteine. Nie Budget, Preise oder Gästenamen in den Text. Fehlendes steht in `[eckigen Klammern]`.
- `js/app.js` – Formulare (`FORMEN`), Aktionen (`AKTION`, über `data-a`), Export und Import
- `tests.html` – Tests, lädt `index.html?test` (speichert nichts). Bei jeder Änderung ergänzen, vor dem Commit alle grün.

## Entscheidungen
- Zu zweit genutzt, Austausch nur per Datei, kein Online-Abgleich.
- Der Hochzeitstermin ist variabel: mehrere Wunschtermine, einer davon ist der Planungsstand (vorläufig oder fest). Fristen nie als Datum speichern, sondern als Abstand (`tage`).
- Der Polterabend hat ein eigenes Budget. Personen gibt es nur einmal, mit `statusH` und `statusP`.
- Jede Seite hat die Farbe ihrer Kachel in der Übersicht (`SEITEN`, drittes Feld) für Kopf, aktive Reiter und Navigation. Hauptknöpfe bleiben blau, Ergebnisse grün.
- Einträge zeigen farbige Symbole. `symbolFuer` in `js/vorlagen.js` leitet sie aus dem Titel ab, beim Ablauf geht das Feld `symbol` vor. Gäste: Farbe nach Zugehörigkeit, Kinder grün.
- Massenänderung der Gäste: `ui.wahl` (Auswahl), `massenAendern`. „Nicht ändern“ ist der Wert `_`, „-“ leert ein Textfeld. Die Auswahl bleibt beim Filtern erhalten, Ausgeblendete werden angezeigt.

## Daten (localStorage `hochzeit-daten`)
- Listen: siehe `LISTEN` in `js/daten.js`. `bereich` ist `h` (Hochzeit) oder `p` (Polterabend).
- Jeder Satz hat `id` und `f` (`{feld: Zeitstempel}`), Werte sind immer einfach (kein Objekt, keine Liste). Nur über `setze`, `felderSetzen`, `einstSetzen` und `loesche` ändern, sonst fehlt der Zeitstempel fürs Zusammenführen.
- `geloescht` merkt sich Löschungen (`{id: Zeitstempel}`).
- Vorschläge haben feste ids und Zeitstempel 1, damit zwei Handys keine Doppelten erzeugen. Bestehende ids in `js/vorlagen.js` nie ändern. Auch die Reihenfolge von Posten und Ablauf bestimmt die id: Neues nur anhängen.
- `gespraeche` gehören zu `angebotId` und werden mit dem Angebot gelöscht. `zusage`: wurde zugesagt, `vertrag`: steht so im Vertrag.
- Nachrichten: Erst nach „Ja, abgeschickt“ ändert `verschickt` den Stand. Ob wirklich gesendet wurde, kann die App nicht wissen.
- `frei_<terminId>` am Angebot: `frei` oder `belegt` für diesen Wunschtermin.

## Berechnungen
- Frist: `faellig` (festes Datum) geht vor, sonst Datum des Fests plus `tage`. Ist nur der Monat bekannt, gilt der 15.
- Polterabend: `polterDatum`, sonst Hochzeit minus `polterTage` (Standard 1).
- Personenzahl `anzahl(bereich)`: alle ohne Absage (Standard), nur Zusagen oder geschätzt.
- Altersstufen: `grenzen(satz)` (gemeinsam `stufe1`–`stufe3` in `einst`, am Preis mit `eigeneStufen` und `s1`–`s3`), Standard 3 und 12. `geburt` geht vor `alter`, `alter` vor `art`. Kind ohne Alter zählt zur höchsten Stufe. Immer `istKind(p)` nutzen, nie `p.art` direkt.
- Kosten: `rechnung(satz)` rechnet Posten und Angebote gleich, Felder in `PREISFELDER`. `proKind` ist das alte Feld vor den Altersstufen und gilt nur noch als Rückfall.
- Angebote immer mit `endpreis(a)` rechnen, nicht mit `kosten(a)`: Nur dann zählen nötige Extras mit.
- Preis je Wunschtermin: `tp_<terminId>` (Betrag bzw. Preis pro Gast) und `tf_<terminId>` (Fixkosten) am Angebot, nur Hochzeit. `endpreis(a, wer, terminId)` rechnet ohne Angabe mit dem geplanten Termin. Terminwechsel deshalb durch `mitPreisabgleich`.
- `kostenStand(bereich, terminId, wer)`: Kosten je Posten, aufgeteilt in fest, Angebot, geschätzt, fehlt. Grundlage für Terminvergleich, „Wie sicher ist die Summe?“ und „Was kostet ein Gast mehr?“. Je Kategorie ersetzt ein offenes Angebot nur einen Posten.
- `terminVergleich`: Ein Termin mit Lücke (kein freier Anbieter, wo es an anderen Terminen einen gibt) oder belegter Buchung wird nie als günstigster genannt.
- Leistungen: Liste `leistungen` (`prio` muss, wunsch, egal). Am Angebot `l_<id>` (`drin`, `extra`, `nein`), `lb_<id>` (Betrag), `lg_<id>` (pro Gast). ids deshalb nur aus Buchstaben, Ziffern und `_`. Ohne Antwort oder ohne Betrag gilt „offen“.
- `guenstigstes`: nur Angebote, die jedes Muss erfüllen, ab zwei vergleichbaren Angeboten. Keine Punkte und keine Gesamtnote.
- Erwartete Kosten je Posten: tatsächlicher Preis, sonst geplanter Betrag. Budgetrest = Budget − (bezahlt + noch offen).
- Nachfragen: `nachfassenAm`, sonst 14 Tage nach `angefragtAm`.
- Ändert sich der Preis eines gebuchten Angebots, zieht der Posten mit, solange sein Preis nicht von Hand geändert wurde. Alles, was den Endpreis ändert (auch Leistungen), läuft deshalb durch `mitPreisabgleich`.

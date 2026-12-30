# Feld & Forst – Besonderheiten

Lokale App zum Umwandeln und Zusammenführen von Agrar- und Forst-Geodaten. Es gelten die Regeln aus `../CLAUDE.md`, mit den Ausnahmen unten.

## Dateien (klassische Skripte, keine Module, damit es auch per Doppelklick über file:// läuft)
- `index.html` – Oberfläche, Styles, SVG-Symbolsatz
- `js/kbs.js` – `KBS`: Koordinatensysteme. Transversale Mercator nach Krüger (Reihen 4. Ordnung), UTM, Gauß-Krüger mit DHDN→ETRS89-Helmert (deutschlandweite Parameter wie proj4 towgs84, ca. 1–3 m), Web Mercator. `.prj`/WKT lesen und schreiben, Koordinaten raten (`raten`), Fläche über lokale TM mit k0 = 1 (`ringFlaeche`).
- `js/zip.js` – `ZIP`: lesen (Deflate über `DecompressionStream('deflate-raw')`), schreiben unkomprimiert.
- `js/lesen.js` – `LESEN.lesen(files, {kbs})` → `{ebenen, fehler}`. Formate: ISO-XML, Shape, GeoJSON, KML/KMZ, GPX, GML, StanForD 2010 HPR, ELDAT/allgemeines XML, CSV.
- `js/schreiben.js` – `SCHREIBEN`: geojson, csv, shape, isoxml, antragPruefen.
- `js/karte.js` – `KARTE`: eigene Karte auf Canvas mit Kacheln (BKG TopPlusOpen als Standard, OSM, Esri-Luftbild, ohne), Ziehen, Pinch, Mausrad, Antippen.
- `js/spuren.js` – `SPUREN`: parallele Spuren aus einer Referenzlinie (`berechnen(linie, feld, breite)`), Arbeitsbreite aus dem Liniennamen.
- Skripte sind in `index.html` mit `?v=…` eingebunden. Vor jedem Hochladen hochzählen, sonst mischt der Browser bis zu 10 Minuten alte und neue Dateien.
- `js/tresor.js` – `TRESOR`: Verschlüsselung (Web Crypto), nur noch zum Öffnen alter Stände.
- `tests.html` – Testseite. Lädt `index.html?test` mit eigener Datenbank „feldforst-test“. Bei jeder Änderung ergänzen, vor dem Commit müssen alle Tests grün sein.
- `js/app.js` – Oberfläche, gemeinsames Datenformat, Speichern, Export/Import. `window.FF` nur zum Testen.

## Entscheidungen (mit Sarah geklärt, Dezember 2026)
- **Keine fremden Bibliotheken:** Karte, ZIP und Umrechnung selbst geschrieben.
- **Design: Ausnahme von `_vorlage/`.** Sarah wollte hier ausdrücklich ein Land- und Forst-Design statt der einheitlichen App-Gestaltung: Waldgrün (Kopf), Wiesengrün (Hauptknöpfe), Weizen/Ocker, Erde, Holz, Leinen-Hintergrund. Kachelklassen `f-0`…`f-5` sind hier Naturtöne (Wiese, Erde, Weizen, Wald, Wasser, Holz). Weiter: Linien-Symbole als SVG, keine Emojis, kein Rosa.
- **Speichern in IndexedDB** („feldforst“, Store „kv“, Schlüssel „daten“), Ausnahme von localStorage wie bei der Lesespur, weil Ertragsdaten groß sind. Ohne IndexedDB: localStorage. Hintergrundwahl in localStorage „feldforst-hintergrund“.
- **Antragsformate:** Die Länder-Antragsprogramme (z. B. DIANAweb Sachsen, ELAN NRW, Agrarantrag Brandenburg) lesen „eigene Geometrien“ als Shape-ZIP (.shp, .shx, .dbf, .prj) ein, in ETRS89/UTM 32N (EPSG 25832) oder 33N (25833). DIANAweb: höchstens 500 Geometrien, 1.500 Stützpunkte je Geometrie. Darum Ziel „Shape für den Agrarantrag“: nur Flächen, Grundfelder (name, flaeche_ha, kultur, art), Prüfhinweise. Bayern nutzt im KULAP-Antrag teils GeoPackage, das ist (noch) nicht eingebaut, weil es SQLite bräuchte.
- **Forst-Formate:** Sarah wusste noch nicht, welche genau. StanForD 2010 HPR ist nach dem Standard eingebaut. ELDAT läuft über die allgemeine XML-Erkennung (Elemente mit lat/lon bzw. Rechtswert/Hochwert, „polter“ im Namen → Art Polter). Mit echten Beispieldateien verfeinern.
- Testdaten nie in den App-Ordner; selbst erzeugte liegen nur im Scratchpad.

## Passwortschutz (ausgebaut am 28.12.2026)
- War kurz online und wurde auf Sarahs Wunsch entfernt, weil auf dem eigenen Gerät derzeit nicht nötig. Die volle Fassung steht in Commit 1e8c97a.
- Geblieben ist nur das Öffnen: Ein verschlüsselter Stand (`format:"feldforst-verschluesselt"`) wird einmal entsperrt und dann unverschlüsselt gespeichert; verschlüsselte Sicherungen lassen sich importieren.
- `DB.setzen` schreibt nur, wenn der gespeicherte Stand noch dieselbe Kennung (Salz, sonst '') hat. So überschreibt kein offener Tab einen verschlüsselten Stand.
- Solange `geladen` false ist (noch verschlüsselt oder Ladefehler), wird nichts eingelesen oder gespeichert.

## Gemeinsames Datenformat
Intern GeoJSON in WGS84. Ebene: `{id, name, quelle, format, art, farbe, sichtbar, ausgewaehlt, farbeNach, features}`.
Gemeinsame Felder vorne in jeder Feature-Property (`normalisieren`): `name, art, flaeche_ha, wert, einheit, groesse, kultur, datum, quelle`, danach die Originalfelder unverändert. Beim Einlesen werden passende Felder automatisch zugeordnet (`KANDIDATEN`), in den Ebenen-Details kann man Name, Kultur, Menge, Einheit und Art von Hand zuordnen. `flaeche_ha` wird immer neu berechnet. Beim Zusammenführen mehrerer Ebenen kommt das Feld `ebene` dazu.
Arten: schlag, bestand, teilflaeche, flaeche, messpunkt, stamm, polter, punkt, rueckegasse, fahrgasse, weg, spurlinie, spur, wende, linie, hindernis, vorgewende.
Export-Datei: `{format:"feldforst", version:1, exportiert, ebenen:[…]}`. Import erkennt sie (ersetzen oder hinzufügen) und nimmt auch GeoJSON an.

## KML-Feldexport (Fendt/AGCO)
`Field_*.kml` mit `Field_*.ini`: erkannt an `MapType` plus Stil `BoundaryStyle`/`WaylineStyle`. Grenze (als LineString gespeichert) → Fläche, Art Schlag; Spurlinien mit Punkten A/B → eigene Ebene, orange. Hindernis- und WorkedArea-Stile nach Namen zugeordnet, ohne echte Datei geprüft. Die .ini liefert nur den Feldnamen. Parallele Spuren stehen nicht in der Datei, die App berechnet sie auf Knopfdruck: eigene Ebene (Art `spur`, `spurVon` = Ebenen-ID/Index der Referenzlinie, Neuberechnung ersetzt), nur zur Ansicht und deshalb nicht für die Ausgabe angehakt.
Mit Wenden (`SPUREN.planen`): Vorgewende = Umfahrten × Breite, Umfahrten als Höhenlinien des Randabstands auf einem Gitter; Spuren enden am Vorgewende; Wenden = kürzester Dubins-Weg (nur vorwärts, Mindestradius) innerhalb des Felds; „überspringen“ wählt die Reihenfolge so, dass 2 × Radius Platz ist; Blockwechsel bei Buchten notfalls durchs Vorgewende. Umfahrten automatisch: so viele, bis keine Wende über die Grenze ragt. Gerechnet wird die Schleppermitte, die Gerätebreite beim Wenden nicht. Ergebnis sind bis zu drei Ebenen (Arten `vorgewende`, `spur`, `wende`).

## Ansicht
- Bereiche sind Reiter (`data-reiter`/`data-bereich`, `reiterZeigen`): am Handy Leiste unten, ab 900 px zwei Spalten (links Bereiche, rechts Karte über die volle Höhe). Der letzte Reiter steht in localStorage „feldforst-reiter“.
- Mehrere Felder: `feldListe()` (gleiche Umrisse aus mehreren Dateien = ein Feld), `feldAktiv` ('' = alle, in localStorage „feldforst-feld“), `feldZeigen(id)`. Nie nach einer Aktion auf die ganze Ebene zoomen, immer auf das Feld. `ansichtWaehlen` zeigt alle nur, wenn sie erkennbar bleiben. In der Übersicht zeichnet `karte.js` Marken mit Namen für Felder unter 28 px.
- Auf dem Luftbild zeichnet `karte.js` in hellen Farben mit dunklem Saum (`LUFT` je Ebenenfarbe, `LUFT_ART` für berechnete Ebenen). Gespeichert bleibt immer die Ebenenfarbe; `karte.farbe(ebene)` liefert die gezeigte.

## Felder zeichnen und amtliche Flächen
- `js/amt.js` – `AMT`: WFS des Landes BW als GeoJSON, CORS offen, Lizenz dl-de/by-2-0 (Quellenvermerk Pflicht, steht in `quelle` und unter der Karte). FIONA-Schläge 2023–2025 (neues Jahr in `jahre` ergänzen, Layer `lw:v_fiona_flaecheninformation_JJJJ`), Flurstücke `nora:v_al_flurstueck`. Abfrage immer in EPSG 25832, weil der FIONA-Dienst Grad auf 4 Stellen rundet. Abfrage nur auf Knopfdruck, übertragen wird nur der Ausschnitt.
- Ortssuche im Werkzeug: `AMT.ortSuchen` (Nominatim, nur auf Knopfdruck, keine Vorschläge beim Tippen, so verlangen es die Nutzungsregeln) und `AMT.flurstueckSuchen` (ALKIS, `cql_filter` auf Gemarkung oder Gemeinde, `zaehler`, `nenner`; dauert rund 4 s). `ortZeigen` begrenzt den Ausschnitt auf das, was der Dienst abfragen lässt.
- OGC API Features gibt es beim LGL nur als Beta und ohne FIONA-Flächen (geprüft 28.12.2026).
- Eigene Ebenen: `format` „Gezeichnet“ oder „Amtlich“, je Feld eine Ebene. Umbenennen der Ebene ändert auch den Feldnamen.
- Hindernisse werden erst beim Rechnen zu Löchern (`mitHindernissen`), die Feldfläche bleibt unverändert.
- `karte.js` kennt zwei Werkzeuge (`wz`): `zeichnen` und `wahl`.

## Mehrere Felder berechnen
- `umfang` = eins/mehrere; `spurenAnlegen(ref, feld, breite, o)` rechnet ein Feld ohne Anzeige, `seitenVergleich` liefert die Feldseiten, `linieAnlegen` die Referenzlinie. `ansichtFiltern` blendet andere Felder nur in der Karte aus (`karte.nurZeigen`), die Sichtbarkeit der Ebenen bleibt.

- Reihenfolge und Gruppen kommen aus `feldOrdnen`/`feldGruppen` (Einstellung in localStorage „feldforst-ordnung“) und gelten für alle Feldauswahlen. Die Reihenfolge in `daten.ebenen` ist die Zeichenreihenfolge und bleibt unberührt.

## Flächennachweis (Stufe 1 aus ANFORDERUNGEN.md)
- `js/nachweis.js` – `NACHWEIS.rechnen({poly, abschnitte, breite, fest})`: Raster je Feld (mindestens 10 cm, höchstens 4 Mio. Zellen). Jede Stelle zählt einmal; erneut überfahren gilt erst nach 3 × Breite gefahrener Strecke. Fahrten weiter als max(Breite, 10 m) neben der Grenze gehören nicht zum Feld. `bild` malt das Raster, `karte.ueberlagern` legt es auf die Karte.
- `js/arbeiten.js` – `ARBEITEN.starten(…)`: Reiter „Nachweis“. Arbeitsgänge in `daten.arbeiten`, Mittel-Stammdaten in `daten.mittel` (merken sich beim Speichern selbst). Jeder Arbeitsgang trägt `umriss` (mit Hindernissen) und `abschnitte` selbst, damit er ohne die Ebenen bestehen bleibt.
- Maßgeblich ist die FIONA-Grenze: `feldListe()` fasst fast gleiche Umrisse zusammen und führt sie in `varianten`; der Nachweis nimmt daraus die Variante mit `geo_id` bzw. Format „Amtlich“. Die Spurplanung nutzt weiter die erste.
- `lesen.js` legt an der Aufzeichnungs-Ebene `spur` ab: `{abschnitte:[{k, b, kg, l}], schalter, breite, teilbreiten, von, bis, auftrag, maschine}`, aus allen Punkten, unabhängig vom Ausdünnen der Anzeige. DDI 67 Breite, 141 und 161–176 Gerät bzw. Teilbreiten ein/aus, 7 und 2 Menge. Ein Punkt gilt bis zum nächsten, Lücken über 50 m werden nicht überbrückt.
- Vereinfachungen: Die Position gilt als Mitte des Geräts (Antennenversatz DDI 134/135 bleibt außen vor), einzeln abgeschaltete Teilbreiten werden nicht abgezogen (Hinweis im Dialog). Nur mit selbst gebauten Aufzeichnungen geprüft, noch mit keiner echten.
- `js/nutzcode.js` – `NUTZCODE`: Codes BW 2023–2025 aus dem FIONA-Dienst, nur bei Dateien mit `geo_id` oder `schlag_nr` angewendet. `ud_id` (Unternehmensnummer) wird beim Ausgeben standardmäßig weggelassen, im JSON-Export bleibt sie.

## Feldseiten und Fahrzeuge
- `SPUREN.seiten(feld, breite)`: Außenring vereinfacht, an Ecken ab 30° geteilt, um die halbe Breite nach innen versetzt; Seiten ab 15 m, höchstens 6. Gerade → 2 Punkte (AB), sonst Kurve. Die Auswahl legt eine Ebene mit `refVon` = Ebenen-ID/Feature/Polygon an und ersetzt die frühere samt Spuren.
- Fahrzeuge stehen im Arbeitsstand: `fahrzeuge: [{id, name, breite, radius, version}]`, `fahrzeug` = gewählte ID. Das Fahrzeug geht vor der Breite im Liniennamen. Import ergänzt fehlende Fahrzeuge und verwirft ungültige.

## ISO-XML im Detail
- Lesen: XFR-Dateien werden eingehängt. PFD → Schläge (PLN-Typ → Art), LSG/GPN → Linien, PNT → Punkte, CTP/FRM/CTR-Namen. TSK: TZN mit PDV → Teilflächen, GRD Typ 1 und 2 → Rasterzellen, TLG (Kopf-XML + BIN) → Messpunkte, ab 100.000 Punkten ausgedünnt.
- DDI-Tabelle nur mit sicher bekannten Einträgen (1/2 Volumen, 6/7 Masse, 11/12 Anzahl, 67 Arbeitsbreite, 116 Fläche, 141 Arbeitsstatus). Unbekannte heißen „DDI 0x…“ mit Rohwert. Ertrags-DDIs bei Bedarf mit Beispieldateien ergänzen.
- Schreiben: TASKDATA 4.2 oder 3.3 im ZIP (`version`). Flächen mit Menge in bekannter Einheit (kg/ha, t/ha, l/ha, Körner/m²) und nicht Art Schlag/Bestand → ein TSK mit TZN je Menge+Produkt (max. 254), sonst PFD mit Kultur (CTP). Linien, Punkte, Hindernisse und Vorgewende kommen in den Schlag, in dem sie liegen, sonst in PFD „Linien und Punkte“.
- Leitlinien (Art `spurlinie`): V4 je Linie `GGP → GPN (C 1 = AB, 3 = Kurve; E 1, F 1) → LSG 5 → PNT 6/9/7`, V3 `LSG 5` direkt im PFD. Berechnete Spuren, Umfahrten und Wenden werden nie ausgegeben. V3 ohne Vorgewendefläche. Namen auf 32 Zeichen gekürzt, Doppeltes entfällt. Die Arbeitsbreite steht nur im Namen, weil die Bedeutung von LSG-C bei Leitlinien nicht belegt ist.
- Geprüft mit xmllint gegen die XSD V4-3 und V3-3 (aus dev4Agriculture/isoxml-js, generation/xsd). Bei Änderungen an der Ausgabe wiederholen. An echten Terminals nicht getestet.

## Getestet (Dezember 2026, Testdateien im Scratchpad)
Alle Leser mit selbst gebauten Dateien, Hin- und Rückweg aller Ausgaben (Shape in UTM 32 und GK3 auf ±1 cm, ISO-XML, GeoJSON 25833, CSV), Flächen mit Löchern, Karte, Antippen, Handy-Ansicht. Nicht getestet: echte Dateien von Terminals, Harvestern und Antragsprogrammen.

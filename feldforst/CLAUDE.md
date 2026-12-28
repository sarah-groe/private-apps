# Feld & Forst – Besonderheiten

Lokale App zum Umwandeln und Zusammenführen von Agrar- und Forst-Geodaten. Es gelten die Regeln aus `../CLAUDE.md`, mit den Ausnahmen unten.

## Dateien (klassische Skripte, keine Module, damit es auch per Doppelklick über file:// läuft)
- `index.html` – Oberfläche, Styles, SVG-Symbolsatz
- `js/kbs.js` – `KBS`: Koordinatensysteme. Transversale Mercator nach Krüger (Reihen 4. Ordnung), UTM, Gauß-Krüger mit DHDN→ETRS89-Helmert (deutschlandweite Parameter wie proj4 towgs84, ca. 1–3 m), Web Mercator. `.prj`/WKT lesen und schreiben, Koordinaten raten (`raten`), Fläche über lokale TM mit k0 = 1 (`ringFlaeche`).
- `js/zip.js` – `ZIP`: lesen (Deflate über `DecompressionStream('deflate-raw')`), schreiben unkomprimiert.
- `js/lesen.js` – `LESEN.lesen(files, {kbs})` → `{ebenen, fehler}`. Formate: ISO-XML, Shape, GeoJSON, KML/KMZ, GPX, GML, StanForD 2010 HPR, ELDAT/allgemeines XML, CSV.
- `js/schreiben.js` – `SCHREIBEN`: geojson, csv, shape, isoxml, antragPruefen.
- `js/karte.js` – `KARTE`: eigene Karte auf Canvas mit Kacheln (BKG TopPlusOpen als Standard, OSM, Esri-Luftbild, ohne), Ziehen, Pinch, Mausrad, Antippen.
- `js/tresor.js` – `TRESOR`: Passwortschutz (Web Crypto).
- `tests.html` – Testseite. Lädt `index.html?test` mit eigener Datenbank „feldforst-test“. Bei jeder Änderung ergänzen, vor dem Commit müssen alle Tests grün sein.
- `js/app.js` – Oberfläche, gemeinsames Datenformat, Speichern, Export/Import. `window.FF` nur zum Testen.

## Entscheidungen (mit Sarah geklärt, Dezember 2026)
- **Keine fremden Bibliotheken:** Karte, ZIP und Umrechnung selbst geschrieben.
- **Design: Ausnahme von `_vorlage/`.** Sarah wollte hier ausdrücklich ein Land- und Forst-Design statt der einheitlichen App-Gestaltung: Waldgrün (Kopf), Wiesengrün (Hauptknöpfe), Weizen/Ocker, Erde, Holz, Leinen-Hintergrund. Kachelklassen `f-0`…`f-5` sind hier Naturtöne (Wiese, Erde, Weizen, Wald, Wasser, Holz). Weiter: Linien-Symbole als SVG, keine Emojis, kein Rosa.
- **Speichern in IndexedDB** („feldforst“, Store „kv“, Schlüssel „daten“), Ausnahme von localStorage wie bei der Lesespur, weil Ertragsdaten groß sind. Ohne IndexedDB: localStorage. Hintergrundwahl in localStorage „feldforst-hintergrund“.
- **Antragsformate:** Die Länder-Antragsprogramme (z. B. DIANAweb Sachsen, ELAN NRW, Agrarantrag Brandenburg) lesen „eigene Geometrien“ als Shape-ZIP (.shp, .shx, .dbf, .prj) ein, in ETRS89/UTM 32N (EPSG 25832) oder 33N (25833). DIANAweb: höchstens 500 Geometrien, 1.500 Stützpunkte je Geometrie. Darum Ziel „Shape für den Agrarantrag“: nur Flächen, Grundfelder (name, flaeche_ha, kultur, art), Prüfhinweise. Bayern nutzt im KULAP-Antrag teils GeoPackage, das ist (noch) nicht eingebaut, weil es SQLite bräuchte.
- **Forst-Formate:** Sarah wusste noch nicht, welche genau. StanForD 2010 HPR ist nach dem Standard eingebaut. ELDAT läuft über die allgemeine XML-Erkennung (Elemente mit lat/lon bzw. Rechtswert/Hochwert, „polter“ im Namen → Art Polter). Mit echten Beispieldateien verfeinern.
- Testdaten nie in den App-Ordner; selbst erzeugte liegen nur im Scratchpad.

## Passwortschutz (freiwillig)
- PBKDF2-SHA-256 (600.000 Runden) → AES-256-GCM. Jedes Speichern nutzt einen neuen IV. Das Passwort wird nirgends gespeichert, Zurücksetzen ist nicht möglich.
- Verschlüsselt: Arbeitsstand in IndexedDB und Export (JSON). Unverschlüsselt bleiben Ausgaben (Shape, ISO-XML, GeoJSON, CSV) und die CSV-Übersicht.
- Paket: `{format:"feldforst-verschluesselt", version:1, verfahren, runden, salz, iv, daten}` (Base64). Das Salz ist zugleich die Kennung des Schutzes.
- `DB.setzen` schreibt nur, wenn der gespeicherte Stand dieselbe Kennung hat. So überschreibt ein zweiter Tab nie Verschlüsseltes mit Klartext. Andere Tabs laden bei einer Änderung neu (BroadcastChannel).
- Sperren = speichern und Seite neu laden. Automatisch nach 15 Minuten ohne Bedienung.
- Solange `geladen` false ist (gesperrt oder Ladefehler), wird nichts eingelesen oder gespeichert.
- Web Crypto braucht https oder localhost, bei file:// je nach Browser. Fehlt es, ist der Schutz deaktiviert und die App sagt es.
- Schützt nicht den Programmcode (öffentlich) und nicht vor jemandem, der die entsperrte App vor sich hat.

## Gemeinsames Datenformat
Intern GeoJSON in WGS84. Ebene: `{id, name, quelle, format, art, farbe, sichtbar, ausgewaehlt, farbeNach, features}`.
Gemeinsame Felder vorne in jeder Feature-Property (`normalisieren`): `name, art, flaeche_ha, wert, einheit, groesse, kultur, datum, quelle`, danach die Originalfelder unverändert. Beim Einlesen werden passende Felder automatisch zugeordnet (`KANDIDATEN`), in den Ebenen-Details kann man Name, Kultur, Menge, Einheit und Art von Hand zuordnen. `flaeche_ha` wird immer neu berechnet. Beim Zusammenführen mehrerer Ebenen kommt das Feld `ebene` dazu.
Arten: schlag, bestand, teilflaeche, flaeche, messpunkt, stamm, polter, punkt, rueckegasse, fahrgasse, weg, spurlinie, linie, hindernis, vorgewende.
Export-Datei: `{format:"feldforst", version:1, exportiert, ebenen:[…]}`. Import erkennt sie (ersetzen oder hinzufügen) und nimmt auch GeoJSON an.

## ISO-XML im Detail
- Lesen: XFR-Dateien werden eingehängt. PFD → Schläge (PLN-Typ → Art), LSG/GPN → Linien, PNT → Punkte, CTP/FRM/CTR-Namen. TSK: TZN mit PDV → Teilflächen, GRD Typ 1 und 2 → Rasterzellen, TLG (Kopf-XML + BIN) → Messpunkte, ab 100.000 Punkten ausgedünnt.
- DDI-Tabelle nur mit sicher bekannten Einträgen (1/2 Volumen, 6/7 Masse, 11/12 Anzahl, 67 Arbeitsbreite, 116 Fläche, 141 Arbeitsstatus). Unbekannte heißen „DDI 0x…“ mit Rohwert. Ertrags-DDIs bei Bedarf mit Beispieldateien ergänzen.
- Schreiben: TASKDATA 4.2 im ZIP. Flächen mit Menge in bekannter Einheit (kg/ha, t/ha, l/ha, Körner/m²) und nicht Art Schlag/Bestand → ein TSK mit TZN je Menge+Produkt (max. 254), sonst PFD mit Kultur (CTP). Linien/Punkte in PFD „Linien und Punkte“.

## Getestet (Dezember 2026, Testdateien im Scratchpad)
Alle Leser mit selbst gebauten Dateien, Hin- und Rückweg aller Ausgaben (Shape in UTM 32 und GK3 auf ±1 cm, ISO-XML, GeoJSON 25833, CSV), Flächen mit Löchern, Karte, Antippen, Handy-Ansicht. Nicht getestet: echte Dateien von Terminals, Harvestern und Antragsprogrammen.

# Feld & Forst

Geodaten aus Landwirtschaft und Forst umwandeln und zusammenführen, direkt im Browser. Es wird nichts hochgeladen.

## Nutzen
- **Aufbau:** fünf Reiter (Einlesen, Ebenen, Spuren, Ausgeben, Sichern). Am Handy liegen sie unten, am Computer links neben der Karte.
- **Einlesen:** ISO-XML (TASKDATA vom Terminal, mit Applikationskarten und Aufzeichnungen), Shape, GeoJSON, KML/KMZ (auch Feldexport von Fendt/AGCO mit .ini), GPX, GML, StanForD 2010 (Harvester, .hpr), ELDAT und andere XML-Dateien mit Koordinaten sowie CSV mit Koordinaten. ZIP-Dateien werden entpackt. Bei Shape die .shp, .dbf und .prj zusammen wählen oder als ZIP. Einen TASKDATA-Ordner wählst du am einfachsten mit „Ordner wählen“ oder als ZIP.
- **Feld ohne Datei anlegen:** unter „Einlesen“.
  - **Feld zeichnen:** Ecken auf dem Luftbild antippen. Ecken und die kleinen Punkte dazwischen lassen sich ziehen. Später ändern: „Ebenen“, Stift, „Umriss ändern“.
  - **Amtliche Fläche holen** (nur Baden-Württemberg): Postleitzahl, Ort oder Adresse eingeben und „Finden“ (bei Flurstücken auch „Musterdorf 123/4“), eigene Flächen antippen, übernehmen. Wer die Karte selbst verschiebt, tippt danach auf „Hier suchen“. Quellen: Schläge aus dem Gemeinsamen Antrag 2023 bis 2025 mit Kultur, oder Flurstücke. Der Suchtext geht an OpenStreetMap (bei Flurstücken zuerst an das Land), der Kartenausschnitt an den Dienst des Landes, sonst nichts.
  - **Hindernis zeichnen:** zum Beispiel Mast oder Baumgruppe. Die Spuren sparen es aus, wenn es ganz im Feld liegt.
- **Koordinatensystem:** wird aus der Datei gelesen oder erkannt (WGS84, UTM, Gauß-Krüger). Klappt das nicht, oben unter „Koordinatensystem“ wählen und noch einmal einlesen.
- **Mehrere Felder:** über der Karte ein Feld wählen oder mit den Pfeilen blättern. „Alle Felder“ zeigt die Übersicht mit Namen, Antippen einer Marke holt das Feld heran.
- **Karte:** alle Ebenen auf Karte, OpenStreetMap oder Luftbild. Objekt antippen zeigt Fläche und alle Angaben. Mengen (z. B. Applikationskarten, Ertrag, Holzvolumen) werden farbig abgestuft.
- **Spuren über das Feld:** im Reiter „Spuren“, sobald ein Feld oder eine Spurlinie eingelesen ist. Arbeitsbreite prüfen, „Spuren berechnen“ tippen. Die Linie wird parallel wiederholt, bis das Feld gefüllt ist. Mit „Vorgewende und Wenden“ kommen Umfahrten am Feldrand und Wendebögen dazu. Den Wenderadius (voreingestellt 6 m) bitte an Schlepper und Gerät anpassen. Neu berechnen ersetzt das alte Ergebnis. Nur zur Ansicht, nicht für den Schlepper.
- **Referenzlinie aus einer Feldseite:** für Felder ohne Spurlinie, zum Beispiel aus dem Agrarantrag. „Feldseiten vergleichen“ zeigt je Seite Wenden und Fahrstrecke. Seite antippen, dann entstehen Linie, Vorgewende, Spuren und Wenden. Eine andere Seite ersetzt das Ergebnis.
- **Flächennachweis** (Reiter „Nachweis“): Welche Fläche wurde wann bearbeitet?
  1. Feld einlesen (am besten die FIONA-Fläche), dann den kompletten Ordner `TASKDATA` vom Terminal.
  2. Die Aufzeichnung erscheint als Vorschlag. Antippen, Arbeitsgang und Breite prüfen, speichern.
  3. Ohne Aufzeichnung: „Arbeitsgang eintragen“ und „Ganzes Feld“ oder Hektar wählen.
  - Karte: hellgrün bearbeitet, dunkelgrün mehrfach, ocker offen, rotbraun außerhalb oder im Hindernis.
  - Ausgeben als Excel/CSV, Druck (als PDF speicherbar) oder Jahresabschluss (ZIP für ein Jahr).
  - Die Einträge liegen nur in diesem Browser: regelmäßig unter „Sichern“ exportieren. Kein Ersatz für die amtlich vorgeschriebenen Aufzeichnungen.
- **Felder ordnen:** Knopf neben der Feldauswahl. Gruppieren nach Kultur, Quelle oder berechnet/nicht berechnet, sortieren nach Name oder Größe. Gilt für alle Feldlisten. Unter „Ebenen“ ist alles Berechnete je Feld zusammengeklappt.
- **Mehrere Felder zusammen berechnen:** im Reiter „Spuren“ bei „Berechnen für“ umschalten, Felder anhaken, berechnen. Das Ergebnis nennt Wenden und Strecke je Feld und als Summe. „Nur dieses anzeigen“ über der Karte blendet die übrigen Felder aus.
- **Fahrzeug:** mit „Neu anlegen“ Name, Arbeitsbreite, Wenderadius und auf Wunsch die TASKDATA-Version speichern. Beim Auswählen werden die Felder ausgefüllt. Fahrzeuge sind im Export (JSON) enthalten.
- **Ebenen bearbeiten:** Stift-Symbol: Name, Art (Schlag, Waldbestand, Teilfläche, Polter …), welches Feld der Name, die Kultur/Baumart oder die Menge ist, Einheit, Tabelle.
- **Zusammenführen und ausgeben:** gewünschte Ebenen anhaken, Zielformat wählen, „Umwandeln und herunterladen“. Alles kommt in eine Datei mit einheitlichen Feldern (Name, Art, Fläche in ha, Menge, Einheit, Kultur/Baumart, Datum, Quelle).
  - **GeoJSON** – für QGIS und fast alle Programme
  - **Shape für den Agrarantrag** – nur Flächen, als ZIP in ETRS89/UTM 32N oder 33N, zum Einlesen als „eigene Geometrien“ im Antragsprogramm deines Landes. Welche Zone gilt, steht in der Anleitung des Landes (meist 32N, in Sachsen, Brandenburg, Mecklenburg-Vorpommern und Berlin oft 33N).
  - **Shape (ZIP)**, **ISO-XML** (TASKDATA fürs Terminal, siehe unten), **CSV** für Excel

## Aufs Handy
1. Im Handy-Browser https://sarah-groe.github.io/private-apps/feldforst/ öffnen.
2. Teilen → „Zum Home-Bildschirm“.

## Sichern
- Eingelesene Ebenen bleiben nur in diesem Browser auf diesem Gerät, auch nach dem Schließen.
- **Export (JSON)** sichert den ganzen Arbeitsstand in eine Datei, **Import (JSON)** holt ihn zurück oder auf ein anderes Gerät.
- **Übersicht Excel/CSV** listet alle Ebenen mit Anzahl und Fläche.

## Spurlinien auf das Terminal bringen
1. Die Ebenen mit dem Feld und den Spurlinien anhaken, auf Wunsch auch „Vorgewende“.
2. Zielformat „ISO-XML“, Version 4 wählen, „Umwandeln und herunterladen“.
3. ZIP entpacken, den Ordner TASKDATA ganz oben auf den USB-Stick kopieren und am Terminal importieren.
4. Lehnt das Terminal die Datei ab oder fehlt die Linie: dasselbe mit Version 3.

Die Arbeitsbreite stellst du am Terminal ein, die parallelen Spuren berechnet es selbst. Vor der Arbeit Feldgrenze und Lage der Linie am Bildschirm prüfen. Nicht jedes Terminal nimmt Spurlinien aus TASKDATA an (John Deere, Trimble und Case IH Pro 700 brauchen laut Anleitungen eigene Formate). An echten Terminals noch nicht getestet.

## Früher ein Passwort eingerichtet?
Den Passwortschutz gibt es nicht mehr. Ist auf einem Gerät noch ein verschlüsselter Stand, fragt die App einmal nach dem Passwort und speichert danach ohne. Verschlüsselte Sicherungen lassen sich weiter importieren, dafür brauchst du ihr Passwort.

## Gut zu wissen
- Die Hintergrundkarte kommt aus dem Internet (BKG, OpenStreetMap, Esri). Dabei erfährt der Kartendienst nur, welcher Kartenausschnitt geladen wird, nicht deine Dateien.
- Flächen werden immer neu berechnet (Hektar, auf den Quadratmeter gerundet; wie genau sie sind, hängt von den Punkten in der Datei ab).
- Sehr große Aufzeichnungen (Ertragsdaten) werden ab 100.000 Punkten ausgedünnt.
- Forst-Formate (ELDAT) werden allgemein erkannt. Wenn eine Datei nicht passt: Beispieldatei an Claude geben, dann wird die Erkennung ergänzt.

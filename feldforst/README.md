# Feld & Forst

Geodaten aus Landwirtschaft und Forst umwandeln und zusammenführen, direkt im Browser. Es wird nichts hochgeladen.

## Nutzen
- **Einlesen:** ISO-XML (TASKDATA vom Terminal, mit Applikationskarten und Aufzeichnungen), Shape, GeoJSON, KML/KMZ, GPX, GML, StanForD 2010 (Harvester, .hpr), ELDAT und andere XML-Dateien mit Koordinaten sowie CSV mit Koordinaten. ZIP-Dateien werden entpackt. Bei Shape die .shp, .dbf und .prj zusammen wählen oder als ZIP. Einen TASKDATA-Ordner wählst du am einfachsten mit „Ordner wählen“ oder als ZIP.
- **Koordinatensystem:** wird aus der Datei gelesen oder erkannt (WGS84, UTM, Gauß-Krüger). Klappt das nicht, oben unter „Koordinatensystem“ wählen und noch einmal einlesen.
- **Karte:** alle Ebenen auf Karte, OpenStreetMap oder Luftbild. Objekt antippen zeigt Fläche und alle Angaben. Mengen (z. B. Applikationskarten, Ertrag, Holzvolumen) werden farbig abgestuft.
- **Ebenen bearbeiten:** Stift-Symbol: Name, Art (Schlag, Waldbestand, Teilfläche, Polter …), welches Feld der Name, die Kultur/Baumart oder die Menge ist, Einheit, Tabelle.
- **Zusammenführen und ausgeben:** gewünschte Ebenen anhaken, Zielformat wählen, „Umwandeln und herunterladen“. Alles kommt in eine Datei mit einheitlichen Feldern (Name, Art, Fläche in ha, Menge, Einheit, Kultur/Baumart, Datum, Quelle).
  - **GeoJSON** – für QGIS und fast alle Programme
  - **Shape für den Agrarantrag** – nur Flächen, als ZIP in ETRS89/UTM 32N oder 33N, zum Einlesen als „eigene Geometrien“ im Antragsprogramm deines Landes. Welche Zone gilt, steht in der Anleitung des Landes (meist 32N, in Sachsen, Brandenburg, Mecklenburg-Vorpommern und Berlin oft 33N).
  - **Shape (ZIP)**, **ISO-XML** (TASKDATA zum Entpacken auf einen USB-Stick fürs Terminal), **CSV** für Excel

## Aufs Handy
1. Im Handy-Browser https://sarah-groe.github.io/private-apps/feldforst/ öffnen.
2. Teilen → „Zum Home-Bildschirm“.

## Sichern
- Eingelesene Ebenen bleiben nur in diesem Browser auf diesem Gerät, auch nach dem Schließen.
- **Export (JSON)** sichert den ganzen Arbeitsstand in eine Datei, **Import (JSON)** holt ihn zurück oder auf ein anderes Gerät.
- **Übersicht Excel/CSV** listet alle Ebenen mit Anzahl und Fläche.

## Passwortschutz
Unten unter **Passwortschutz → Passwort einrichten**. Danach sind der Arbeitsstand und jeder Export (JSON) verschlüsselt, und die App fragt beim Öffnen nach dem Passwort. Nach 15 Minuten ohne Bedienung sperrt sie sich selbst.

- **Passwort vergessen heißt Daten weg.** Es gibt kein Zurücksetzen. Speichere es in deinem Passwortmanager.
- Eine Sicherung braucht immer das Passwort, das beim Export galt, auch nach einer Änderung.
- Ältere Sicherungen, die vor dem Einschalten entstanden sind, bleiben unverschlüsselt. Am besten neu exportieren und die alten löschen.
- Shape, ISO-XML, GeoJSON und CSV werden nie verschlüsselt, damit andere Programme sie lesen können.
- Der Schutz gilt pro Gerät und Browser.

## Gut zu wissen
- Die Hintergrundkarte kommt aus dem Internet (BKG, OpenStreetMap, Esri). Dabei erfährt der Kartendienst nur, welcher Kartenausschnitt geladen wird, nicht deine Dateien.
- Flächen werden immer neu berechnet (Hektar, auf den Quadratmeter gerundet; wie genau sie sind, hängt von den Punkten in der Datei ab).
- Sehr große Aufzeichnungen (Ertragsdaten) werden ab 100.000 Punkten ausgedünnt.
- Forst-Formate (ELDAT) werden allgemein erkannt. Wenn eine Datei nicht passt: Beispieldatei an Claude geben, dann wird die Erkennung ergänzt.

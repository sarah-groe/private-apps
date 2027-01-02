# Regeln für alle privaten Apps

Diese Datei gilt für jede App in diesem Ordner. Jede App liegt in einem eigenen Unterordner.

## Grundsätze
- Jede App ist eine eigenständige Web-App: HTML, CSS und JavaScript, ohne Build-Schritt und ohne Server.
- Die App muss ohne Claude Code laufen: Ordner öffnen oder hochladen, fertig.
- Handy zuerst: Layout für Smartphone-Breite, große Tippflächen, auf dem Startbildschirm installierbar (manifest.json).
- Sprache der Oberfläche: Deutsch.

## Daten
- Daten bleiben nur auf dem jeweiligen Gerät (localStorage). Kein Login, keine Datenbank, keine Cloud.
- Jede Person, die die App nutzt, hat ihren eigenen Datensatz. Keine persönlichen Daten in den App-Dateien.
- Jede App hat Export und Import als JSON-Datei (Sicherung und Weitergeben, z. B. Rezeptlisten).
- Wo sinnvoll zusätzlich CSV-Export, damit man die Daten in Excel öffnen kann.

## Hosting
- Privat, z. B. GitHub Pages. Niemals auf dem Vereins-Webspace (Hosteurope) des Vereins ablegen.
- Privat und Verein nie vermischen.

## Design
- Pastellfarben statt kräftiger Farben.
- Ergebnisse und berechnete Werte in Pastellgrün.
- Eingabefelder sehr hell und neutral hinterlegt, kein Gelb.
- Kein Rosa. Hauptknöpfe pastellblau, übrige Knöpfe weiß mit Rand.
- Nicht farblos: Pastell-Kacheln mit Symbol für Kategorien und Bereiche (Klassen `kachel` und `f-0` bis `f-5` aus `_vorlage/`).
- Linien-Symbole als SVG (Symbolsatz in `_vorlage/`), keine Emojis oder Textzeichen als Symbole.
- Farben und Grundstil aus `_vorlage/` übernehmen, damit alle Apps gleich aussehen.

## Arbeitsweise
- Neue Apps immer aus `_vorlage/` kopieren.
- Bei offenen Punkten nachfragen statt Annahmen zu treffen.
- Jede App bekommt eine README.md mit kurzer Anleitung (Nutzen, Installieren aufs Handy, Sichern).
- Anforderungslisten (`ANFORDERUNGEN.md`), READMEs, Tests und Commit-Texte enthalten keine Namen und keine persönlichen Daten: keine echten Termine, Orte, Preise oder Entscheidungen, die etwas über die Person verraten. Anforderungen allgemein formulieren, Beispiele erfinden.
- Besonderheiten einer App stehen in der CLAUDE.md in ihrem eigenen Ordner.

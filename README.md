# Private Apps

Hier liegen alle privaten Apps (Essensplan, Sport, Alltag). Getrennt vom Verein.

## Aufbau
- `CLAUDE.md` – Regeln, die Claude Code für alle Apps automatisch beachtet
- `index.html` – Startseite mit großen Kacheln zu allen Apps (neue App: Kachel dort ergänzen)
- `_vorlage/` – Grundgerüst mit Design, Speichern, Export und Import
- `.claude/commands/neue-app.md` – Befehl für neue Apps
- Jede App bekommt einen eigenen Unterordner, z. B. `essensplan/`, `sport/`

## Neue App anlegen
In Claude Code in diesem Ordner eingeben:

    /neue-app Sport-Tagebuch

## Bestehende Apps einziehen
Bestehende App-Ordner einfach hier hineinschieben und in Claude Code sagen:
„Passe diese App an die Regeln in der CLAUDE.md an.“

## Ohne Claude Code nutzen
- `index.html` einer App im Browser öffnen – fertig.
- Fürs Handy den Ordner z. B. auf GitHub Pages hochladen und im Browser „Zum Startbildschirm hinzufügen“ wählen.
- Daten bleiben auf dem jeweiligen Gerät. Mit „Export“ sichern oder weitergeben.

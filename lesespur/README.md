# Lesespur

Bücher, E-Books (Kindle, Kindle+) und Hörbücher an einem Ort: was du gerade liest, bis wohin, wie viel pro Tag, Monat und Jahr, welche Reihen und was dich Lesen kostet.

## Nutzen
- **Buch anlegen:** „+ Buch“ mit Titel, Autor, Format, Seiten bzw. Dauer, Status (Lese gerade, Bücherregal, Wunschliste, Gelesen, Pausiert, Abgebrochen), Cover-Foto.
- **Fortschritt eintragen:** beim Buch „bis Seite“, „45 %“ oder „+20“ eintippen (Hörbuch: „2:15“), Datum wählbar – auch für gestern. Oder den Schieberegler nutzen, oder den Lese-Timer.
- **Auswertung:** Tag, Monat, Jahr mit Seiten, Hörzeit, beendeten Büchern, Lesetagen und Durchschnitt. Kosten mit Buchpreisen und Abos (z. B. Kindle+). Im Bücherregal stehen Kindle+-Bücher oben, weil sie aus dem Abo fallen können.
- **Erscheinungsdatum:** beim Buch eintragbar. Ist es noch nicht erschienen, steht auf der Kachel „erscheint am …“, und in der Wunschliste stehen die nächsten Neuerscheinungen oben.
- **Kaufen oder Abo?** Hinterlege unter Auswertung → Kosten → „+ Abo“ dein Hörbuch-Abo (z. B. Nextory) mit Preis und Stunden pro Monat. Beim Hörbuch (Bearbeiten, mit Dauer) siehst du dann, was es dich anteilig im Abo kostet, verglichen mit dem Kaufpreis. Gelesene Bücher zählen immer mit ihrem Kaufpreis.
- **Gespart:** Beim Buch kannst du Vergleichspreise für Buch, E-Book und Hörbuch eintragen. Unter Auswertung → Kosten siehst du dann, wie viel du durch das günstigere Format oder ein Angebot gespart hast. Ein Hörbuch-Angebot für 0,99 € trägst du so ein: Preis 0,99, bei „Hörbuch“ den Normalpreis. Dein Kindle-Gerät trägst du unter Kosten → „+ Abo / Gerät“ als „Gerät, einmalig“ ein. Dann siehst du, wie viel der Kindle durch günstigere E-Books schon wieder eingespielt hat.
- **Untertitel:** Jedes Buch kann einen Untertitel haben. Lange Titel aus dem Shop räumt die App einmal automatisch auf: Untertitel und Reihe (auch wenn der Reihenname vorne steht, z. B. „Westwell – Hot & Cold“) werden abgetrennt, mit Rückgängig. Für später importierte Bücher gibt es **Daten → Titel aufräumen**.
- **Reihen:** In der Reihen-Ansicht kannst du einen neuen Band anlegen oder ein vorhandenes Buch als Band hinzufügen.
- **Autor:in:** Beim Tippen schlägt die App vorhandene Namen vor. „Kiefer,Lena“ wird automatisch zu „Lena Kiefer“.
- **Tests:** `tests.html` öffnen (z. B. `…/lesespur/tests.html`). Grün = alles in Ordnung. Deine Bücher werden dabei nicht verändert.
- **Hörzeit tippen:** 2,15 gilt wie 2:15 h, damit es mit der Zahlentastatur am iPhone geht.
- **Seiten und Dauer:** Jedes Buch kann beides haben, z. B. ein Hörbuch mit der Seitenzahl der Buchausgabe. Der Fortschritt läuft beim Hörbuch in Stunden, sonst in Seiten.
- **Reihen, Genres, Zufallsbuch** für die Frage „Was lese ich als Nächstes?“.
- **Import:** CSV (z. B. Goodreads-Export) oder Text der Kindle-Bibliothek.
- **Mit Claude (Lesespur-Helfer):** In Claude den „Lesespur-Helfer“ öffnen. Er erkennt Bücher aus Text, PDF oder Foto, schlägt Genres vor und sammelt Bücher für die Wunschliste, auf Wunsch mit Kommentar (Grund oder Inhalt). Jedes Buch hat dafür hier ein Feld **Notiz**. Für die Genres vorher hier unter **Daten → Export (JSON)** exportieren. Seine Ergebnis-Datei hier über **Importieren** einlesen, prüfen, übernehmen.

## Aufs Handy
1. Im Handy-Browser (Safari) https://sarah-groe.github.io/private-apps/lesespur/ öffnen.
2. Teilen → „Zum Home-Bildschirm“.

## Sichern, Umziehen, Abgleichen
- Alle Daten liegen nur in diesem Browser auf diesem Gerät.
- Die Lesespur legt bei jeder Änderung automatisch eine Sicherungskopie auf dem Gerät an (eine pro Tag, die letzten 7 Tage). Wiederherstellen unter **Daten → Automatische Sicherung**. Löscht der Browser alle Websitedaten, ist auch sie weg, darum trotzdem ab und zu exportieren.
- **Daten → Export (JSON)** sichert alles (mit Covern), **Import (JSON)** spielt es wieder ein. **Excel / CSV** für Tabellen.
- **Umzug aus der alten Claude-Lesespur:** dort oben rechts „Alle Daten exportieren“, die Datei hier unter **Daten → Import (JSON)** einlesen (oder den Text unter „Daten einfügen“).
- **iPhone & Mac abgleichen:** unter **Daten** am einen Gerät „Stand senden“, am anderen „Stand holen“. Pro Buch gilt die neuere Änderung.

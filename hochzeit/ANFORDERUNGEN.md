# Anforderungen: Hochzeitsplaner

Stand: 02.01.2027. Status: **In Entwicklung. Fertig: 1.1, 1.2, 1.4, 1.11, 1.12, A1 bis A4, B1, B2, C1, C2.**
Hier stehen nur Anforderungen an die App, keine Namen und keine persönlichen Daten (Regel in der `CLAUDE.md` im Hauptordner).

Kennzeichnung: **[E]** = gewünscht und entschieden, **[V]** = Vorschlag, noch nicht bestätigt, **[O]** = offene Frage.
Aufwand: klein, mittel, groß (grobe Einschätzung).

## 1. Gewünscht

### 1.1 Mehrere Gäste gemeinsam ändern [E], fertig
- Gäste einzeln, gruppenweise oder alle sichtbaren auswählen.
- Gemeinsam ändern: Status Hochzeit und Polterabend, Zugehörigkeit, Erwachsen oder Kind, Gruppe, Rolle, Essen, Übernachtung, Tisch.
- Nur ausgefüllte Felder ändern, alles andere bleibt. Auch gemeinsam löschen, jeweils mit „Rückgängig“.

### 1.2 Altersstufen für Kinder [E], fertig
- Altersstufen selbst festlegen, z. B. 0 bis 3 kostenlos, 4 bis 12 Kinderpreis, ab 13 voller Preis.
- **[E]** Beim Gast das Alter am Hochzeitstag eintragen, die Stufe ergibt sich daraus. Das Geburtsdatum ist freiwillig. Ist es eingetragen, rechnet die App das Alter zum Termin aus, auch wenn er sich verschiebt.
- **[E]** Beim Anlegen mehrerer Personen steht das Alter hinter dem Namen, z. B. „Mia Muster, 5“. Zeilen ohne Zahl sind Erwachsene, so lassen sich ganze Familien in einem Schritt anlegen.
- Kosten pro Gast rechnen mit dem Preis der jeweiligen Stufe.
- Gästeliste zeigt die Anzahl je Stufe (für Caterer, Kinderstühle, Kinderteller).
- **[E]** Gemeinsame Stufen für alles, am einzelnen Angebot änderbar (Caterer und Hotels haben oft eigene Grenzen).

### 1.3 Haushalte [E], mittel
- Paare und Familien zu einem Haushalt zusammenfassen: eine Einladung, eine Adresse.
- Zusage oder Absage für den ganzen Haushalt mit einem Tipp, einzelne Personen können abweichen.
- Zahl der nötigen Einladungen und Danksagungen ergibt sich aus den Haushalten.
- **[E]** Die Gruppe (Familie, Freunde, Verein) bleibt und sortiert die Liste. Der Haushalt kommt als eigenes Feld dazu und steht für die Einladung.

### 1.4 Mindestumsatz und Pauschalen [E], fertig
- Freiwillige Fixkosten bei jedem Angebot, beim Festpreis und beim Preis pro Gast.
- Mindestzahl an Personen oder Mindestumsatz angeben. Liegt die Rechnung darunter, zählt der Mindestbetrag, mit Hinweis im Budget.
- Gilt für Angebote und Budgetposten.

### 1.5 Rückmeldefrist [E], klein
- „Antwort bis“ festlegen und beim Gast oder Haushalt festhalten, wann die Einladung verschickt wurde.
- Liste aller, die noch nicht geantwortet haben. Ist die Frist vorbei, erscheint das auf der Übersicht.
- **[E]** Der Polterabend hat eine eigene Rückmeldefrist.

### 1.6 Reden und Spiele [E], klein
- Wer plant was, wie lange dauert es, was wird gebraucht (z. B. Mikrofon, Beamer).
- **[V]** Als Programmpunkt in den Tagesablauf übernehmen, mit Summe der geplanten Minuten.
- **[E]** Überraschungen der Gäste: Beide sehen dieselben Daten, deshalb nur „Beitrag von …, 10 Minuten“ eintragen, ohne Inhalt.

### 1.7 Fotoliste [E], klein
- Gewünschte Fotos sammeln, z. B. Gruppenfotos, mit den Personen, die dafür zusammenkommen müssen.
- Am Hochzeitstag abhaken.
- **[V]** Personen aus der Gästeliste wählen, auch ganze Haushalte oder Gruppen. Vorschlagsliste mit üblichen Motiven. Als Text an den Fotografen schicken.

### 1.8 Junggesellenabschied [E], klein
- **[E]** Kein eigener Bereich, kein Datum, kein Budget und keine Aufgaben, weil er oft eine Überraschung ist.
- **[E]** Nur festhalten, wer eingeladen werden soll.
- **[V]** Als Markierung bei der Person in der Gästeliste, getrennt nach Partner:in 1 und 2, falls es zwei Feiern gibt. Auch über „Mehrere Gäste ändern“ (1.1) setzbar.
- **[V]** Namen mit Telefonnummern als Text an die Trauzeugen schicken.

### 1.9 Einkaufs- und Dekoliste [E], mittel
- Was, Menge, Kosten und Herkunft: kaufen, leihen oder selbst machen. Abhaken, sobald es da ist.
- **[V]** Geliehenes mit „von wem“ und „zurückgegeben“.
- **[V]** Summe der Kosten in den passenden Budgetposten übernehmen, damit nichts doppelt zählt.
- **[V]** Getrennt für Hochzeit und Polterabend. Beim Polterabend bleibt die Mitbringliste für das, was Gäste mitbringen.

### 1.10 Packliste für den Hochzeitstag [E], klein
- Zum Abhaken, z. B. Ringe, Ausweise, Ersatzschuhe, Notfalltäschchen, mit Vorschlagsliste.
- **[V]** Je Eintrag, wer es einpackt oder dabeihat.
- **[V]** Gehört in den Hochzeitsplaner, nicht in die App „Packlisten“: Dort fehlt der Austausch zu zweit über das Zusammenführen.

### 1.11 Anfrage per E-Mail erzeugen [E], fertig
- Die App schreibt den Text für die Anfrage aus den vorhandenen Angaben: Anbieter und Ansprechperson, Wunschtermine, Personenzahl mit Kindern je Altersstufe, Ort und eure Namen.
- Passend zur Kategorie fragt der Text nach allem, was ein Muss oder Wunsch ist (A2, A3), nach Endpreis mit Mehrwertsteuer, Zusatzkosten, Anzahlung und Stornofristen. So sind die Antworten vergleichbar.
- **[V]** Ein Knopf öffnet das Mailprogramm mit Empfänger, Betreff und Text. Der Text ist vorher änderbar, abschicken müsst ihr selbst. Ohne E-Mail-Adresse: Text kopieren, z. B. für ein Kontaktformular.
- **[V]** Danach fragt die App „Abgeschickt?“ und setzt den Stand auf „Angefragt“ mit Datum. Ob wirklich gesendet wurde, kann sie nicht erkennen.
- **[V]** Weitere Texte: nachfragen ohne Antwort, Rückfragen zu unklaren Leistungen, zusagen, freundlich absagen.
- **[V]** Budget und Gästenamen stehen nie im Text. Wer das Budget nennt, bekommt oft ein Angebot genau in dieser Höhe.
- Arbeitet mit festen Textbausteinen, ohne Internet und ohne KI-Dienst.

### 1.12 Gesprächsnotizen je Anbieter [E], fertig
- Verlauf mit Datum, Art (Telefon, E-Mail, Treffen) und was zugesagt wurde, neueste zuerst.
- **[V]** Zusagen markieren, damit man sie vor der Unterschrift mit dem Vertrag abgleichen kann.

### 1.13 Unterlagen fürs Standesamt [E], klein
- Je Unterlage: wird gebraucht, beantragt am, liegt vor. Getrennt für beide.
- **[V]** Nur eine kurze Vorschlagsliste mit dem Hinweis, beim eigenen Standesamt nachzufragen, weil sich die Unterlagen je nach Situation unterscheiden. Keine Ausweisnummern oder Kopien in der App.

### 1.14 Kleid und Anzug [E], klein
- Anproben, Änderungen und Abholung mit Terminen und Kosten. Termine erscheinen unter „Steht an“, Kosten im Budget.
- **[V]** Überraschung: Beide sehen dieselben Daten. Keine Beschreibung oder Bilder vom Kleid eintragen.

### 1.15 Infos für Gäste [E], klein
- Anfahrt, Parken, Hotels, Kleiderordnung, Ablauf in Kürze und Ansprechperson an einer Stelle.
- Daraus entsteht ein fertiger Text zum Verschicken.
- **[V]** Eigener Text für den Polterabend.

### 1.16 Plan B bei Regen [E], klein
- Je Programmpunkt im Freien: Ausweichort und was sich ändert.
- Wer entscheidet, bis wann, und wer wird informiert.
- **[V]** Im Tagesablauf zwischen normalem Plan und Plan B umschalten.

### 1.17 Hochzeitsreise mit Vergleich [E], mittel
- Eigener Bereich: Reiseziele und Angebote, Zeitraum, Buchungen, Reiseunterlagen, Packliste.
- Vergleich der Reisen nach Endpreis für zwei Personen und Preis pro Nacht. Zum Endpreis zählen Flug, Unterkunft, Verpflegung, Transfer, Gepäck und Versicherung.
- Muss und Wunsch wie bei den Angeboten (A3), z. B. Direktflug oder Frühstück.
- **[V]** Zeitraum frei wählbar: direkt nach der Hochzeit oder später. Hängt er am Hochzeitstermin, wandert er mit und erscheint im Terminvergleich (B2).
- **[V]** Hinweise zu Gültigkeit von Ausweis und Pass, besonders bei einer Namensänderung: Buchung und Ausweis müssen denselben Namen tragen.
- **[O]** Eigenes Budget oder Teil des Hochzeitsbudgets? Heute ist die Reise dort ein Posten.

### 1.18 Namensänderung [E], klein
- Liste zum Abhaken, z. B. Ausweis, Pass, Führerschein, Bank, Versicherungen, Arbeitgeber, Verträge. Getrennt für beide.
- **[V]** Nur einblenden, wenn jemand den Namen ändert. Ersetzt die heutige einzelne Aufgabe.

## 2. Vorschläge mit großem Nutzen

| Nr. | Anforderung | Warum | Aufwand |
|---|---|---|---|
| 2.1 | **Teilnahme je Programmteil** [V]: ganzer Tag, nur Trauung und Kaffee, nur Abend | Abendgäste kosten nicht das volle Menü, heute wird jeder voll gerechnet | mittel |
| 2.4 | **Begleitung ohne Namen** [V]: „plus eins“ zählt mit, Name folgt später | sonst fehlen Personen in Kosten und Sitzplan | klein |
| 2.7 | **Ohne Internet nutzbar** [V]: App startet auch ohne Empfang | am Hochzeitstag und in der Location wichtig, geht heute nicht zuverlässig | klein |
| 2.8 | **Erinnerung ans Sichern** [V]: Hinweis, wenn der letzte Export lange her ist | Daten liegen nur auf dem Gerät | klein |

## 2a. Schwerpunkt: Preis-Leistung, Termine und Budget

Gewünscht **[E]** sind der Fokus auf Preis-Leistung bei Angeboten und das Durchrechnen verschiedener Termine. Die Einzelpunkte sind Vorschläge **[V]**.
Alle Zahlen sind erfunden.

### A. Angebote fair vergleichen

**A1 Wirklicher Endpreis, fertig.** Ein Angebot besteht aus Grundpreis, Preis pro Gast (mit Altersstufen), Mindestumsatz und Zusatzkosten, z. B. Anfahrt, Personal, Endreinigung, Korkgeld, Verlängerungsstunde. Verglichen wird immer der Endpreis für eure Gästezahl.
- Kennzeichen, ob der Preis mit oder ohne Mehrwertsteuer ist. Netto-Preise rechnet die App um, sonst wirkt ein Angebot zu günstig.

**A2 Was ist enthalten, fertig.** Je Kategorie eine gemeinsame Leistungsliste, z. B. bei der Location: Tische, Geschirr, Personal, Reinigung, Übernachtung, Ende der Feier. Je Angebot: enthalten, kostet extra (Betrag), gibt es nicht, noch unklar.
- Extras, die ihr braucht, zählen zum Endpreis.
- „Noch unklar“ ergibt automatisch die Liste der Rückfragen an den Anbieter.

**A3 Muss und Wunsch [E], fertig.** Jede Leistung ist ein Muss, ein Wunsch oder egal. Die App zeigt das günstigste Angebot, das jedes Muss erfüllt, und wie viele Wünsche die anderen für welchen Aufpreis zusätzlich erfüllen.
- **[E]** Keine Punkte und keine Gesamtnote, sie wirken genauer, als sie sind.
- Fehlt bei einem Muss noch die Antwort, gilt das Angebot als „noch offen“ und nicht als günstigstes **[V]**.

**A4 Ab wie vielen Gästen kippt es, fertig.** Beispiel: Angebot A kostet 2.000 € plus 90 € pro Gast, Angebot B 4.500 € plus 60 € pro Gast. Bei 80 Gästen ist A günstiger (9.200 € statt 9.300 €), ab 84 Gästen B. Wichtig, solange die Gästezahl schwankt.

**A5 Pakete gegen Einzelanbieter, mittel.** Location mit Essen und Technik gegen Location plus Caterer plus Verleih. Ein Angebot kann dafür mehrere Kategorien abdecken, sonst vergleicht man ungleiche Dinge.

**A6 Verhandlung und Vertrag, klein.** Erster Preis und verhandelter Preis, Anzahlung, Stornofristen mit Kosten, Preis garantiert bis, Ablageort des Vertrags. Stornofristen erscheinen unter „Steht an“.

### B. Termine durchrechnen

**B1 Preis je Wunschtermin, fertig.** Am Angebot je Termin: frei oder belegt (gibt es schon) und ein abweichender Preis, z. B. für Freitag, Winter oder Nebensaison. Ohne Eintrag gilt der normale Preis.

**B2 Terminvergleich, fertig.** Alle Wunschtermine nebeneinander:
- Gesamtkosten und Unterschied zum günstigsten Termin
- welche Wunschanbieter frei, belegt oder noch nicht gefragt sind
- Restbudget und Zeit bis dahin
- wie viel davon auf echten Preisen beruht. Ohne diese Angabe sähe ein Termin günstig aus, nur weil dort Preise fehlen.

**B3 Wer kann wann, klein.** Für wichtige Personen (Eltern, Geschwister, Trauzeugen) je Termin: kann, kann nicht, unklar. Gehört in den Terminvergleich, der günstigste Termin nützt nichts ohne sie.

**B4 Kalenderhinweise, klein.** Wochentag, Feiertage und Brückentage je Termin. Feiertage kann die App ohne Internet berechnen, Schulferien tragt ihr selbst als Notiz ein.
- **[E]** Das Bundesland für die Feiertage ist in den Einstellungen wählbar.

### C. Budget gestalten

**C1 Wie sicher ist die Summe, fertig.** Kosten aufgeteilt in gebucht, Angebot liegt vor und nur geschätzt. Dazu eine Spanne: mit den günstigsten und mit den teuersten offenen Angeboten. Zeigt, ob das Budget auch im ungünstigen Fall reicht.

**C2 Was kostet ein Gast mehr, fertig.** Betrag pro zusätzlichem Gast und Kosten bei selbst gewählten Gästezahlen, z. B. 60, 80, 100. Hilft bei der Frage, wen ihr einladet.

**C3 Varianten, groß.** Termin, Gästezahl und je Kategorie ein Angebot zu einer Variante zusammenstellen und zwei bis drei Varianten vergleichen, z. B. „Sommer, 100 Gäste“ gegen „Freitag im Oktober, 70 Gäste“. Per Knopf zum Planungsstand machen. Baut auf A1, B1 und C2 auf.

**C4 Reicht das Geld rechtzeitig, mittel.** Startguthaben, monatliche Sparrate und zugesagte Zuschüsse gegen die fälligen Zahlungen, Monat für Monat. Ein Budget kann insgesamt passen und trotzdem bei einer Anzahlung fehlen. Ein späterer Termin bringt mehr Sparmonate, das gehört in den Terminvergleich.
- Geldgeschenke nicht einplanen: Höhe und Zeitpunkt sind unsicher.

**C5 Was ist uns wichtig, klein.** Jeder Budgetposten bekommt: wichtig, normal oder hier sparen. Wird es zu teuer, zeigt die App zuerst die Posten zum Sparen.

**C6 Leicht vergessene Kosten, klein.** Ergänzung der Posten-Vorschläge: Essen für Fotograf und DJ, Änderungen an Kleid und Anzug, Gebühren beim Standesamt, Porto, Trinkgeld, Übernachtung des Brautpaars, Endreinigung, Versicherung.

**C7 Puffer, klein.** Prozentsatz auf alles, was noch nicht gebucht ist. Er schrumpft von selbst, je mehr feststeht.

### Was davon zuerst
1. A1 und A2: Ohne vergleichbare Endpreise ist jeder weitere Vergleich falsch. Zusammen mit 1.2 und 1.4 bauen, es ist dieselbe Rechnung.
2. B1 und B2: Der Termin bestimmt Preise und freie Anbieter und wird früh entschieden.
3. C1, C2 und A3: wenig Aufwand, viel Entscheidungshilfe.
4. C4, danach C3 nur, wenn der Terminvergleich nicht reicht.

## 3. Vorschläge nach Bereich

### Gäste
- Farberklärung über der Gästeliste (wofür Hellblau, Türkis, Lila, Orange und Grün stehen) [V], klein
- Menüwahl zählen: wie oft Fleisch, Fisch, vegetarisch, vegan [V], klein
- Übernachtung: Hotel, Zimmer und Nächte je Haushalt [V], mittel

### Zu zweit planen
- Nach „Stand holen“ anzeigen, was die andere Person neu eingetragen oder geändert hat [V], mittel
- Jeder gibt zu Location oder Anbieter eine eigene Meinung ab [V], klein

### Angebote
- Fragenliste je Kategorie für Besichtigung und Gespräch [V], klein

### Termin und Ablauf
- Standesamt, kirchliche oder freie Trauung und Feier als eigene Termine [V], mittel
- Fristen und Termine in den Handykalender übernehmen (Kalenderdatei) [V], klein
- Druckansicht für Tagesablauf, Gästeliste und Sitzplan [V], mittel
- Ablauf je Person, z. B. nur die Punkte der Trauzeugen [V], klein
- Kontaktliste für den Hochzeitstag mit allen gebuchten Anbietern [V], klein

### Polterabend
- Getränke- und Essensmenge nach Personenzahl schätzen [V], klein

### Sitzplan
- Wer soll zusammen sitzen, wer nicht, mit Hinweis bei Verstoß [V], mittel
- Tische als Zeichnung im Raum anordnen [V], groß

### Geschenke
- Wunschliste mit „ist vergeben“ [V], klein
- Geschenk mit einem Haushalt verknüpfen, Adresse für die Danksagung gleich dabei (braucht 1.3) [V], klein

## 4. Bewusst nicht
Das würde einen Server oder eine Cloud brauchen und widerspricht den Regeln für die privaten Apps:
- Gäste sagen selbst online zu
- Automatischer Abgleich zwischen den Handys
- Fotos und Verträge in der App ablegen (der Speicher im Browser ist dafür zu klein)

## 5. Vorgeschlagene Reihenfolge [V]
1. Haushalte (1.3), dabei gleich die Markierung für den Junggesellenabschied (1.8). Haushalte zuerst, weil sonst viele einzeln eingetragene Gäste nachzuarbeiten sind.
2. **Fertig.** Kostenrechnung in einem Zug: Altersstufen (1.2), Mindestumsatz und Pauschalen (1.4), Endpreis und Leistungen (A1, A2), Muss und Wunsch (A3)
3. **Fertig.** Anfrage per E-Mail (1.11) und Gesprächsnotizen (1.12). Braucht die Leistungsliste aus Schritt 2.
4. **Fertig.** Terminvergleich (B1, B2), dazu C1 und C2
5. Rückmeldefrist (1.5), baut auf den Haushalten auf
6. Hochzeitsreise (1.17), nutzt den Vergleich aus Schritt 2
7. Vorbereitung: Standesamt (1.13), Kleid und Anzug (1.14), Einkaufs- und Dekoliste (1.9), Infos für Gäste (1.15)
8. Hochzeitstag und danach: Reden und Spiele (1.6), Fotoliste (1.7), Packliste (1.10), Plan B (1.16), Namensänderung (1.18)
9. Danach die übrigen Vorschläge nach Bedarf

Werden Location und Anbieter schon angefragt, Schritt 2 bis 4 vorziehen.

// Standard-Vorlagen der Packliste.
// Beim Anlegen „Aus Vorlage“ wählen: man bekommt eine eigene Kopie, die man frei anpassen kann.
//
// Aufbau eines Punkts:
//   'Name'                          → einfacher Punkt ohne Menge
//   ['Name', 2]                     → feste Menge
//   ['Name', { proTag: 1, plus: 1, max: 8 }]
//                                   → Menge rechnet sich aus der Reisedauer:
//                                     aufrunden(Tage × proTag) + plus, höchstens max (ab dann waschen)
// `tage` ist die vorgeschlagene Reisedauer beim Anlegen.

const TAG = (proTag, plus, max) => ({ proTag, plus, max });

const VORLAGEN = [
  {
    name: 'Sommerurlaub',
    kategorie: 'Urlaub',
    tage: 7,
    abschnitte: {
      'Dokumente': [
        'Personalausweis / Reisepass', 'Krankenversicherungskarte', 'Auslandskrankenversicherung',
        'Führerschein', 'Tickets / Buchungsbestätigungen', 'Bargeld', 'EC- / Kreditkarte'
      ],
      'Kleidung': [
        ['Unterwäsche', TAG(1, 1, 8)], ['Socken', TAG(1, 1, 8)], ['T-Shirts / Tops', TAG(1, 0, 7)],
        ['Kurze Hosen / Röcke', TAG(0.5, 0, 4)], ['Lange Hose', 1], ['Pullover / leichte Jacke', 1],
        ['Schlafsachen', TAG(0.25, 1, 3)], ['Badesachen', 2], 'Sandalen', 'Turnschuhe', 'Sonnenhut / Kappe', 'Sonnenbrille'
      ],
      'Hygiene': [
        'Zahnbürste', 'Zahnpasta', 'Duschgel', 'Shampoo', 'Deo', 'Haarbürste', 'Rasierer',
        'Sonnencreme', 'After-Sun', 'Brille / Kontaktlinsen'
      ],
      'Medizin': ['Eigene Medikamente', 'Reiseapotheke', 'Pflaster', 'Mückenschutz'],
      'Technik': ['Handy', 'Ladekabel', 'Powerbank', 'Kopfhörer', 'Reiseadapter', 'Kamera'],
      'Strand & Freizeit': [['Strandtuch', 2], 'Strandtasche', 'Buch / E-Reader', 'Trinkflasche'],
      'Vor der Abfahrt': ['Pflanzen versorgen', 'Kühlschrank leeren', 'Müll rausbringen', 'Fenster schließen', 'Herd und Geräte aus']
    }
  },
  {
    name: 'Skiurlaub',
    kategorie: 'Urlaub',
    tage: 7,
    abschnitte: {
      'Dokumente': [
        'Personalausweis / Reisepass', 'Krankenversicherungskarte', 'Buchungsbestätigung',
        'Skipass / Bestätigung', 'Bargeld', 'EC- / Kreditkarte'
      ],
      'Skiausrüstung': [
        'Ski / Snowboard', 'Skischuhe', 'Skistöcke', 'Helm', 'Skibrille', 'Rückenprotektor', 'Skipass-Hülle'
      ],
      'Skikleidung': [
        'Skijacke', 'Skihose', ['Skihandschuhe', 2], ['Skisocken', TAG(0.5, 1, 5)],
        ['Funktionsunterwäsche', TAG(0.5, 0, 4)], ['Fleece / Midlayer', 2], 'Mütze', 'Schlauchschal'
      ],
      'Kleidung': [
        ['Unterwäsche', TAG(1, 1, 8)], ['Socken', TAG(1, 1, 8)], ['T-Shirts', TAG(1, 0, 7)],
        ['Pullover', 2], ['Hosen', 2], 'Winterstiefel', 'Hausschuhe', ['Schlafsachen', TAG(0.25, 1, 3)], 'Badesachen (Sauna / Wellness)'
      ],
      'Hygiene': [
        'Zahnbürste', 'Zahnpasta', 'Duschgel', 'Shampoo', 'Deo', 'Haarbürste',
        'Sonnencreme LSF 50', 'Lippenpflege mit LSF', 'Kälteschutz-Creme'
      ],
      'Medizin': ['Eigene Medikamente', 'Schmerzmittel', 'Blasenpflaster', 'Sportsalbe'],
      'Technik': ['Handy', 'Ladekabel', 'Powerbank', 'Kopfhörer'],
      'Auto': ['Schneeketten', 'Eiskratzer', 'Handfeger', 'Frostschutz fürs Scheibenwasser'],
      'Vor der Abfahrt': ['Pflanzen versorgen', 'Kühlschrank leeren', 'Müll rausbringen', 'Fenster schließen', 'Heizung runterdrehen']
    }
  },
  {
    name: 'Städtetrip',
    kategorie: 'Urlaub',
    tage: 3,
    abschnitte: {
      'Dokumente': ['Personalausweis', 'Tickets / Buchungsbestätigungen', 'Bargeld', 'EC- / Kreditkarte'],
      'Kleidung': [
        ['Unterwäsche', TAG(1, 1, 8)], ['Socken', TAG(1, 1, 8)], ['T-Shirts', TAG(1, 0, 7)],
        ['Hose', 1], ['Pullover', 1], 'Bequeme Schuhe', 'Regenjacke / Schirm', ['Schlafsachen', TAG(0.25, 1, 3)]
      ],
      'Hygiene': ['Zahnbürste', 'Zahnpasta', 'Duschgel', 'Deo', 'Haarbürste', 'Eigene Medikamente'],
      'Technik': ['Handy', 'Ladekabel', 'Powerbank', 'Kopfhörer'],
      'Unterwegs': ['Tagesrucksack', 'Trinkflasche', 'Offline-Karten aufs Handy laden']
    }
  },
  {
    name: 'Fitnessstudio',
    kategorie: 'Sport',
    abschnitte: {
      'Tasche': ['Mitgliedskarte', 'Schloss für den Spind', 'Trinkflasche', 'Kopfhörer', 'Snack'],
      'Sportkleidung': ['Sportshirt', 'Sporthose', 'Sportsocken', 'Sportunterwäsche', 'Hallenschuhe'],
      'Duschen': ['Großes Handtuch', 'Kleines Handtuch fürs Gerät', 'Duschgel', 'Shampoo', 'Deo', 'Haarbürste', 'Badeschlappen', 'Wechselwäsche']
    }
  },
  {
    name: 'Schwimmen',
    kategorie: 'Sport',
    abschnitte: {
      'Schwimmsachen': ['Badeanzug / Badehose', 'Badekappe', 'Schwimmbrille', 'Badeschlappen'],
      'Duschen': ['Großes Handtuch', 'Duschgel', 'Shampoo', 'Bodylotion', 'Haarbürste', 'Wechselwäsche', 'Beutel für nasse Sachen'],
      'Sonstiges': ['Eintrittskarte / Bargeld', 'Münze / Chip für den Spind', 'Trinkflasche']
    }
  },
  {
    name: 'Wandern / Radtour',
    kategorie: 'Sport',
    abschnitte: {
      'Unterwegs': ['Rucksack', 'Trinkflasche', 'Proviant', 'Offline-Karte / Wander-App', 'Handy', 'Powerbank', 'Bargeld'],
      'Kleidung': ['Wanderschuhe / Radschuhe', 'Funktionsshirt', 'Regenjacke', 'Fleece', 'Kappe', 'Sonnenbrille', 'Ersatzsocken'],
      'Erste Hilfe': ['Pflaster', 'Blasenpflaster', 'Sonnencreme', 'Mückenschutz', 'Taschenmesser'],
      'Fahrrad': ['Helm', 'Fahrradschloss', 'Ersatzschlauch', 'Luftpumpe', 'Flickzeug', 'Licht vorn und hinten']
    }
  }
];

/** The words of the food day, its meals and its nutrients. German first, English second. */
export const foodDay = {
  yesterday: ['Gestern', 'Yesterday'],
  foods: ['Lebensmittel', 'foods'],
  oneFood: ['Lebensmittel', 'food'],
  changed: ['Geändert', 'Changed'],
  // The dock and the date.
  enter: ['Eintragen', 'Add food'],
  dayBefore: ['Vorheriger Tag', 'Previous day'],
  dayAfter: ['Nächster Tag', 'Next day'],
  toToday: ['Zurück zu heute', 'Back to today'],
  // The ring.
  eaten: ['gegessen', 'eaten'],
  energyFrom: ['Energie aus', 'Energy from'],
  // A meal entered again; {day} is one of the two words below or a weekday.
  onToday: ['heute', 'today'],
  onYesterday: ['gestern', 'yesterday'],
  likeDay: ['Wie {day}', 'Like {day}'],
  takeFrom: ['Von {day} dazunehmen', 'Add from {day}'],
  mealAdded: ['{meal} eingetragen', '{meal} added'],
  // Seven days at a glance: the average of the days with entries, or the day that was tapped.
  sevenDays: ['Letzte 7 Tage', 'Last 7 days'],
  sevenBefore: ['Frühere 7 Tage', 'Earlier 7 days'],
  sevenAfter: ['Spätere 7 Tage', 'Later 7 days'],
  perDay: ['pro Tag', 'a day'],
  dayWith: ['1 Tag mit Einträgen', '1 day with entries'],
  daysWith: ['{n} Tage mit Einträgen', '{n} days with entries'],
  // Only today holds something; and none of the seven days does.
  noFullDay: ['Noch kein ganzer Tag eingetragen', 'No full day logged yet'],
  noneInSeven: ['Keine Einträge in diesen 7 Tagen', 'No entries in these 7 days'],
  noEntries: ['keine Einträge', 'no entries'],
  goalOf: ['Ziel', 'Goal'],
  openDay: ['Tag öffnen', 'Open day'],
  // The comparison with the weight, before its first confirmed day.
  confirmHow: [
    'Einen Tag bestätigst du unter seinen Mahlzeiten mit «Tag vollständig erfasst».',
    'Confirm a day beneath its meals with “Day fully logged”.',
  ],
  // Where a macro comes from, and what it is made of.
  allSources: ['Alle {count}', 'All {count}'],
  ofWhich: ['Davon', 'Of which'],
  knownOf: ['{known} von {all} Zutaten', '{known} of {all} ingredients'],
  atLeast: [
    '≥ heisst mindestens. Nicht zu jeder Zutat sind alle Werte bekannt.',
    '≥ means at least. Not every value is known for every ingredient.',
  ],
  // What a day needs of a vitamin, for whom.
  needM: ['Tagesbedarf für Männer, 25–64 Jahre (BLV, Juni 2022).', 'Daily needs for men, ages 25–64 (FSVO, June 2022).'],
  needF: [
    'Tagesbedarf für Frauen, 25–64 Jahre, ausser Schwangerschaft und Stillzeit (BLV, Juni 2022).',
    'Daily needs for women, ages 25–64, except pregnancy and nursing (FSVO, June 2022).',
  ],
  changeNeed: ['Vergleich ändern', 'Change comparison'],
  compareNeed: ['Mit dem Tagesbedarf vergleichen', 'Compare with daily needs'],
} as const;

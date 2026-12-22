/** The words of the search. German first, English second. */
export const foodSearch = {
  foodHint: ['Suchen, z. B. 2 Eier', 'Search, e.g. 2 eggs'],
  searchFavorites: ['Favoriten durchsuchen', 'Search favorites'],
  clearSearch: ['Eingabe löschen', 'Clear text'],
  // The empty search.
  often_breakfast: ['Oft zum Frühstück', 'Often at breakfast'],
  often_lunch: ['Oft zum Mittagessen', 'Often at lunch'],
  often_dinner: ['Oft zum Abendessen', 'Often at dinner'],
  often_snacks: ['Oft als Snack', 'Often as a snack'],
  starters: ['Häufige Lebensmittel', 'Common foods'],
  showAll: ['Alle anzeigen', 'Show all'],
  showMore: ['Weitere anzeigen', 'Show more'],
  ownFood: ['Eigenes Lebensmittel anlegen', 'Create your own food'],
  noFavorites: ['Noch keine Favoriten', 'No favorites yet'],
  noFavoritesHow: ['Öffne ein Lebensmittel und tippe auf das Herz.', 'Open a food and tap the heart.'],
  findFood: ['Lebensmittel suchen', 'Search for foods'],
  searchAll: ['In allen Lebensmitteln suchen', 'Search all foods'],
  // Above rows that are not simply what was typed.
  note_similar: ['Ähnlich zu «{q}»', 'Similar to “{q}”'],
  note_meant: ['Meintest du «{q}»?', 'Did you mean “{q}”?'],
  note_part: ['Treffer für «{q}»', 'Results for “{q}”'],
  // Read out to whoever does not see the list.
  oneHit: ['1 Treffer', '1 result'],
  hits: ['{n} Treffer', '{n} results'],
  // Where the device has no answer.
  searchOnline: ['«{q}» online suchen', 'Search online for “{q}”'],
  onlineSends: [
    'Open Food Facts erhält diesen Text und deine Verbindungsdaten.',
    'Open Food Facts receives this text and your connection data.',
  ],
  online_loading: ['Open Food Facts wird durchsucht …', 'Searching Open Food Facts …'],
  online_offline: ['Nicht erreichbar. Tippe für einen neuen Versuch.', 'Not available. Tap to try again.'],
  online_limited: ['Zu viele Anfragen. Versuch es in einer Minute wieder.', 'Too many requests. Try again in a minute.'],
  online_nothing: ['Auch bei Open Food Facts kein Treffer.', 'No match at Open Food Facts either.'],
  fromOnline: ['Aus Open Food Facts', 'From Open Food Facts'],
  autoOnline: ['Ohne Treffer automatisch online suchen', 'Search online when nothing is found'],
  autoOnlineSends: [
    'Open Food Facts erhält dann deinen Suchtext und deine Verbindungsdaten.',
    'Open Food Facts then receives your search text and connection data.',
  ],
  enterOwn: ['«{q}» selbst eintragen', 'Enter “{q}” yourself'],
  // «Brot mit Butter»: the first row of every part, with one tap.
  together: ['Alles zusammen', 'All together'],
  // A row and its plus.
  chooseAmount: ['Menge wählen', 'Choose an amount'],
} as const;

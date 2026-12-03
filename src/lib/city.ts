// One spelling per city. Meetup returns the same place in several forms (Alacant/Alicante, València/Valencia,
// MADRID/madrid, Bilbo/Bilbao), which would split filters and counts. Pure, so the backend and the site share it.
// Municipalities of a group's metropolitan area are listed under the group's city (Burjassot is Valencia).

const CANONICAL_CITIES = ['Alicante', 'Bilbao', 'Madrid', 'Palma de Mallorca', 'Valencia'];

/** Lower case without accents, to compare spellings. */
const fold = (value: string): string => value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLocaleLowerCase().trim();

const ALIASES: Record<string, string> = {
  ...Object.fromEntries(CANONICAL_CITIES.map((city) => [fold(city), city])),
  alacant: 'Alicante',
  bilbo: 'Bilbao',
  palma: 'Palma de Mallorca',
  burjassot: 'Valencia',
  inca: 'Palma de Mallorca',
  'las palmas de gran canaria': 'Las Palmas',
};

export const canonicalCity = (city: string): string => ALIASES[fold(city)] ?? city.trim();

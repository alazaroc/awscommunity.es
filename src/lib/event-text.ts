import type { CommunityEvent } from './types';

const RECENT_DAYS = 7;
const DAY_MS = 86_400_000;
const EXCERPT_LENGTH = 180;
// Meetup's short feed cuts descriptions around 155 characters. A text in this
// range without closing punctuation is assumed to end mid-word. Longer texts
// are complete descriptions and are only trimmed to the excerpt length.
const SOURCE_TRUNCATION_MIN = 140;
const SOURCE_TRUNCATION_MAX = 160;
const TERMINAL_PUNCTUATION = /[.!?…:)»"”]$|\p{Extended_Pictographic}$/u;

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

const decodeEntities = (text: string) =>
  text.replace(/&(#\d+|#x[\da-f]+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === '#') {
      const point = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isInteger(point) && point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : match;
    }
    return ENTITIES[code.toLowerCase()] ?? match;
  });

/** Meetup Markdown/HTML to plain single-paragraph text. Never adds content. */
export function plainText(source: string): string {
  return decodeEntities(
    source
      .replace(/<[^>]*>/g, ' ')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/<?https?:\/\/[^\s)>]+>?/g, ' ')
      .replace(/^\s{0,3}#{1,6}\s+/gm, '')
      .replace(/^\s*>\s?/gm, '')
      .replace(/(^|\s)[-*+]\s+(?=\S)/g, '$1')
      .replace(/`+/g, '')
      .replace(/\*+/g, '')
      .replace(/(^|\s)_+|_+(?=\s|$)/g, '$1'),
  )
    .replace(/\s+/g, ' ')
    .trim();
}

/** Short readable excerpt that ends on a whole word. */
export function eventExcerpt(description: string | undefined, maxLength = EXCERPT_LENGTH): string | undefined {
  if (!description) return undefined;
  const text = plainText(description);
  if (!text) return undefined;
  const cutBySource = description.length >= SOURCE_TRUNCATION_MIN && description.length <= SOURCE_TRUNCATION_MAX && !TERMINAL_PUNCTUATION.test(text);
  if (text.length <= maxLength && !cutBySource) return text;

  // Cut at a space so no word is split. When the source itself cut the text, its
  // last word may be partial, so that word is dropped too.
  const boundary = text.length > maxLength ? text.lastIndexOf(' ', maxLength) : text.lastIndexOf(' ');
  const trimmed = (boundary > 0 ? text.slice(0, boundary) : '').replace(/[\s,;:.\-–—(]+$/u, '');
  return trimmed ? `${trimmed}…` : undefined;
}

/** True only when the pipeline first saw the event within the last week. */
export function isRecentlyAdded(event: Pick<CommunityEvent, 'firstSeen'>, now: Date = new Date()): boolean {
  const firstSeen = new Date(event.firstSeen).getTime();
  if (Number.isNaN(firstSeen)) return false;
  const age = now.getTime() - firstSeen;
  return age >= 0 && age <= RECENT_DAYS * DAY_MS;
}

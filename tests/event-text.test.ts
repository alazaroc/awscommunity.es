import { describe, expect, it } from 'vitest';
import { eventExcerpt, isRecentlyAdded, plainText } from '../src/lib/event-text';

describe('plainText', () => {
  it('removes Markdown, HTML and entities without touching the words', () => {
    const raw = '## ¡Hola! **Agents &amp; Dragons** con [Beatriz](https://x.es/b) <br> * punto <b>uno</b> https://x.es/y';
    expect(plainText(raw)).toBe('¡Hola! Agents & Dragons con Beatriz punto uno');
  });

  it('drops unbalanced emphasis markers left by truncated text', () => {
    expect(plainText('**AWS User Group * **Evento antes del re:Cap')).toBe('AWS User Group Evento antes del re:Cap');
  });

  it('keeps underscores inside identifiers', () => {
    expect(plainText('usa my_bucket_name hoy')).toBe('usa my_bucket_name hoy');
  });
});

describe('eventExcerpt', () => {
  it('returns short complete text unchanged', () => {
    expect(eventExcerpt('Una charla corta.')).toBe('Una charla corta.');
  });

  it('cuts long text at a word boundary and adds an ellipsis', () => {
    const excerpt = eventExcerpt('palabra '.repeat(60), 50)!;
    expect(excerpt.endsWith('palabra…')).toBe(true);
    expect(excerpt.length).toBeLessThanOrEqual(51);
  });

  it('drops the partial last word of source-truncated descriptions', () => {
    const source = `${'Hablaremos de arquitectura y de costes en AWS con mucha práctica real '.repeat(2)}Comunid`;
    const excerpt = eventExcerpt(source)!;
    expect(source.length).toBeGreaterThanOrEqual(140);
    expect(excerpt.endsWith('real…')).toBe(true);
  });

  it('returns undefined when nothing readable remains', () => {
    expect(eventExcerpt('**  **')).toBeUndefined();
    expect(eventExcerpt(undefined)).toBeUndefined();
  });
});

describe('isRecentlyAdded', () => {
  const now = new Date('2026-11-22T12:00:00Z');
  it('is true only within the last 7 days', () => {
    expect(isRecentlyAdded({ firstSeen: '2026-11-20T00:00:00Z' }, now)).toBe(true);
    expect(isRecentlyAdded({ firstSeen: '2026-11-10T00:00:00Z' }, now)).toBe(false);
  });
  it('is false for invalid or future dates', () => {
    expect(isRecentlyAdded({ firstSeen: 'nope' }, now)).toBe(false);
    expect(isRecentlyAdded({ firstSeen: '2026-12-01T00:00:00Z' }, now)).toBe(false);
  });
});

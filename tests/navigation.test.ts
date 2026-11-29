import { describe, expect, it } from 'vitest';
import { userGroups } from '../config/user-groups';
import { isCurrentPath, navLinks } from '../src/lib/nav';
import { mapGroupHref } from '../src/lib/map';

const current = (locale: 'es' | 'en', path: string) => navLinks(locale, path).filter((link) => link.current).map((link) => link.href);

describe('header navigation', () => {
  it('puts Home first, localized, in both languages', () => {
    expect(navLinks('es', '/')[0]).toMatchObject({ href: '/', label: 'Inicio' });
    expect(navLinks('en', '/en/')[0]).toMatchObject({ href: '/en/', label: 'Home' });
  });

  it('marks Home as the current page only on the home page', () => {
    expect(current('es', '/')).toEqual(['/']);
    expect(current('en', '/en/')).toEqual(['/en/']);
    expect(current('es', '/events/')).toEqual(['/events']);
    expect(current('en', '/en/user-groups/madrid/')).toEqual(['/en/user-groups']);
    expect(current('es', '/about/')).toEqual([]);
  });

  it('does not confuse the Spanish home with English pages', () => {
    expect(isCurrentPath('/en/events', '/', true)).toBe(false);
    expect(isCurrentPath('/en/', '/en/', true)).toBe(true);
  });
});

describe('map group page URL', () => {
  it('sends the interactive map to each group page, in both languages', () => {
    for (const group of userGroups) {
      expect(mapGroupHref('es', group.id, true)).toBe(`/user-groups/${group.id}`);
      expect(mapGroupHref('en', group.id, true)).toBe(`/en/user-groups/${group.id}`);
    }
  });

  it('keeps the plain map pointing at the directory card', () => {
    expect(mapGroupHref('en', 'madrid', false)).toBe('/en/user-groups#madrid');
  });
});

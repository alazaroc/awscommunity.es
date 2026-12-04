import { localizedPath, t, type Locale } from './i18n';

export interface NavLink {
  href: string;
  label: string;
  current: boolean;
}

const stripSlash = (path: string) => (path.length > 1 ? path.replace(/\/+$/, '') : path);

/** Home matches only itself; every other link also matches its sub-pages (e.g. a group page). */
export function isCurrentPath(currentPath: string, href: string, exact = false): boolean {
  const current = stripSlash(currentPath);
  const target = stripSlash(href);
  return current === target || (!exact && current.startsWith(`${target}/`));
}

export function navLinks(locale: Locale, currentPath: string): NavLink[] {
  // `path` decides which link is current; `href` is where it goes (User Groups lives on the home page).
  const entries: Array<{ path: string; href?: string; label: string; exact: boolean }> = [
    { path: '/', label: t(locale, 'navHome'), exact: true },
    { path: '/user-groups', href: '/#home-groups', label: t(locale, 'navGroups'), exact: false },
    { path: '/events', label: t(locale, 'navEvents'), exact: false },
    { path: '/#home-community-day', label: t(locale, 'navCommunityDay'), exact: false },
  ];
  const onHome = isCurrentPath(currentPath, localizedPath(locale, '/'), true);
  return entries.map(({ path, href: target = path, label, exact }) => {
    const current = isCurrentPath(currentPath, localizedPath(locale, path), exact);
    // On the home page a section link is hash-only: it keeps the current query (for example ?theme=)
    // and scrolls in place. A full path would be a different URL and reload the page.
    const hash = target.includes('#') ? target.slice(target.indexOf('#')) : '';
    const href = onHome && hash ? hash : localizedPath(locale, target);
    return { href, label, current };
  });
}

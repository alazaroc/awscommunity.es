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
  const entries = [
    { path: '/', label: t(locale, 'navHome'), exact: true },
    { path: '/events', label: t(locale, 'navEvents'), exact: false },
    { path: '/user-groups', label: t(locale, 'navGroups'), exact: false },
    { path: '/community-day', label: t(locale, 'navCommunityDay'), exact: false },
  ];
  return entries.map(({ path, label, exact }) => {
    const href = localizedPath(locale, path);
    return { href, label, current: isCurrentPath(currentPath, href, exact) };
  });
}

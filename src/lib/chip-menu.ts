// Client-side behaviour shared by the header chips (theme and language): a button that
// opens a role="menu" of menuitemradio entries, with full keyboard support. Opening one
// header menu closes the others through the CHIP_MENU_OPEN_EVENT broadcast.

export const CHIP_MENU_OPEN_EVENT = 'chipmenu:open';

export interface ChipMenu {
  items: HTMLElement[];
  isOpen(): boolean;
  open(focusIndex: number | 'checked'): void;
  close(returnFocus: boolean): void;
}

/** Tell every chip menu and the mobile menu that something else took the floor. */
export function announceHeaderMenuOpen(source: Element | null): void {
  document.dispatchEvent(new CustomEvent(CHIP_MENU_OPEN_EVENT, { detail: source }));
}

export function setupChipMenu(root: HTMLElement, onBeforeOpen: () => void = () => {}): ChipMenu {
  const button = root.querySelector<HTMLButtonElement>('[data-chip-button]')!;
  const menu = root.querySelector<HTMLElement>('[data-chip-menu]')!;
  const items = Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitemradio"]'));

  const isOpen = () => !menu.hidden;
  const close = (returnFocus: boolean) => {
    if (!isOpen()) return;
    menu.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    if (returnFocus) button.focus();
  };
  const open = (focusIndex: number | 'checked') => {
    announceHeaderMenuOpen(root);
    onBeforeOpen();
    menu.hidden = false;
    button.setAttribute('aria-expanded', 'true');
    const target = focusIndex === 'checked' ? items.findIndex((item) => item.getAttribute('aria-checked') === 'true') : focusIndex;
    items[Math.max(0, target)].focus();
  };

  button.addEventListener('click', () => (isOpen() ? close(false) : open('checked')));
  button.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') { event.preventDefault(); open(0); }
    if (event.key === 'ArrowUp') { event.preventDefault(); open(items.length - 1); }
  });
  menu.addEventListener('keydown', (event) => {
    const index = items.indexOf(document.activeElement as HTMLElement);
    const move = (next: number) => { event.preventDefault(); items[(next + items.length) % items.length].focus(); };
    if (event.key === 'ArrowDown') move(index + 1);
    else if (event.key === 'ArrowUp') move(index - 1);
    else if (event.key === 'Home') move(0);
    else if (event.key === 'End') move(items.length - 1);
    else if (event.key === 'Escape') { event.preventDefault(); close(true); }
    else if (event.key === 'Tab') close(false);
    else if (event.key === ' ' && (event.target as HTMLElement).tagName === 'A') { event.preventDefault(); (event.target as HTMLElement).click(); }
  });
  document.addEventListener('click', (event) => { if (!root.contains(event.target as Node)) close(false); });
  document.addEventListener(CHIP_MENU_OPEN_EVENT, (event) => { if ((event as CustomEvent).detail !== root) close(false); });

  return { items, isOpen, open, close };
}

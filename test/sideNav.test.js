import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SideNav } from '../src/components/sidenav/sidenav.js';

describe('SideNav', () => {
  let nav, button, scrim, sideNav, media;
  const make = (options) => {
    sideNav = new SideNav(button, { nav, ...options });
    scrim = document.querySelector('.wb-sidenav-scrim');
  };
  const resize = (narrow) => {
    media.matches = narrow;
    media.dispatchEvent(new Event('change'));
  };

  beforeEach(() => {
    localStorage.clear();
    media = Object.assign(new EventTarget(), { matches: false });
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => media),
    );
    document.body.innerHTML = `<button id="toggle"></button>
      <div class="wb-sidenav-layout">
        <nav class="wb-sidenav" id="pages"><a href="#a">A</a><a href="#b" aria-current="page">B</a></nav>
        <main class="wb-sidenav-content"><button id="inside">Page</button></main>
      </div>`;
    nav = document.getElementById('pages');
    button = document.getElementById('toggle');
  });
  afterEach(() => {
    sideNav?.destroy();
    vi.unstubAllGlobals();
  });

  it('folds away on wide screens, and remembers it', () => {
    const onChange = vi.fn();
    make({ storageKey: 'nav', onChange });
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(button.getAttribute('aria-controls')).toBe('pages');
    expect(onChange).not.toHaveBeenCalled();
    button.click();
    expect(nav.hasAttribute('data-collapsed')).toBe(true);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(onChange).toHaveBeenCalledWith(true);
    sideNav.destroy();
    make({ storageKey: 'nav' });
    expect(nav.hasAttribute('data-collapsed')).toBe(true);
  });

  it('stays open when a link is followed on wide screens', () => {
    make();
    nav.querySelector('a').click();
    expect(nav.hasAttribute('data-collapsed')).toBe(false);
  });

  it('starts closed on narrow screens, and opens on the current page', () => {
    media.matches = true;
    make();
    expect(nav.hasAttribute('data-collapsed')).toBe(true);
    button.click();
    expect(nav.hasAttribute('data-collapsed')).toBe(false);
    expect(scrim.hidden).toBe(false);
    expect(document.activeElement.textContent).toBe('B');
  });

  it.each([
    ['a link', () => nav.querySelector('a').click()],
    ['a tap outside', () => scrim.click()],
    [
      'Escape',
      () =>
        document.activeElement.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
        ),
    ],
  ])('closes on %s, and gives focus back', (_, close) => {
    media.matches = true;
    make();
    button.click();
    close();
    expect(nav.hasAttribute('data-collapsed')).toBe(true);
    expect(scrim.hidden).toBe(true);
    expect(document.activeElement).toBe(button);
  });

  it('closes when focus moves on to the page, and leaves it there', () => {
    media.matches = true;
    make();
    button.click();
    const inside = document.getElementById('inside');
    inside.focus();
    expect(nav.hasAttribute('data-collapsed')).toBe(true);
    expect(document.activeElement).toBe(inside);
  });

  it('keeps the wide-screen choice through a narrow spell', () => {
    make({ storageKey: 'nav' });
    resize(true);
    expect(nav.hasAttribute('data-overlay')).toBe(true);
    expect(nav.hasAttribute('data-collapsed')).toBe(true);
    button.click();
    button.click();
    resize(false);
    expect(nav.hasAttribute('data-overlay')).toBe(false);
    expect(nav.hasAttribute('data-collapsed')).toBe(false);
    expect(localStorage.getItem('nav')).toBe(null);
  });

  it('stops listening after destroy', () => {
    make();
    sideNav.destroy();
    button.click();
    expect(nav.hasAttribute('data-collapsed')).toBe(false);
    expect(document.querySelector('.wb-sidenav-scrim')).toBe(null);
  });
});

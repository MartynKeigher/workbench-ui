// Shows and hides a side navigation. On wide screens it folds away and remembers it.
// On narrow ones it opens over the page, and closes on a link, Escape or a tap outside.
// With .wb-sidenav-row, which is a row on narrow screens, pass overlayQuery: 'not all'.

export class SideNav {
  /**
   * @param {HTMLButtonElement} button
   * @param {Object} options
   * @param {HTMLElement} options.nav - The .wb-sidenav, inside a .wb-sidenav-layout
   * @param {boolean} [options.collapsed] - Initial state on wide screens if nothing is saved. Default false.
   * @param {string} [options.storageKey] - localStorage key for the wide-screen state
   * @param {string} [options.overlayQuery] - When to open over the page. Default '(max-width: 760px)'.
   * @param {(collapsed: boolean) => void} [options.onChange]
   */
  constructor(
    button,
    {
      nav,
      collapsed = false,
      storageKey,
      overlayQuery = '(max-width: 760px)',
      onChange = () => {},
    },
  ) {
    this.button = button;
    this.nav = nav;
    this.onChange = onChange;
    if (nav.id) button.setAttribute('aria-controls', nav.id);

    this.scrim = document.createElement('div');
    this.scrim.className = 'wb-sidenav-scrim';
    this.scrim.hidden = true;
    nav.after(this.scrim);

    let saved = null;
    try {
      if (storageKey) saved = localStorage.getItem(storageKey);
    } catch {
      // storage unavailable
    }
    this.wideCollapsed = saved === null ? collapsed : saved === 'true';

    this.listeners = new AbortController();
    const { signal } = this.listeners;
    button.addEventListener(
      'click',
      () => {
        this.set(!this.collapsed);
        if (this.overlay) {
          if (!this.collapsed) this.focusCurrent();
          return;
        }
        this.wideCollapsed = this.collapsed;
        try {
          if (storageKey) localStorage.setItem(storageKey, String(this.collapsed));
        } catch {
          // storage unavailable
        }
      },
      { signal },
    );
    this.scrim.addEventListener('click', () => this.close(), { signal });
    nav.addEventListener('click', (event) => event.target.closest('a') && this.close(), { signal });
    nav.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Escape' || !this.overlay) return;
        event.stopPropagation();
        this.close();
      },
      { signal },
    );
    // Tabbing out of the panel closes it, so focus is never hidden behind it
    nav.addEventListener(
      'focusout',
      ({ relatedTarget: to }) => {
        if (this.overlay && to && to !== button && !nav.contains(to)) this.set(true);
      },
      { signal },
    );

    this.media = window.matchMedia(overlayQuery);
    this.media.addEventListener('change', () => this.fit(), { signal });
    this.fit();
  }

  /** Switch between folding and opening over the page */
  fit() {
    this.overlay = this.media.matches;
    this.nav.toggleAttribute('data-overlay', this.overlay);
    this.set(this.overlay || this.wideCollapsed);
  }

  /** @param {boolean} collapsed */
  set(collapsed) {
    const changed = this.collapsed !== undefined && this.collapsed !== collapsed;
    this.collapsed = collapsed;
    this.button.setAttribute('aria-expanded', String(!collapsed));
    this.nav.toggleAttribute('data-collapsed', collapsed);
    this.scrim.hidden = collapsed || !this.overlay;
    if (changed) this.onChange(collapsed);
  }

  /** Close the panel and give focus back to the button. Does nothing on wide screens. */
  close() {
    if (!this.overlay || this.collapsed) return;
    this.button.focus();
    this.set(true);
  }

  focusCurrent() {
    const current = this.nav.querySelector('[aria-current]:not([aria-current="false"])');
    (current ?? this.nav.querySelector('a, button'))?.focus();
  }

  destroy() {
    this.listeners.abort();
    this.scrim.remove();
    this.nav.removeAttribute('data-overlay');
  }
}

import { SideNav } from '../../src/index.js';

new SideNav(document.getElementById('sideNavToggle'), {
  nav: document.getElementById('sideNavPages'),
});

new SideNav(document.getElementById('railToggle'), {
  nav: document.getElementById('railPanel'),
  overlayQuery: 'not all',
});

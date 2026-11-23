(() => {
  'use strict';
  const header = document.querySelector('[data-cbh]');
  if (!header) return;
  const mobile = matchMedia('(max-width: 767.98px)');
  const burger = header.querySelector('.cbh-burger');
  const navigation = header.querySelector('.cbh-navigation');
  const triggers = [...header.querySelectorAll('[data-toggle]')];
  const panelFor = button => document.getElementById(button.dataset.toggle);
  let hoverTimer;
  function closePanels() {
    triggers.forEach(button => {
      button.setAttribute('aria-expanded', 'false');
      panelFor(button).hidden = true;
    });
  }
  function togglePanel(button, open) {
    closePanels();
    button.setAttribute('aria-expanded', String(open));
    panelFor(button).hidden = !open;
  }
  function setDrawer(open, restoreFocus = false) {
    clearTimeout(hoverTimer);
    closePanels();
    header.toggleAttribute('data-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    document.documentElement.classList.toggle('cbh-scroll-lock', open);
    navigation.inert = mobile.matches && !open;
    document.querySelector('main').inert = mobile.matches && open;
    if (restoreFocus) burger.focus();
  }
  triggers.forEach(button => {
    button.setAttribute('aria-controls', button.dataset.toggle);
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', () => togglePanel(button, button.getAttribute('aria-expanded') !== 'true'));
    const item = button.closest('.cbh-item');
    item.addEventListener('pointerenter', event => {
      if (mobile.matches || event.pointerType !== 'mouse') return;
      clearTimeout(hoverTimer);
      togglePanel(button, true);
    });
    item.addEventListener('pointerleave', event => {
      if (mobile.matches || event.pointerType !== 'mouse') return;
      hoverTimer = setTimeout(() => {
        if (!item.contains(document.activeElement)) closePanels();
      }, 160);
    });
  });
  burger.addEventListener('click', () => setDrawer(!header.hasAttribute('data-open')));
  document.addEventListener('pointerdown', event => {
    if (!header.contains(event.target)) { closePanels(); if (header.hasAttribute('data-open')) setDrawer(false); }
  });
  document.addEventListener('focusin', event => {
    if (!header.contains(event.target)) closePanels();
    else triggers.forEach(button => {
      if (!button.closest('.cbh-item').contains(event.target)) {
        button.setAttribute('aria-expanded', 'false');
        panelFor(button).hidden = true;
      }
    });
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      const active = triggers.find(button => button.getAttribute('aria-expanded') === 'true');
      if (active) { event.preventDefault(); closePanels(); active.focus(); }
      else if (header.hasAttribute('data-open')) { event.preventDefault(); setDrawer(false, true); }
    }
    if (event.key === 'Tab' && mobile.matches && header.hasAttribute('data-open')) {
      const focusable = [...header.querySelectorAll('a[href],button')].filter(el => el.getClientRects().length && !el.closest('[inert]'));
      const first = focusable[0], last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  header.addEventListener('click', event => { if (event.target.closest('a[href]')) setDrawer(false); });
  mobile.addEventListener('change', () => setDrawer(false));
  const primary = header.querySelector('.cbh-primary');
  const layoutObserver = new ResizeObserver(() => {
    const bounds = header.getBoundingClientRect();
    document.documentElement.style.setProperty('--cbh-height', `${bounds.height}px`);
    if (!mobile.matches) {
      header.style.setProperty('--cbh-menu-inset', `${primary.getBoundingClientRect().left - bounds.left}px`);
    }
  });
  layoutObserver.observe(header);
  layoutObserver.observe(primary);
  setDrawer(false);
})();

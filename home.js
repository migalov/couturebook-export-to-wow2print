(() => {
  'use strict';
  const root = document.querySelector('.cb-home');
  if (!root) return;
  const tabs = [...root.querySelectorAll('[data-tab]')];
  const panel = root.querySelector('#event-products');
  const occasionGroups = [...root.querySelectorAll('[data-occasion-group]')];
  const selections = [...panel.querySelectorAll('[data-selection-group]')];
  let current = 0;
  function chooseOccasion(index) {
    const group = occasionGroups[current];
    group.querySelectorAll('[data-occasion-choice]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.occasionChoice) === index)));
    selections.forEach(selection => {
      selection.hidden = Number(selection.dataset.selectionGroup) !== current || Number(selection.dataset.selectionOccasion) !== index;
    });
    const occasion = group.querySelector('[aria-pressed="true"]');
    root.querySelector('#selection-status').textContent = `Подборка: ${tabs[current].textContent.trim()}, ${occasion.textContent}`;
  }
  function selectTab(index, occasion = 0) {
    current = index;
    tabs.forEach((tab, i) => { tab.setAttribute('aria-selected', String(i === index)); tab.tabIndex = i === index ? 0 : -1; });
    // Keep the selected tab visible inside its own scrolling row.
    const tabRow = root.querySelector('.hm-tabs');
    const tabRect = tabs[index].getBoundingClientRect();
    const rowRect = tabRow.getBoundingClientRect();
    if (tabRect.left < rowRect.left) tabRow.scrollLeft += tabRect.left - rowRect.left;
    else if (tabRect.right > rowRect.right) tabRow.scrollLeft += tabRect.right - rowRect.right;
    panel.setAttribute('aria-labelledby', tabs[index].id);
    occasionGroups.forEach((group, i) => { group.hidden = i !== index; });
    occasionGroups[index].scrollLeft = 0;
    chooseOccasion(occasion);
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(index));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next === undefined) return;
      event.preventDefault(); selectTab(next); tabs[next].focus();
    });
  });
  occasionGroups.forEach(group => group.addEventListener('click', event => {
    const button = event.target.closest('[data-occasion-choice]');
    if (button) chooseOccasion(Number(button.dataset.occasionChoice));
  }));
  root.querySelectorAll('[data-event]').forEach(link => link.addEventListener('click', () => {
    selectTab(Number(link.dataset.event), Number(link.dataset.occasion));
  }));
  // Same native scroll/snap and pagination behavior as the New Year event cards.
  const eventTrack = root.querySelector('.ny-events-grid');
  const eventCards = [...eventTrack.children];
  const eventPagination = root.querySelector('.hm-events-module .ny-carousel-pagination');
  const eventButtons = [...eventPagination.querySelectorAll('button')];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 767px)');
  const offset = card => card.getBoundingClientRect().left - eventCards[0].getBoundingClientRect().left;
  function updateEventCard() {
    if (!mobile.matches) return;
    const active = eventCards.reduce((nearest,card) => Math.abs(offset(card)-eventTrack.scrollLeft)<Math.abs(offset(nearest)-eventTrack.scrollLeft)?card:nearest);
    eventCards.forEach((card,index) => {
      card.classList.toggle('is-active',card===active);
      if(card===active)eventButtons[index].setAttribute('aria-current','true');
      else eventButtons[index].removeAttribute('aria-current');
    });
  }
  eventButtons.forEach((button,index)=>button.addEventListener('click',()=>eventTrack.scrollTo({left:offset(eventCards[index]),behavior:reducedMotion.matches?'instant':'smooth'})));
  eventTrack.addEventListener('scroll',updateEventCard,{passive:true});
  mobile.addEventListener('change',updateEventCard);
  new ResizeObserver(updateEventCard).observe(eventTrack);
  updateEventCard();
  const form = root.querySelector('#home-subscribe');
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!form.reportValidity() || form.dataset.pending === 'true') return;
    const button = form.querySelector('button');
    const email = form.elements.email;
    const status = form.querySelector('[role="status"]');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    form.dataset.pending = 'true'; button.disabled = true; email.readOnly = true; form.setAttribute('aria-busy','true');
    status.textContent = 'Отправляем заявку на подписку…';
    try {
      const response = await fetch(form.action, {method:'POST',body:new FormData(form),signal:controller.signal});
      if (!response.ok) throw new Error('Request failed');
      status.textContent = 'Спасибо за подписку! Проверьте почту, чтобы подтвердить подписку.';
      form.reset();
    } catch {
      status.textContent = 'Не удалось отправить заявку. Попробуйте еще раз.';
    } finally {
      clearTimeout(timeout); button.disabled = false; email.readOnly = false; form.dataset.pending = 'false'; form.removeAttribute('aria-busy');
    }
  });
})();

/* Fit the first screen to the viewport below the actual site header. */
(() => {
 'use strict';
 const hero=document.querySelector('.cb-collection-hero');
 if(!hero) return;
 const header=document.querySelector('[data-cbh],header.cbh');
 let frame=0;
 function update() {
  frame=0;
  // The actual layout offset already accounts for the preheader and either
  // an overlaid or a reserved header; do not subtract the header twice.
  const top=Math.max(0,hero.getBoundingClientRect().top+window.scrollY);
  const viewport=window.visualViewport?.height||window.innerHeight;
  hero.style.setProperty('--cb-collection-hero-height',Math.max(1,Math.floor(viewport-top))+'px');
 }
 function schedule() { if(!frame)frame=requestAnimationFrame(update); }
 if(header)new ResizeObserver(schedule).observe(header);
 window.addEventListener('resize',schedule,{passive:true});
 window.visualViewport?.addEventListener('resize',schedule,{passive:true});
 document.fonts.ready.then(schedule);
 update();
})();

/* JSON controls presentation only. Never mutate the CMS catalog DOM. */
(() => {
 'use strict';
 const configNode = document.getElementById('cb-collection-catalog-settings');
 const catalogs = [...document.querySelectorAll('.widget-products')];
 if (!configNode || !catalogs.length) return;
 let config;
 try { config = JSON.parse(configNode.textContent); }
 catch (error) { console.warn('Invalid Status catalog JSON', error); return; }
 const scope = 'body:has(#cb-collection-catalog-settings) .widget-products';
 const quote = value => JSON.stringify(String(value)).replace(/</g, '\\3c ');
 const humanText = value => String(value).replace(/\u0451/g,'е').replace(/\u0401/g,'Е')
  .replace(/(^|[\s(«])(и|а|но|или|не|ни|в|во|на|с|со|к|ко|у|о|об|от|до|за|из|по|для|под|над|без|при|про|через|между|перед|после)[ \t]+(?=\S)/giu,'$1$2\u00a0')
  .replace(/\s+—/g,'\u00a0—').replace(/(?<=\p{L})-(?=\p{L})/gu,'\u2011');
 const productName = text => humanText(text.split(/\s*[|/]\s*/u)[0].replace(/[«»„“”"]/g,'').trim());
 const rules = [];
 if (config.hideFilters !== false) rules.push('body:has(#cb-collection-catalog-settings) .bg-content-site .tags-block,body:has(#cb-collection-catalog-settings) .bg-content-site .row > .col-sm-3{display:none!important;}');
 const bounded = (value, fallback, min, max) => Number.isFinite(Number(value)) ? Math.min(max,Math.max(min,Number(value))) : fallback;
 const grid = (settings, fallback) => {
  const n = settings || {};
  return `${scope} .widget-products__items {grid-template-columns:repeat(${Math.round(bounded(n.columns,fallback,1,6))},minmax(0,1fr));gap:${bounded(n.rowGap,42,0,120)}px ${bounded(n.columnGap,20,0,80)}px;}`;
 };
 rules.push(grid(config.layout?.desktop,4));
 rules.push(`@media(min-width:1600px){${grid(config.layout?.wide,4)}}`);
 rules.push(`@media(max-width:1100px){${grid(config.layout?.tablet,3)}}`);
 rules.push(`@media(max-width:767px){${grid(config.layout?.mobile,2)}}`);
 if (config.hideFilters === false) rules.push('body:has(#cb-collection-catalog-settings) .bg-content-site .row > .col-sm-3,body:has(#cb-collection-catalog-settings) .bg-content-site .tags-block{display:block!important;} @media(min-width:768px){body:has(#cb-collection-catalog-settings) .bg-content-site > .container > .row{grid-template-columns:220px minmax(0,1fr);}}');
 const order = new Map((Array.isArray(config.recommendedOrder) ? config.recommendedOrder : []).map((path,index)=>[path,index]));
 function render() {
  const productRules=[];
  for(const card of catalogs.flatMap(catalog => [...catalog.querySelectorAll('.category-block')])) {
   const title=card.querySelector('.category-title');
   if(!title) continue;
   const path=new URL(title.getAttribute('href'),'https://couturebook.ru/').pathname;
   const selector=`${scope} .category-block:has(.category-title[href=${quote(title.getAttribute('href'))}])`;
   const meta=config.products?.[path];
   productRules.push(`${selector}{order:${order.get(path) ?? 100000};}`);
   if(meta) {
    productRules.push(`${selector} .category-title{font-size:0!important;line-height:0;}`);
    productRules.push(`${selector} .category-title::before{content:${quote(humanText(meta.collectionLabel || config.collectionLabel || ''))};}`);
    productRules.push(`${selector} .category-title::after{content:${quote(productName(meta.shortTitle || title.textContent.trim()))};}`);
    if(meta.description) productRules.push(`${selector} .widget-products__item-image::after{content:${quote(humanText(meta.description))};}`);
   }
   const price=card.querySelector('.price');
   if(price) {
    const amount=Number(price.textContent.replace(/[^\d.,]/g,'').replace(',','.'));
    if(Number.isFinite(amount)&&amount>0) {
     const formatted='от\u00a0'+new Intl.NumberFormat('ru-RU',{maximumFractionDigits:0}).format(amount)+'\u00a0₽';
     productRules.push(`${selector} .product-min-price-container .text-3{font-size:0!important;}${selector} .product-min-price-container .price::after{content:${quote(formatted)};font:400 16px/1.5 var(--font-unique);}@media(max-width:767px){${selector} .product-min-price-container .price::after{font-size:15px;}}`);
    }
   }
  }
  style.textContent=rules.concat(productRules).join('\n');
 }
 const style=document.createElement('style');
 style.id='cb-collection-catalog-presentation';
 document.head.append(style);
 render();
 // Native AJAX can replace cards; the observer only reads its result.
 const observer = new MutationObserver(render);
 catalogs.forEach(catalog => observer.observe(catalog,{childList:true,subtree:true}));
})();

/* The newsletter uses the same endpoint as the homepage. No submissions during QA. */
(() => {
 'use strict';
 const form = document.querySelector('.cb-collection-page [data-ny-form="newsletter"]');
 if (!form) return;
 form.addEventListener('submit', async event => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const button = form.querySelector('button');
  const status = form.querySelector('[data-ny-status]');
  button.disabled = true;
  status.textContent = 'Отправляем заявку…';
  try {
   const response = await fetch(form.action, {method:'POST', body:new FormData(form)});
   if (!response.ok) throw new Error('Request failed');
   status.textContent = 'Спасибо за подписку!';
   form.reset();
  } catch {
   status.textContent = 'Не удалось отправить заявку. Попробуйте позже.';
  } finally { button.disabled = false; }
 });
})();
/* The FOOT occasion selector mirrors the homepage's two-level selection. */
/* Keep the CMS SEO listener's expected button and synchronize its accessible state. */
(() => {
 'use strict';
 const button=document.querySelector('[data-cb-collection-seo]');
 const root=button?.closest('.cb-seo');
 if(!root) return;
 button.addEventListener('click',()=>{
  const expanded=button.getAttribute('aria-expanded')!=='true';
  // The CMS also toggles this class during the same click. Apply the intended
  // state after all click listeners so both CMS and standalone previews agree.
  queueMicrotask(()=>{
   root.classList.toggle('cb-seo---show',expanded);
   button.setAttribute('aria-expanded',String(expanded));
  });
 });
})();

(() => {
 'use strict';
 const root=document.getElementById('cb-collection-selection');
 if(!root) return;
 const tabs=[...root.querySelectorAll('[data-cb-collection-tab]')];
 const groups=[...root.querySelectorAll('[data-cb-collection-occasion-group]')];
 const selections=[...root.querySelectorAll('[data-cb-collection-selection-group]')];
 const panel=root.querySelector('#cb-collection-selection-panel');
 const status=root.querySelector('[role="status"]');
 let current=0;
 function chooseOccasion(index) {
  const choices=[...groups[current].querySelectorAll('[data-cb-collection-occasion-choice]')];
  choices.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
  selections.forEach(selection=>selection.hidden=Number(selection.dataset.cbCollectionSelectionGroup)!==current||Number(selection.dataset.cbCollectionSelectionOccasion)!==index);
  status.textContent=`Подборка: ${tabs[current].textContent.trim()}, ${choices[index].textContent.trim()}`;
 }
 function selectTab(index,occasion=0) {
  current=index;
  tabs.forEach((tab,i)=>{tab.setAttribute('aria-selected',String(i===index));tab.tabIndex=i===index?0:-1});
  groups.forEach((group,i)=>group.hidden=i!==index);
  panel.setAttribute('aria-labelledby',tabs[index].id);
  chooseOccasion(occasion);
  // Reveal controls inside their own horizontal scrollers only.
  const reveal=element=>{const scroller=element.parentElement;const rect=element.getBoundingClientRect();const parent=scroller.getBoundingClientRect();if(rect.left<parent.left)scroller.scrollLeft+=rect.left-parent.left;else if(rect.right>parent.right)scroller.scrollLeft+=rect.right-parent.right;};
  reveal(tabs[index]);reveal(groups[index].querySelector('[aria-pressed="true"]'));
 }
 tabs.forEach((tab,index)=>{
  tab.addEventListener('click',()=>selectTab(index));
  tab.addEventListener('keydown',event=>{
   const next=event.key==='ArrowRight'?(index+1)%tabs.length:event.key==='ArrowLeft'?(index+tabs.length-1)%tabs.length:event.key==='Home'?0:event.key==='End'?tabs.length-1:undefined;
   if(next===undefined)return;event.preventDefault();selectTab(next);tabs[next].focus();
  });
 });
 groups.forEach(group=>group.addEventListener('click',event=>{const button=event.target.closest('[data-cb-collection-occasion-choice]');if(button)chooseOccasion(Number(button.dataset.cbCollectionOccasionChoice));}));
 document.querySelectorAll('#cb-collection-events [data-cb-collection-event]').forEach(link=>link.addEventListener('click',()=>selectTab(Number(link.dataset.cbCollectionEvent),Number(link.dataset.cbCollectionOccasion))));
})();

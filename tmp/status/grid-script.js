/* JSON controls presentation only. Never mutate the CMS catalog DOM. */
(() => {
 'use strict';
 const configNode = document.getElementById('status-catalog-settings');
 const catalog = document.querySelector('.bg-content-site .widget-products');
 if (!configNode || !catalog) return;
 let config;
 try { config = JSON.parse(configNode.textContent); }
 catch (error) { console.warn('Invalid Status catalog JSON', error); return; }
 const scope = 'body:has(#status-catalog-settings) .widget-products';
 const quote = value => JSON.stringify(String(value)).replace(/</g, '\\3c ');
 const humanText = value => String(value).replace(/\u0451/g,'е').replace(/\u0401/g,'Е')
  .replace(/(^|[\s(«])(и|а|но|или|не|ни|в|во|на|с|со|к|ко|у|о|об|от|до|за|из|по|для|под|над|без|при|про|через|между|перед|после)[ \t]+(?=\S)/giu,'$1$2\u00a0')
  .replace(/\s+—/g,'\u00a0—').replace(/(?<=\p{L})-(?=\p{L})/gu,'\u2011');
 const productName = text => humanText(text.replace(/[«»„“”"]/g,'').replace(/[\t \u00a0]+\/[\t \u00a0]+/g,' | '));
 const rules = [];
 const bounded = (value, fallback, min, max) => Number.isFinite(Number(value)) ? Math.min(max,Math.max(min,Number(value))) : fallback;
 const grid = (settings, fallback) => {
  const n = settings || {};
  return `${scope} .widget-products__items {grid-template-columns:repeat(${Math.round(bounded(n.columns,fallback,1,6))},minmax(0,1fr));gap:${bounded(n.rowGap,42,0,120)}px ${bounded(n.columnGap,20,0,80)}px;}`;
 };
 rules.push(grid(config.layout?.desktop,4));
 rules.push(`@media(min-width:1600px){${grid(config.layout?.wide,4)}}`);
 rules.push(`@media(max-width:1100px){${grid(config.layout?.tablet,3)}}`);
 rules.push(`@media(max-width:767px){${grid(config.layout?.mobile,2)}}`);
 if (config.hideFilters === false) rules.push('body:has(#status-catalog-settings) .bg-content-site .row > .col-sm-3,body:has(#status-catalog-settings) .bg-content-site .tags-block{display:block!important;} @media(min-width:768px){body:has(#status-catalog-settings) .bg-content-site > .container > .row{grid-template-columns:220px minmax(0,1fr);}}');
 const order = new Map((Array.isArray(config.recommendedOrder) ? config.recommendedOrder : []).map((path,index)=>[path,index]));
 function render() {
  const productRules=[];
  for(const card of catalog.querySelectorAll('.category-block')) {
   const title=card.querySelector('.category-title');
   if(!title) continue;
   const path=new URL(title.getAttribute('href'),location.href).pathname;
   const selector=`${scope} .category-block:has(.category-title[href=${quote(title.getAttribute('href'))}])`;
   const meta=config.products?.[path];
   productRules.push(`${selector}{order:${order.get(path) ?? 100000};}`);
   if(meta) {
    productRules.push(`${selector} .category-title{font-size:0!important;line-height:0;}`);
    productRules.push(`${selector} .category-title::before{content:${quote(humanText(config.collectionLabel || ''))};}`);
    productRules.push(`${selector} .category-title::after{content:${quote(productName(meta.shortTitle || title.textContent.trim()))};}`);
    if(meta.description) productRules.push(`${selector} .widget-products__item-image::after{content:${quote(humanText(meta.description))};}`);
   }
   const price=card.querySelector('.price');
   if(price) {
    const amount=Number(price.textContent.replace(/[^\d.,]/g,'').replace(',','.'));
    if(Number.isFinite(amount)&&amount>0) {
     const formatted='от\u00a0'+new Intl.NumberFormat('ru-RU',{maximumFractionDigits:0}).format(amount)+'\u00a0₽';
     productRules.push(`${selector} .product-min-price-container .text-3{font-size:0!important;}${selector} .product-min-price-container .text-3::after{content:${quote(formatted)};font:400 16px/1.5 var(--font-unique);}@media(max-width:767px){${selector} .product-min-price-container .text-3::after{font-size:15px;}}`);
    }
   }
  }
  style.textContent=rules.concat(productRules).join('\n');
 }
 const style=document.createElement('style');
 style.id='status-catalog-presentation';
 document.head.append(style);
 render();
 // Native AJAX can replace cards; the observer only reads its result.
 new MutationObserver(render).observe(catalog,{childList:true,subtree:true});
})();


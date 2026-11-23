const fs = require('node:fs');
const {chromium}=require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const page=await browser.newPage();
 const urls=['kollekciya-light','premium-collection','heritage-collection','kollekcii'];
 const result=await Promise.all(urls.map(async slug=>{
  const html=await (await fetch('https://couturebook.ru/'+slug)).text();
  const cards=await page.evaluate(html=>{const doc=new DOMParser().parseFromString(html,'text/html');return [...doc.querySelectorAll('.widget-products__item')].map(n=>({title:n.querySelector('img')?.getAttribute('alt'),src:n.querySelector('img')?.getAttribute('src'),data:n.querySelector('img')?.getAttribute('data-src'),href:n.querySelector('a')?.getAttribute('href'),section:n.closest('.widget-products')?.previousElementSibling?.textContent?.trim().slice(-120)}));},html);
  return {slug,cards};
 }));
 fs.writeFileSync('output/calculator-image-sources.json',JSON.stringify(result,null,2));
 console.log(JSON.stringify(result));
 await browser.close();
})();

const fs=require('node:fs');const assert=require('node:assert/strict');const{chromium}=require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
const inventoryCount=JSON.parse(fs.readFileSync('output/fotoknigi-filter-update/manifest.json','utf8')).cards;
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try {
 const page=await browser.newPage({viewport:{width:1440,height:1100}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const url='file:///C:/Projects/refactoring/couturebook/fotoknigi.html';
 await page.goto(url,{waitUntil:'networkidle'});
 await page.getByRole('button',{name:/я\s+согласен/i}).click({timeout:1500}).catch(()=>{});
 const count=()=>page.locator('.widget-products .category-block').count();
 const checkCount=async expected=>{await page.waitForFunction(n=>document.querySelectorAll('.widget-products .category-block').length===n,expected);assert.equal(await count(),expected);};
 await checkCount(inventoryCount);
 assert.equal(await page.locator('.cb-product-card').count(),0);
 assert.equal(await page.locator('.cb-collection').count(),6);
 assert.equal(await page.locator('.cb-book-collection').count(),inventoryCount-1);
 const retained=await page.evaluate(()=>{const card=document.querySelector('.category-block');card.setAttribute('data-node-proof','original');return card.querySelector('.category-title').href;});
 await page.selectOption('.cb-catalog-sort select','price-asc');
 assert.equal(await page.locator('[data-node-proof="original"]').count(),1);
 assert.equal(await page.locator('[data-node-proof="original"] .category-title').getAttribute('href'),retained);
 const prices=await page.evaluate(()=>[...document.querySelectorAll('.category-block')].sort((a,b)=>a.style.order-b.style.order).map(c=>Number(c.querySelector('.price').textContent.replace(/[^\d.,]/g,'').replace(',','.'))));
 assert.deepEqual(prices,[...prices].sort((a,b)=>a-b));
 await page.selectOption('.cb-catalog-sort select','recommended');
 await page.screenshot({path:'output/fotoknigi-design/desktop-top.png'});
 await page.locator('.cb-collection[data-filter-tag="legkaya-light"]').click();await checkCount(13);
 assert.equal(await page.locator('.cb-book-collection').count(),13);
 await page.locator('.cb-theme-list [data-filter-tag="puteshestviya"]').click();await checkCount(7);
 assert.equal(await page.locator('.cb-selected-filter').count(),2);
 const filteredURL=page.url();
 await page.locator('.cb-filter-reset').click();await checkCount(inventoryCount);
 await page.locator('.cb-collection[data-filter-tag="legkaya-light"]').click();await checkCount(13);
 await page.locator('.cb-collection[data-filter-tag="premium-premium"]').click();await checkCount(7);
 assert.equal(await page.locator('.cb-collection[aria-pressed="true"]').count(),1);
 await page.locator('.cb-filter-reset').click();await checkCount(inventoryCount);
 await page.locator('.cb-filter-dropdown').filter({has:page.locator('[data-proxy-tag="layflat"]')}).locator('summary').click();
 await page.locator('[data-proxy-tag="layflat"]').check();await checkCount(0);
 assert.match(await page.locator('.widget-products').innerText(),/не\s+найдены/);
 await page.locator('.cb-filter-reset').click();await checkCount(inventoryCount);
 await page.goto(filteredURL,{waitUntil:'networkidle'});await checkCount(7);
 assert.equal(await page.locator('.cb-selected-filter').count(),2);
 await page.locator('.cb-filter-reset').click();await checkCount(inventoryCount);
 await page.goBack({waitUntil:'networkidle'});await checkCount(7);
 await page.goto(url,{waitUntil:'networkidle'});
 // New server products missing from JSON retain their native content.
 await page.evaluate(()=>{const c=document.querySelector('.category-block').cloneNode(true);c.querySelectorAll('.cb-book-collection,.cb-book-description,script').forEach(n=>n.remove());delete c.dataset.catalogEnhanced;c.querySelector('.category-title').href='https://couturebook.ru/produkciya/new-unmapped';c.querySelector('.category-title').textContent='Новая книга';document.querySelector('.widget-products__items').append(c);});
 await checkCount(inventoryCount+1);await page.waitForTimeout(100);
 assert.equal(await page.locator('a.category-title[href$="new-unmapped"]').textContent(),'Новая книга');
 await page.goto(url,{waitUntil:'networkidle'});
 await page.locator('[data-cb-cookie] .agree-button').click({timeout:1500}).catch(()=>{});
 const sizes=[];
 for(const width of [1440,1024,768,390,320]){await page.setViewportSize({width,height:900});const size=await page.evaluate(()=>({viewport:innerWidth,width:document.documentElement.scrollWidth,columns:getComputedStyle(document.querySelector('.widget-products__items')).gridTemplateColumns.split(' ').length}));assert.equal(size.width,width,JSON.stringify(size));sizes.push(size);if(width===390){await page.screenshot({path:'output/fotoknigi-design/mobile-top.png'});await page.locator('.cb-filter-dropdown').first().locator('summary').click();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);await page.screenshot({path:'output/fotoknigi-design/mobile-filter.png'});await page.keyboard.press('Escape');}}
 await page.setViewportSize({width:1440,height:1000});await page.screenshot({path:'output/fotoknigi-design/desktop-full.png',fullPage:true});
 const sourcePreserved=await page.evaluate(({before,after})=>{const parse=s=>new DOMParser().parseFromString(s,'text/html');const a=parse(before),b=parse(after);const norm=s=>s.replace(/[\s\u2060]/g,'').replace(/\u2011/g,'-').replace(/\u0451/g,'е').replace(/\u0401/g,'Е');const inspect=e=>({tag:e.tagName,attrs:[...e.attributes].map(a=>[a.name,norm(a.value)]),text:norm([...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('')),children:[...e.children].map(inspect)});const extract=d=>[...d.querySelectorAll('.category-block,.tags-block')].map(inspect);return JSON.stringify(extract(a))===JSON.stringify(extract(b));},{before:fs.readFileSync('output/fotoknigi-filter-update/native-formatted.html','utf8'),after:fs.readFileSync('pages/fotoknigi.html','utf8')});assert(sourcePreserved,'Original card/filter source changed');
 const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:1440,height:1000}});const fallback=await context.newPage();await fallback.goto(url,{waitUntil:'networkidle'});assert(await fallback.locator('.category-title').first().isVisible());assert(await fallback.locator('.tags-block').isVisible());await context.close();
 assert.equal(errors.length,0,errors.join('\n'));
 const report={originalSourcePreserved:sourcePreserved,originalCardNodesRetainedDuringSort:true,clonedCards:0,cards:inventoryCount,collections:6,light:13,lightTravel:7,exclusiveCollectionSwitch:true,emptyState:true,queryRestore:true,browserBack:true,unknownProductFallback:true,noJavaScriptFallback:true,sizes,errors};fs.writeFileSync('output/fotoknigi-design/verification.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});


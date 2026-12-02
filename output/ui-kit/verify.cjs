const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root=path.resolve(__dirname,'../..');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.ttf':'font/ttf','.woff2':'font/woff2','.woff':'font/woff','.svg':'image/svg+xml','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png','.json':'application/json'};
const server=http.createServer((req,res)=>{
 const p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(!p.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
 fs.readFile(p,(e,data)=>{res.writeHead(e?404:200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});res.end(e?'Missing':data);});
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const report={viewports:[],interactions:{},errors:[],localFailures:[]};
 try{
 const page=await browser.newPage({reducedMotion:'reduce'});
 page.on('pageerror',e=>report.errors.push(e.message));
 page.on('response',r=>{if(r.url().includes('127.0.0.1')&&r.status()>=400)report.localFailures.push(r.url());});
 const url='http://127.0.0.1:'+server.address().port+'/ui-kit.html';
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>document.fonts.ready);
 await page.context().addCookies([{name:'agreeCookie',value:'1',url}]);
 await page.reload({waitUntil:'domcontentloaded'});
 await page.evaluate(()=>document.fonts.ready);
 for(const width of [320,390,768,1440,1920]){
  await page.setViewportSize({width,height:1000});
  await page.waitForTimeout(300);
  const state=await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,h1:document.querySelectorAll('h1').length,icons:document.querySelectorAll('.uk-icons svg').length,lightFonts:[...document.querySelectorAll('.cb-ui-kit h1,.uk-display,.hm-product h3,.hm-price')].filter(e=>e.getClientRects().length).slice(0,12).map(e=>({family:getComputedStyle(e).fontFamily,weight:getComputedStyle(e).fontWeight})),brokenVisibleImages:[...document.querySelectorAll('.cb-ui-kit img')].filter(e=>e.getClientRects().length&&e.complete&&!e.naturalWidth).map(e=>e.src)}));
  report.viewports.push(state);
  assert(state.scrollWidth<=width,'Horizontal overflow at '+width+': '+state.scrollWidth);
  assert.equal(state.h1,1);assert.equal(state.icons,5);
  assert(state.lightFonts.every(x=>x.family.includes('TT Livret Display')),'Livret missing '+JSON.stringify(state.lightFonts));
  if(width===1440){await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(100);await page.screenshot({path:'output/ui-kit/desktop.png'});await page.locator('#cards').scrollIntoViewIfNeeded();await page.locator('#cards img').evaluateAll(imgs=>Promise.all(imgs.map(img=>{img.loading='eager';return img.decode().catch(()=>{});})));await page.locator('#cards').screenshot({path:'output/ui-kit/cards-desktop.png',style:'.cbh,[data-cb-bottom-layer],.b24-widget-button-wrapper{visibility:hidden!important}'});}
  if(width===390){await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(100);await page.screenshot({path:'output/ui-kit/mobile.png'});await page.locator('#blocks').screenshot({path:'output/ui-kit/blocks-mobile.png',style:'.cbh,[data-cb-bottom-layer],.b24-widget-button-wrapper{visibility:hidden!important}'});}
 }
 await page.setViewportSize({width:1440,height:1000});
 for(let t=0;t<5;t++){
  await page.locator('[data-tab="'+t+'"]').click();
  for(let o=0;o<4;o++){
   await page.locator('[data-occasion-group="'+t+'"] [data-occasion-choice="'+o+'"]').click();
   assert.equal(await page.locator('[data-selection-group]:visible').count(),1);
   assert.equal(await page.locator('[data-selection-group="'+t+'"][data-selection-occasion="'+o+'"]:visible').count(),1);
  }
 }
 report.interactions.selections=20;
 await page.locator('[data-tab="0"]').focus();await page.keyboard.press('End');assert.equal(await page.locator('[data-tab="4"]').getAttribute('aria-selected'),'true');
 await page.keyboard.press('Home');assert.equal(await page.locator('[data-tab="0"]').getAttribute('aria-selected'),'true');report.interactions.keyboard=true;
 await page.locator('[data-theme="gray"]').click();assert.equal(await page.locator('.uk-themed').getAttribute('data-background'),'gray');
 report.interactions.grayColors=await page.locator('.uk-theme-block').evaluateAll(nodes=>nodes.map(e=>getComputedStyle(e).backgroundColor));
 await page.locator('[data-theme="bronze"]').click();
 await page.locator('[data-step="1"]').click();assert.equal(await page.locator('.uk-quantity output').textContent(),'2');
 await page.locator('[data-step="-1"]').click();assert(await page.locator('[data-step="-1"]').isDisabled());report.interactions.quantity=true;
 const submit=page.locator('.uk-demo-form button');await submit.click();assert.equal(await page.locator('#kit-email').getAttribute('aria-invalid'),'true');
 await page.locator('#kit-email').fill('kit@example.com');await submit.click();assert.equal(await page.locator('.uk-demo-form').getAttribute('aria-busy'),'true');await page.waitForTimeout(850);assert.equal(await page.locator('#kit-form-status').getAttribute('data-state'),'success');report.interactions.form=true;
 const details=page.locator('.uk-code').first();await details.locator('summary').click();await details.locator('.uk-copy').click();await page.waitForTimeout(250);assert(/скопирован|выделен/.test(await details.locator('button').textContent()));report.interactions.copy=true;
 await page.locator('.uk-catalog-chip-demo button').nth(1).click();assert.equal(await page.locator('.uk-catalog-chip-demo [aria-pressed="true"]').textContent(),'Свадьба');
 await page.locator('.uk-catalog-row summary').click();await page.locator('.uk-catalog-row input[value="square"]').check();assert(await page.locator('.uk-catalog-row input[value="square"]').isChecked());
 await page.locator('.uk-catalog-row select').selectOption('price-asc');assert.equal(await page.locator('.uk-catalog-row select').inputValue(),'price-asc');report.interactions.catalogControls=true;
 report.images=await page.locator('.cb-ui-kit img').evaluateAll(async imgs=>{await Promise.all(imgs.map(img=>{img.loading='eager';return img.decode().catch(()=>{});}));return {count:imgs.length,broken:imgs.filter(img=>!img.naturalWidth).map(img=>img.src)};});assert.deepEqual(report.images.broken,[]);
 report.lightFontAudit=await page.evaluate(()=>[...document.querySelectorAll('.cb-ui-kit *')].filter(el=>el.getClientRects().length&&getComputedStyle(el).fontWeight==='300'&&!getComputedStyle(el).fontFamily.includes('TT Livret Display')).map(el=>el.tagName+'.'+el.className));assert.deepEqual(report.lightFontAudit,[]);
 const ids=await page.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return ids.filter((id,i)=>ids.indexOf(id)!==i);});assert.deepEqual(ids,[]);report.duplicateIds=ids;
 const missing=await page.evaluate(()=>[...document.querySelectorAll('.uk-nav a')].filter(a=>!document.querySelector(a.getAttribute('href'))).map(a=>a.href));assert.deepEqual(missing,[]);
 assert.equal(report.errors.length,0,report.errors.join('\n'));assert.equal(report.localFailures.length,0,report.localFailures.join('\n'));
 const before=fs.readFileSync('ui-kit.html','utf8');execFileSync(process.execPath,['build.mjs','ui-kit.html']);assert.equal(fs.readFileSync('ui-kit.html','utf8'),before);report.stableBuild=true;
 fs.writeFileSync('output/ui-kit/verification.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify(report,null,2));
 } finally {await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});

const fs=require('fs');const path=require('path');const assert=require('node:assert/strict');
const {chromium}=require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 const root=process.cwd();const results=[];
 try{
  for(const width of [1440,390]){
   const page=await browser.newPage();await page.setViewportSize({width,height:900});const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>{
    const u=new URL(r.request().url());if(u.hostname!=='preview.test')return r.abort();
    const file=path.resolve(root,'.'+u.pathname);if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return r.fulfill({status:404,body:''});
    return r.fulfill({body:fs.readFileSync(file),contentType:({'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2'})[path.extname(file)]||'application/octet-stream'});
   });
   await page.goto('http://preview.test/status.html');await page.evaluate(()=>document.fonts.ready);
   const cfg=await page.locator('#cb-collection-catalog-settings').textContent();
   const count=await page.locator('.bg-content-site .category-block').count();assert.equal(count,JSON.parse(cfg).recommendedOrder.length);
   await page.locator('[data-cb-collection-tab="0"]').focus();await page.keyboard.press('ArrowRight');assert.equal(await page.locator('[data-cb-collection-tab="1"]').getAttribute('aria-selected'),'true');
   assert.equal(await page.locator('#cb-collection-selection-panel .cb-collection-featured:not([hidden])').count(),1);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);assert.equal(errors.length,0);
   results.push({width,products:count,keyboardTabs:true,noOverflow:true,errors});await page.close();
  }
  fs.writeFileSync('output/collections-import/status-regression.json',JSON.stringify(results,null,2));console.log('Status shared-script regression passed at 1440 and 390 px.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

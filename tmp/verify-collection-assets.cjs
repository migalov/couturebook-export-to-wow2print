const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = process.cwd();
const before = fs.readFileSync('tmp/status/assets-before-source.html','utf8');
const after = fs.readFileSync('pages/collections/status.html','utf8');
const native = s => s.split('<!-- END HEAD SECTION -->')[1].split('<!-- BEGIN FOOT SECTION -->')[0];
assert.equal(native(after),native(before));
(async()=> {
 const browser = await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 const results=[];
 try {
  for(const [width,height] of [[1440,900],[1000,800],[768,900],[767,900],[390,844],[320,568]]) {
   const captures=[];
   for(const version of ['before','after','critical']) {
    const page=await browser.newPage({viewport:{width,height},hasTouch:width<768});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=> {
     const u=new URL(route.request().url());
     if(u.hostname!=='preview.test')return route.abort();
     if(version==='critical' && u.pathname==='/collection.min.css') return route.abort();
     let file=path.resolve(root,'.'+u.pathname);
     if(u.pathname==='/status.html'&&version==='before')file=path.join(root,'tmp/status/assets-before-page.html');
     if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.fulfill({status:404,body:''});
     return route.fulfill({body:fs.readFileSync(file),contentType:({'.html':'text/html','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2'})[path.extname(file)]||'application/octet-stream'});
    });
    await page.goto('http://preview.test/status.html');
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForTimeout(300);
    const styles=await page.evaluate(()=>Array.from(document.querySelectorAll('.cb-collection-page, .cb-collection-page *')).filter(e=>!['STYLE','SCRIPT'].includes(e.tagName)).map(e=>{
     const s=getComputedStyle(e);
     const props=['display','position','width','height','margin','padding','font-family','font-size','font-weight','line-height','color','background-color','grid-template-columns','grid-template-rows','gap','overflow','aspect-ratio'];
     return [e.tagName,e.className,props.map(k=>s.getPropertyValue(k))];
    }));
    if(version==='after'){
     await page.locator('[data-cb-collection-tab]').last().click();
     assert.equal(await page.locator('[data-cb-collection-tab]').last().getAttribute('aria-selected'),'true');
     assert.equal(await page.locator('[data-cb-collection-selection-group]:visible').count(),1);
    }
    const heroStyles=await page.locator('.cb-collection-hero').evaluate(e=>[e,...e.querySelectorAll('*')].map(e=>{const s=getComputedStyle(e);return ['display','width','height','font-family','font-size','font-weight','line-height','padding','margin','color','background-color','grid-template-columns','grid-template-rows'].map(k=>s.getPropertyValue(k));}));
    captures.push({styles,errors,heroStyles});await page.close();
   }
   assert.deepEqual(captures[1].errors,captures[0].errors);
   assert.deepEqual(captures[2].heroStyles,captures[1].heroStyles,'Hero must work without the external collection CSS');
   const diffs=[];
   captures[0].styles.forEach((s,i)=>{if(JSON.stringify(s)!==JSON.stringify(captures[1].styles[i]))diffs.push({i,before:s,after:captures[1].styles[i]});});
   results.push({width,height,elements:captures[0].styles.length,diffs:diffs.slice(0,8),diffCount:diffs.length,errors:captures[1].errors});
  }
  fs.writeFileSync('tmp/status/assets-verification.json',JSON.stringify(results,null,2));
  console.log(results.map(({diffs,...r})=>r));
  assert.ok(results.every(r=>r.diffCount===0),'Computed styles changed; see report');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

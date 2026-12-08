const fs=require('node:fs');const path=require('node:path');const assert=require('node:assert/strict');
const {chromium}=require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const routes={premium:'premium-collection',classic:'kollekciya-klassika',heritage:'heritage-collection',minimalism:'kollekciya-minimalizm',light:'kollekciya-light',photocards:'photocards'};
(async()=>{
 const root=process.cwd();const results=[];
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
 try{
  const page=await browser.newPage();
  await page.route('**/*',r=>{
   const url=new URL(r.request().url());if(url.hostname!=='preview.test')return r.abort();
   const file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
   if(!file.startsWith(root+path.sep)||!fs.existsSync(file))return r.fulfill({status:404,body:''});
   return r.fulfill({body:fs.readFileSync(file),contentType:({'.html':'text/html','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.woff':'font/woff','.svg':'image/svg+xml','.webp':'image/webp'})[path.extname(file)]||'application/octet-stream'});
  });
  for(const [key,route] of Object.entries(routes)){
   const original=fs.readFileSync(`output/collections-import/seo-originals/${key}.html`,'utf8');
   for(const file of [`pages/collections/${route}.html`,`${route}.html`,`output/collections-import/${key}/FOOT.html`]){
    const same=await page.evaluate(({original,current})=>{
     const parse=s=>new DOMParser().parseFromString(s,'text/html').querySelector('.cb-seo-wrap');
     const norm=s=>s.replace(/\u0451/g,'е').replace(/\u0401/g,'Е').replace(/[\s\u2060]+/g,'').replace(/\u2011/g,'-');
     const inspect=e=>[norm(e.textContent),[...e.querySelectorAll('*')].map(e=>[e.tagName,...[...e.attributes].filter(a=>!['id'].includes(a.name)).map(a=>[a.name,a.value])])];
     return JSON.stringify(inspect(parse(original)))===JSON.stringify(inspect(parse(current)));
    },{original,current:fs.readFileSync(file,'utf8')});
    assert(same,file+' differs from original SEO');
   }
   for(const width of [1440,390]){
    await page.setViewportSize({width,height:900});await page.goto('http://preview.test/'+route+'.html');await page.evaluate(()=>document.fonts.ready);
    const button=page.locator('[data-cb-collection-seo]');
    const collapsed=await page.locator('#cb-collection-seo-text').evaluate(e=>e.clientHeight);
    assert(collapsed<=180,key+' collapsed SEO height');
    await button.dispatchEvent('click');await page.waitForTimeout(30);
    assert.equal(await button.getAttribute('aria-expanded'),'true');
    const expanded=await page.locator('#cb-collection-seo-text').evaluate(e=>({height:e.clientHeight,scroll:e.scrollHeight,overflow:document.documentElement.scrollWidth>innerWidth}));
    assert(expanded.height>collapsed,key+' not expanded');assert.equal(expanded.height,expanded.scroll,key+' clipped expanded text');assert(!expanded.overflow,key+' overflow');
    if(key==='classic'||key==='photocards')await page.locator('.cb-seo').screenshot({path:`output/collections-import/${key}/seo-${width}.png`});
    await button.dispatchEvent('click');await page.waitForTimeout(30);assert.equal(await button.getAttribute('aria-expanded'),'false');
    results.push({key,width,originalTextAndStructurePreserved:true,expandedHeight:expanded.height,noClipping:true,noOverflow:true});
   }
  }
  fs.writeFileSync('output/collections-import/seo-verification.json',JSON.stringify(results,null,2)+'\n');
  console.log('Six original SEO blocks match sources, generated pages and FOOT fragments. Expand/collapse passes on desktop and mobile.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1;});

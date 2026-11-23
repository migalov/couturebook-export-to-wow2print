const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {execFile} = require('node:child_process');
const {promisify} = require('node:util');
const { chromium } = require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = path.resolve('.');
const dest = path.join(root, 'output/comfort');
fs.mkdirSync(dest, {recursive:true});
const server = http.createServer((req,res) => {
  const file = path.resolve(root, '.' + decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  fs.readFile(file, (err,data) => {
    if(err) {res.writeHead(404).end();return;}
    const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.ttf':'font/ttf'};
    res.writeHead(200, {'Content-Type':types[path.extname(file)]||'application/octet-stream'}).end(data);
  });
});
(async()=>{
  await new Promise(resolve=>server.listen(8787,'127.0.0.1',resolve));
  const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  try {
    const page = await browser.newPage({javaScriptEnabled:false});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:8787/s-nami-komfortno.html',{waitUntil:'domcontentloaded'});
    await page.locator('.cb-comfort').scrollIntoViewIfNeeded();
    await page.evaluate(async()=>{
      document.querySelectorAll('.cb-comfort img').forEach(im=>im.loading='eager');
      await document.fonts.ready;
      await Promise.all([...document.querySelectorAll('.cb-comfort img')].map(im=>im.decode()));
    });
    const sizes=[];
    for(const width of [320,390,540,768,960,992,1024,1280,1440,1920]) {
      await page.setViewportSize({width,height:1000});
      await page.mouse.move(0,0);
      await page.waitForTimeout(200);
      sizes.push(await page.evaluate(()=>{
        const root=document.querySelector('.cb-comfort'), list=root.querySelector('ul');
        return {width:innerWidth, docWidth:document.documentElement.scrollWidth,rootWidth:root.clientWidth,listWidth:list.clientWidth,listScrollWidth:list.scrollWidth,
          imageCount:[...root.querySelectorAll('img')].filter(im=>im.complete&&im.naturalWidth).length,
          fonts:[...root.querySelectorAll('h2,h3,button,p')].map(el=>({tag:el.tagName,family:getComputedStyle(el).fontFamily,weight:getComputedStyle(el).fontWeight})),
          overflowing:[...root.querySelectorAll('h2,h3,p')].filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.textContent),
          h1:document.querySelectorAll('h1').length,visibleDescriptions:[...root.querySelectorAll('p')].filter(el=>getComputedStyle(el).opacity==='1').length};
      }));
      if([390,1440].includes(width)) {
        await page.locator('.cb-comfort').evaluate(el=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY-210));
        await page.locator('.cb-comfort').screenshot({path:path.join(dest,`block-${width}.png`)});
        await page.screenshot({path:path.join(dest,`page-${width}.jpg`),type:'jpeg',quality:80,fullPage:true});
      }
    }
    await page.setViewportSize({width:1440,height:1000});
    const card=page.locator('.cb-comfort__card').last();
    const before=await page.locator('.cb-comfort__list').boundingBox();
    await card.hover();
    await page.waitForTimeout(200);
    await page.locator('.cb-comfort').evaluate(el=>window.scrollTo(0,el.getBoundingClientRect().top+scrollY-210));
    const hover={description:await card.locator('p').evaluate(el=>getComputedStyle(el).opacity),background:await card.evaluate(el=>getComputedStyle(el,'::before').opacity)};
    await page.locator('.cb-comfort').screenshot({path:path.join(dest,'desktop-hover.png')});
    await page.mouse.move(0,0);
    await page.locator('.cb-comfort__card').first().focus();
    await page.keyboard.press('Tab');
    const focused=page.locator('.cb-comfort__card').nth(1);
    const keyboard={description:await focused.locator('p').evaluate(el=>getComputedStyle(el).opacity),outline:await focused.evaluate(el=>getComputedStyle(el).outlineStyle),tabFocused:await focused.evaluate(el=>el===document.activeElement)};
    await page.keyboard.press('Tab');
    keyboard.hiddenOnBlur=await focused.locator('p').evaluate(el=>getComputedStyle(el).opacity==='0');
    const after=await page.locator('.cb-comfort__list').boundingBox();
    const touch=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,javaScriptEnabled:false});
    const tp=await touch.newPage();
    await tp.goto('http://127.0.0.1:8787/s-nami-komfortno.html',{waitUntil:'domcontentloaded'});
    const touchResult=await tp.locator('.cb-comfort').evaluate(el=>({allDescriptionsVisible:[...el.querySelectorAll('p')].every(p=>getComputedStyle(p).opacity==='1')}));
    await tp.locator('.cb-comfort__list').evaluate(el=>el.scrollLeft=el.scrollWidth);
    touchResult.lastCardVisible=await tp.locator('.cb-comfort__card').last().evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth;});
    await touch.close();
    const fragment=fs.readFileSync('s-nami-komfortno-fragment.html','utf8');
    const noScriptInBlock=!/<script|\son\w+=|javascript:|aria-expanded|data-enhanced/i.test(fragment);
    const smoke=await promisify(execFile)(process.execPath,['C:/Users/m.muniagiseni/.codex/skills/marketing-site-skill/scripts/responsive_smoke_test.mjs','--url','http://127.0.0.1:8787/s-nami-komfortno.html','--out',path.join(dest,'smoke')]);
    const stableHoverLayout=Math.abs(before.height-after.height)<1;
    const report={javascriptEnabled:false,sizes,hover,keyboard,touch:touchResult,noScriptInBlock,stableHoverLayout,errors};
    fs.writeFileSync(path.join(dest,'verification.json'),JSON.stringify(report,null,2));
    const failed=Boolean(sizes.some(s=>s.docWidth>s.width||s.imageCount!==5||s.overflowing.length||s.h1!==1||s.fonts.some(f=>!f.family.startsWith('FontRegular')||f.weight!=='400')||s.visibleDescriptions!==(s.width<=992?5:0))||hover.description!=='1'||hover.background!=='1'||keyboard.description!=='1'||!keyboard.tabFocused||!keyboard.hiddenOnBlur||!touchResult.allDescriptionsVisible||!touchResult.lastCardVisible||!noScriptInBlock||!stableHoverLayout||errors.length);
    console.log(JSON.stringify({failed,sizes:sizes.map(({fonts,...s})=>s),hover,keyboard,touch:touchResult,errors}));
    if(failed) process.exitCode=1;
  } finally { await browser.close(); server.close(); }
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});

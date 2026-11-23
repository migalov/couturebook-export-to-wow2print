const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = process.cwd(), out = path.join(root, 'output/empty-template-audit');
const server = http.createServer((req,res) => {
  const file = path.resolve(root, '.' + decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
  fs.readFile(file,(err,data)=> {if(err)return res.writeHead(404).end();res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2'})[path.extname(file)]||'application/octet-stream');res.end(data);});
});
function inspect() {
  const norm = t => t.replace(/\s+/g,' ').trim();
  const selectors = ['.cb-header','.cb-prehead-menu','.cb-head-logo-user','.cb-main-menu-level-one','.container-breadcrumb','.heading-line','.heading-line h1','.content-html-source','.cb-footer','.cb-footer-menu','.cb-footer-copyright','.cookie-container','.agree-button','.b24-widget-button-wrapper'];
  const metrics = {};
  for(const sel of selectors) {
    const el = document.querySelector(sel);if(!el){metrics[sel]=null;continue;}
    const s=getComputedStyle(el),r=el.getBoundingClientRect();
    metrics[sel]={text:norm(el.innerText||'').slice(0,220),x:r.x,y:r.y,width:r.width,height:r.height,font:s.fontFamily,fontSize:s.fontSize,lineHeight:s.lineHeight,color:s.color,background:s.backgroundColor,display:s.display,position:s.position,padding:s.padding,margin:s.margin};
  }
  const links = sel => [...document.querySelectorAll(sel+' a')].map(a=>({text:norm(a.textContent),href:new URL(a.getAttribute('href')||'', 'https://couturebook.ru/empty').href}));
  return {url:location.href,title:document.title,overflow:document.documentElement.scrollWidth-innerWidth,height:document.documentElement.scrollHeight,metrics,headerLinks:links('.cb-header'),footerLinks:links('.cb-footer'),stylesheets:[...document.querySelectorAll('link[rel=stylesheet]')].map(e=>e.href),scripts:[...document.scripts].map(e=>e.src).filter(Boolean),images:[...document.images].filter(e=>!e.complete||!e.naturalWidth).map(e=>e.src),fonts:document.fonts.status};
}
(async()=>{
  await new Promise(r=>server.listen(8798,'127.0.0.1',r));
  const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  const report={checkedAt:new Date().toISOString(),pages:[]};
  try {
    for(const width of [1440,390,768,320]) {
      for(const [name,url] of [['live','https://couturebook.ru/empty'],['local','http://127.0.0.1:8798/empty.html']]) {
        const context=await browser.newContext({viewport:{width,height:900},ignoreHTTPSErrors:true});
        const page=await context.newPage(); const errors=[],failures=[];
        page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>failures.push({url:r.url(),error:r.failure()?.errorText}));
        await page.goto(url,{waitUntil:'load',timeout:60000});
        await page.waitForTimeout(4500);await page.evaluate(()=>document.fonts.ready);
        const data=await page.evaluate(inspect);
        data.name=name;data.width=width;data.errors=errors;data.failures=failures;
        await page.screenshot({path:path.join(out,`${name}-${width}.png`),fullPage:true});
        // Inspect menu without navigating or submitting anything.
        if(width===390){const toggle=page.locator('label[for]').filter({has:page.locator('.cb-icon')});data.menuLabels=await page.locator('.cb-header label').evaluateAll(els=>els.map(e=>({for:e.htmlFor,text:e.textContent.trim(),class:e.className})));}
        report.pages.push(data);console.log(name,width,JSON.stringify({overflow:data.overflow,height:data.height,errors:data.errors,failed:data.failures.length}));
        fs.writeFileSync(path.join(out,'comparison.json'),JSON.stringify(report,null,2));
        await context.close();
      }
    }
    const live=report.pages.find(p=>p.name==='live'),local=report.pages.find(p=>p.name==='local');
    for(const group of ['headerLinks','footerLinks']){
      const key=v=>JSON.stringify(v);
      report[group+'Difference']={onlyLive:live[group].filter(l=>!local[group].some(x=>key(x)===key(l))),onlyLocal:local[group].filter(l=>!live[group].some(x=>key(x)===key(l)))};
    }
    fs.writeFileSync(path.join(out,'comparison.json'),JSON.stringify(report,null,2));
  } finally {await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});

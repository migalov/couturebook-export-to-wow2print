const fs = require('fs'), path=require('path'), http=require('http');
const {chromium}=require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const base=process.cwd(), out='output/soberem-za-vas';
 const server=http.createServer((req,res)=>{
  const p=path.resolve(base,'.'+decodeURIComponent(req.url.split('?')[0]));
  if(!p.startsWith(base+path.sep))return res.writeHead(403).end();
  fs.readFile(p,(e,data)=>{if(e)return res.writeHead(404).end();res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.woff':'font/woff','.webp':'image/webp','.js':'text/javascript','.css':'text/css'})[path.extname(p)]||'application/octet-stream');res.end(data)});
 }).listen(18768,'127.0.0.1');
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--ignore-certificate-errors']});
 try {
  const p=await browser.newPage({ignoreHTTPSErrors:true,viewport:{width:1600,height:1100}}), errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>window.addEventListener('b24:form:init',e=>{if(String(e.detail.object.identification.id)==='51')window.testForm=e.detail.object}));
  await p.goto('http://127.0.0.1:18768/soberem-za-vas.html',{waitUntil:'domcontentloaded'});
  await p.waitForSelector('#cb-b24-host input[name=name]',{timeout:30000});
  await p.locator('#zayavka').scrollIntoViewIfNeeded();await p.waitForTimeout(1000);
  console.log(await p.evaluate(()=>({identification:testForm.identification,node:testForm.node?.outerHTML.slice(0,150),fields:testForm.getFields().map(f=>({id:f.id,label:f.label,visible:f.visible})),values:testForm.values()})));
  const sizes=[];
  for (const width of [1600,768,390,320]) {
   await p.setViewportSize({width,height:1100});await p.locator('#zayavka').scrollIntoViewIfNeeded();await p.waitForTimeout(300);
   sizes.push(await p.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,formWidth:document.querySelector('#cb-b24-host').getBoundingClientRect().width})));
   await p.evaluate(()=>document.querySelectorAll('body *').forEach(el=>{if(!el.closest('.cb-szv')&&['fixed','sticky'].includes(getComputedStyle(el).position))el.setAttribute('data-capture-overlay','')}));
   await p.locator('#zayavka').screenshot({path:`${out}/b24-${width}.png`,style:'[data-capture-overlay]{opacity:0!important}.cb-szv .dock{display:none!important}'});
  }
  await p.locator('[data-cb-way="247"]').click();await p.waitForTimeout(100);
  const email=await p.evaluate(()=>({values:testForm.values(),emailVisible:document.querySelector('#cb-b24-host input[name=email]').getBoundingClientRect().height>0}));
  await p.locator('[data-cb-way="171"]').click();
  await p.evaluate(()=>{document.querySelectorAll('#tabs [role=tab]')[3].click();document.querySelectorAll('#c-pages .pg')[3]?.click();document.querySelector('#c-go').click()});
  await p.waitForTimeout(500);
  const plan=await p.evaluate(()=>({selected:document.querySelector('#f-plan').value,values:testForm.values(),focused:document.activeElement.name}));
  await p.locator('#gift-go').click();await p.waitForTimeout(100);
  const gift=await p.evaluate(()=>testForm.values());
  // Empty submission only: prevents real CRM creation, verifies native validation.
  await p.locator('#cb-b24-host button[type=submit]').click();await p.waitForTimeout(300);
  const validation=await p.locator('#cb-b24-host .b24-form-control-alert-message:visible').allTextContents();
  const results={sizes,email,plan,gift,validation,errors};fs.writeFileSync(`${out}/b24-checks.json`,JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2));
 } finally {await browser.close();server.close()}
})();

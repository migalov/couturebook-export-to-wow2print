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
 
 await p.locator('#cb-b24-host button[type=submit]').click();await p.waitForTimeout(200);
 const read=()=>p.evaluate(()=>[...document.querySelectorAll('.cb-contact-field')].map(f=>({message:f.querySelector('.cb-field-error').textContent,invalid:f.querySelector('input').getAttribute('aria-invalid'),background:getComputedStyle(f.querySelector('input')).backgroundColor,border:getComputedStyle(f.querySelector('input')).borderColor})));
 const empty=await read();
 for(const width of [1600,390]) {
  await p.setViewportSize({width,height:1100});
  await p.evaluate(()=>document.querySelectorAll('body *').forEach(el=>{if(!el.closest('.cb-szv')&&['fixed','sticky'].includes(getComputedStyle(el).position))el.setAttribute('data-capture-overlay','')}));
  await p.locator('#form-card').screenshot({path:out+'/validation-'+width+'.png',style:'[data-capture-overlay]{opacity:0!important}.cb-szv .dock{display:none!important}'});
 }
 await p.locator('#cb-b24-host input[name=name]').fill('Анна');
 await p.locator('#cb-b24-host input[name=phone]').fill('+7 900 123');await p.waitForTimeout(150);
 const partial=await read();
 await p.locator('#cb-b24-host input[name=phone]').fill('+7 900 123-45-67');await p.waitForTimeout(150);
 const corrected=await read();
 const report={empty,partial,corrected,errors};
 if(empty.length!==2||empty.some(f=>f.invalid!=='true')||partial[0].invalid!=='false'||partial[1].invalid!=='true'||corrected.some(f=>f.invalid!=='false')||errors.length)throw Error(JSON.stringify(report));
 fs.writeFileSync(out+'/validation-checks.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
 } finally {await browser.close();server.close()}
})();

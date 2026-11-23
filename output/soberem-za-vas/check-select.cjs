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
 

 await p.evaluate(()=>testForm.setValues({DEAL_UF_CRM_6AFD91C762DF1:'459'}));await p.waitForTimeout(200);


 for(const width of [1600,390]) {
 await p.setViewportSize({width,height:1100});
 const field=p.locator('#cb-b24-host .b24-form-field-list').last();
 await field.scrollIntoViewIfNeeded();
 await p.evaluate(()=>document.querySelectorAll('body *').forEach(el=>{if(!el.closest('.cb-szv')&&['fixed','sticky'].includes(getComputedStyle(el).position))el.setAttribute('data-capture-overlay','')}));
 await field.screenshot({path:out+'/select-'+width+'.png',style:'[data-capture-overlay]{opacity:0!important}.cb-szv .dock{display:none!important}'});
 console.log(await field.evaluate(f=>{const i=f.querySelector('input').getBoundingClientRect(),b=f.querySelector('button').getBoundingClientRect();return {width:innerWidth,inputCenter:i.y+i.height/2,clearCenter:b.y+b.height/2,clearRight:b.right,inputRight:i.right}}));
 }
 await p.locator('#cb-b24-host .b24-form-field-list').last().getByRole('button',{name:'Отменить выбор'}).click();
 console.log('cleared',await p.evaluate(()=>testForm.values().DEAL_UF_CRM_6AFD91C762DF1));
 } finally {await browser.close();server.close()}
})();

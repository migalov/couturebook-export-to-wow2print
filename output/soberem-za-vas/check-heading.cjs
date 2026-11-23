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
 


 await p.evaluate(()=>document.fonts.ready);
 for(const width of [1600,390]){
 await p.setViewportSize({width,height:1100});
 console.log(await p.evaluate(()=>{const old=document.querySelector('.hero-title');const read=n=>({styles:Object.fromEntries(['fontFamily','fontSize','fontWeight','fontStyle','lineHeight','letterSpacing','margin','padding','color','textTransform','textAlign'].map(k=>[k,getComputedStyle(n)[k]])),width:n.getBoundingClientRect().width,height:n.getBoundingClientRect().height});const before=read(old),h=document.createElement('h1');h.className=old.className;h.innerHTML=old.innerHTML;old.replaceWith(h);const after=read(h);h.replaceWith(old);return {width:innerWidth,before,after,equal:JSON.stringify(before)===JSON.stringify(after)}}));
 }
 } finally {await browser.close();server.close()}
})();

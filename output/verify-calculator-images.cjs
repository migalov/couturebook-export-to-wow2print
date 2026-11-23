const fs=require('node:fs');
const {chromium}=require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
 const p=await b.newPage({viewport:{width:390,height:1000},reducedMotion:'reduce'});
 await p.goto('file:///C:/Projects/refactoring/couturebook/soberem-za-vas.html',{waitUntil:'domcontentloaded'});
 await p.waitForSelector('#c-sl img');
 const results=[];
 for(const id of ['light','premium','heritage','pages']){
  await p.locator('#t-'+id).evaluate(n=>n.click());
  await p.locator('#c-sl img').evaluateAll(async imgs=>{await Promise.all(imgs.map(im=>{im.loading='eager';return im.decode();}));});
  const data=await p.locator('#c-sl img').evaluateAll(imgs=>imgs.map(im=>({url:im.src,loaded:im.complete&&im.naturalWidth>0})));
  if(data.length!==5||data.some(im=>!im.loaded||!im.url.startsWith('https://static0.wow2print.com/')))throw Error('Bad images '+id);
  await p.locator('#sl-dots button').last().evaluate(n=>n.click());
  await p.waitForFunction(()=>document.getElementById('sl-count').textContent==='5 / 5');
  results.push({id,images:data,counter:await p.locator('#sl-count').textContent()});
 }
 await p.locator('#t-light').evaluate(n=>n.click());
 await p.addStyleTag({content:'body *{visibility:hidden!important}.cb-szv #ceny,.cb-szv #ceny *{visibility:visible!important}'});
 await p.locator('#card').screenshot({path:'output/mobile-calculator-images-updated.png'});
 fs.writeFileSync('output/calculator-images-checks.json',JSON.stringify(results,null,2));
 console.log(JSON.stringify(results.map(r=>({id:r.id,loaded:r.images.filter(i=>i.loaded).length,counter:r.counter}))));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});


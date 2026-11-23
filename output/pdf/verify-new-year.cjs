const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const dest = path.resolve('output/pdf');
const port = 9337;
(async () => {
let tabs;
for (let i = 0; i < 50; i++) {
  try { tabs = await (await fetch('http://127.0.0.1:'+port+'/json/list')).json(); break; }
  catch { await new Promise(r=>setTimeout(r,150)); }
}
if (!tabs) throw Error('Chromium DevTools unavailable');
const ws = new WebSocket(tabs.find(x=>x.type==='page').webSocketDebuggerUrl);
await new Promise((res,rej)=>{ws.onopen=res;ws.onerror=rej;});
let id=0;
const pending=new Map(), exceptions=[];
ws.onmessage = ({data})=>{
  const m=JSON.parse(data);
  if(m.method==='Runtime.exceptionThrown') exceptions.push(m.params.exceptionDetails.text);
  if(m.id && pending.has(m.id)){const [res,rej]=pending.get(m.id);pending.delete(m.id);m.error?rej(m.error):res(m.result);}
};
const c=(method,params={})=>new Promise((res,rej)=>{pending.set(++id,[res,rej]);ws.send(JSON.stringify({id,method,params}));});
const ev=async(expression)=>{const r=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw new Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
await c('Page.enable'); await c('Runtime.enable');
for (const [name,width,height,mobile] of [['desktop',1920,1080,false],['mobile',390,850,true],['narrow',320,700,true]]) {
 await c('Emulation.setDeviceMetricsOverride',{width,height,mobile,deviceScaleFactor:1});
 await c('Page.navigate',{url:pathToFileURL(path.resolve('new-year.html')).href});
 let ready;
 for(let i=0;i<100;i++){ready=await ev('document.readyState === "complete" && !!document.querySelector(".cb-ny")');if(ready)break;await new Promise(r=>setTimeout(r,120));}
 if(!ready)throw Error('page did not load');
 const checks=await ev(`(async()=>{
  const root=document.querySelector('.cb-ny');
  const shots=['.ny-hero','.ny-features','.ny-request','#ny-events','.ny-certificate','.ny-community'];
  const images=[...root.querySelectorAll('img')].filter(x=>x.getClientRects().length);
  images.forEach(x=>x.loading='eager');
  await Promise.allSettled(images.map(x=>x.decode()));
  await document.fonts.ready;
  const issues=images.filter(x=>!x.naturalWidth).map(x=>x.src);
  const overflow=[...root.querySelectorAll('*')].filter(x=>x.getClientRects().length&&x.getBoundingClientRect().right>innerWidth+1&&!x.closest('.ny-gallery')).map(x=>x.className||x.tagName);
  const linkErrors=[...root.querySelectorAll('a[href^="#"]')].filter(a=>!document.querySelector(a.getAttribute('href'))).map(a=>a.href);
  root.querySelector('[href="#ny-catalog"]').click();
  await new Promise(r=>setTimeout(r,160));
  const jump=location.hash==='#ny-catalog';
  root.querySelector('summary').click();
  const details=root.querySelector('details').open;
  root.querySelector('summary').click();
  const gallery=root.querySelector('.ny-gallery');
  root.querySelector('[data-ny-slide="1"]').click();
  await new Promise(r=>setTimeout(r,460));
  const moved=gallery.scrollLeft>0;
  const form=root.querySelector('[data-ny-form=request]');
  const initiallyInvalid=!form.checkValidity();
  for(const [key,val] of Object.entries({name:'Тест',phone:'+79990000000',email:'test@example.test',photos:'https://example.test/photos',contact_method:'Телефон',contact:'+79990000000',pages:'40'}))form.elements[key].value=val;
  form.elements.consent.checked=true;
  const valid=form.checkValidity();
  form.requestSubmit();
  const requestStatus=!form.querySelector('[data-ny-status]').hidden;
  form.reset();form.querySelector('[data-ny-status]').hidden=true;
  const newsletter=root.querySelector('[data-ny-form=newsletter]');
  newsletter.elements.email.value='test@example.test';newsletter.requestSubmit();
  const newsletterStatus=!newsletter.querySelector('[data-ny-status]').hidden;
  newsletter.reset();newsletter.querySelector('[data-ny-status]').hidden=true;
  gallery.scrollLeft=0;
  document.activeElement?.blur();
  window.scrollTo({top:0,behavior:'instant'});
  await new Promise(r=>setTimeout(r,300));
  const inspect = [...document.querySelectorAll('.cb-header, .cb-prehead-menu, .ny-actions, .ny-hero-copy > div, .ny-actions a')].map(n=>{const r=n.getBoundingClientRect(),c=getComputedStyle(n);return [n.className,r.x,r.y,r.width,r.height,c.position,c.top,c.bottom,c.width,c.maxWidth,c.display];});
  return {inspect,width:root.clientWidth,height:root.scrollHeight,docWidth:document.documentElement.scrollWidth,images:images.length,issues,overflow,linkErrors,jump,details,moved,initiallyInvalid,valid,requestStatus,newsletterStatus,
  clips:shots.map(s=>{const r=root.querySelector(s).getBoundingClientRect();return [s,Math.max(0,r.top+scrollY),r.height];})};
 })()`);
 console.log(name,JSON.stringify(checks));
 if (name==='narrow') continue;
 const raw=await c('Page.captureScreenshot',{format:'jpeg',quality:81}); fs.writeFileSync(path.join(dest,'ny-viewport-'+name+'.jpg'),Buffer.from(raw.data,'base64'));
 for(const [i,[sel,y,h]] of checks.clips.entries()) {
  const image=await c('Page.captureScreenshot',{format:'jpeg',quality:78,captureBeyondViewport:true,clip:{x:0,y,width:checks.width,height:Math.min(h,1750),scale:1}});
  fs.writeFileSync(path.join(dest,`ny-${name}-${i}.jpg`),Buffer.from(image.data,'base64'));
 }
}
console.log('Unhandled exceptions:',JSON.stringify(exceptions));
ws.close();
})().catch(e=>{console.error(e);process.exit(1);});



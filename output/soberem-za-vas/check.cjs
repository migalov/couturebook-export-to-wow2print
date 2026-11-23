const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const base = process.cwd(), out = path.join(base, 'output/soberem-za-vas');
const pageSource = fs.readFileSync('soberem-za-vas.html', 'utf8');
const fragmentSource = fs.readFileSync('soberem-za-vas-fragment.html', 'utf8');
const templateSource = fs.readFileSync('empty.html', 'utf8');
const ids = [...fragmentSource.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
const scripts = [...fragmentSource.matchAll(/<script>([\s\S]*?)<\/script>/g)];
scripts.forEach(m=>new Function(m[1]));
const assets = [...fragmentSource.matchAll(/soberem-za-vas-assets\/[\w.-]+/g)].map(m=>m[0]);
const restored = pageSource.replace(fragmentSource, '<!-- Вставляйте HTML страницы сюда. -->')
  .replace(/<title>[\s\S]*?<\/title>\n  <meta name="description"[^>]*>/,'<title>empty</title>')
  .replace('aria-current="page">Соберем за вас','aria-current="page">empty')
  .replace('<h1>Соберем за вас</h1>','<h1>empty</h1>');
const staticChecks={scriptSyntax:true,templatePreserved:restored===templateSource,duplicateIds:ids.filter((x,i)=>ids.indexOf(x)!==i),missingAssets:assets.filter(p=>!fs.existsSync(p)),assetCount:new Set(assets).size};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const server = http.createServer((req, res) => {
  const target = path.resolve(base, '.' + decodeURIComponent(req.url.split('?')[0]));
  if (!target.startsWith(base + path.sep)) { res.writeHead(403).end(); return; }
  fs.readFile(target, (err, data) => {
    if (err) { res.writeHead(404).end(); return; }
    const ext = path.extname(target);
    res.setHeader('Content-Type', ({'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.jpg':'image/jpeg','.woff':'font/woff','.ttf':'font/ttf','.svg':'image/svg+xml'})[ext] || 'application/octet-stream');
    res.end(data);
  });
});
(async () => {
  await new Promise(r => server.listen(18765, '127.0.0.1', r));
  const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=19333',`--user-data-dir=${path.join(out,'chrome-profile')}`,'about:blank'], {windowsHide:true, stdio:'ignore'});
  let socket;
  try {
    let targets;
    for(let i=0;i<40;i++) {try {targets=await (await fetch('http://127.0.0.1:19333/json')).json(); break;}catch{await sleep(250);}}
    socket = new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
    await new Promise(r => socket.addEventListener('open',r,{once:true}));
    let serial=0; const pending=new Map(), errors=[];
    socket.addEventListener('message', event=>{
      const msg=JSON.parse(event.data);
      if(msg.id) { const p=pending.get(msg.id); pending.delete(msg.id); msg.error?p.reject(msg.error):p.resolve(msg.result); }
      if(msg.method==='Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails);
    });
    const send=(method,params={})=>new Promise((resolve,reject)=>{const id=++serial;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});
    const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
    await send('Runtime.enable'); await send('Page.enable');
    const results=[];
    for (const width of [1440,390,320,768]) {
      await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});
      if(width===1440) {await send('Page.navigate',{url:'http://127.0.0.1:18765/soberem-za-vas.html'}); await sleep(12000);}
      await evaluate('document.fonts.ready');
      await evaluate('window.scrollTo(0,0)'); await sleep(500);
      const result=await evaluate(`JSON.stringify({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,h1:[...document.querySelectorAll('h1')].map(e=>e.textContent),images:[...document.querySelectorAll('.cb-szv img')].filter(e=>!e.complete||!e.naturalWidth).map(e=>e.src),hero:document.querySelector('.cb-szv .hero').getBoundingClientRect().toJSON(),titleFont:getComputedStyle(document.querySelector('.hero-title')).fontFamily,overflow:[...document.querySelectorAll('.cb-szv *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.left< -1||r.right>innerWidth+1)&&getComputedStyle(e).position!=='fixed'&&!e.closest('.sl')}).slice(0,20).map(e=>e.tagName+'.'+e.className)})`);
      results.push(JSON.parse(result));
      if(width===1440||width===390) {
        const screenshot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
        fs.writeFileSync(path.join(out,`viewport-${width}.png`),Buffer.from(screenshot.data,'base64'));
      }
    }
    await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
    const behavior=await evaluate(`(()=>{const root=document.querySelector('.cb-szv');root.querySelectorAll('[role=tab]')[3].click();root.querySelectorAll('.pg')[3].click();const price=root.querySelector('#c-price').textContent;root.querySelector('#c-go').click();const selection=root.querySelector('#f-plan').value;root.querySelector('#form').dispatchEvent(new Event('submit',{cancelable:true}));const invalid=root.querySelector('#f-name').getAttribute('aria-invalid');root.querySelector('#f-name').value='Тест';root.querySelector('#f-tel').value='+79991234567';root.querySelector('#f-agree').checked=true;root.querySelector('#form').dispatchEvent(new Event('submit',{cancelable:true}));return {price,selection,invalid,feedback:root.querySelector('#form-feedback').textContent,formVisible:getComputedStyle(root.querySelector('#form')).display!=='none',tabs:root.querySelectorAll('[role=tab]').length,images:root.querySelectorAll('#c-sl img').length};})()`);
    await evaluate(`Promise.all([...document.querySelectorAll('.cb-szv img')].map(im=>{im.loading='eager';return im.decode().catch(()=>{});}));`);
    await evaluate('window.scrollTo(0,0)'); await sleep(700);
    const loadedImages=await evaluate(`Promise.all([...document.querySelectorAll('.cb-szv img')].map(async im=>{try{await im.decode();return {src:im.getAttribute('src'),loaded:!!im.naturalWidth};}catch{return {src:im.getAttribute('src'),loaded:false};}}))`);
    const layout = await send('Page.getLayoutMetrics');
    const full=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:0,width:1440,height:layout.cssContentSize.height,scale:1}});
    fs.writeFileSync(path.join(out,'desktop-full.png'),Buffer.from(full.data,'base64'));
    await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});
    await evaluate(`document.querySelector('#h-steps').scrollIntoView();`); await sleep(700);
    const dock=await evaluate(`(()=>{const d=document.querySelector('.cb-szv .dock'),n=document.querySelector('.cb-prehead-menu');return {visible:d.classList.contains('show'),dockBottom:d.getBoundingClientRect().bottom,navigationTop:n.getBoundingClientRect().top,overlap:d.getBoundingClientRect().bottom>n.getBoundingClientRect().top+1};})()`);
    const mobileDock=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
    fs.writeFileSync(path.join(out,'mobile-dock.png'),Buffer.from(mobileDock.data,'base64'));
    const report={staticChecks,viewports:results,behavior,loadedImages,dock,errors};
    fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify(report,null,2));
    console.log(JSON.stringify(report,null,2));
    await send('Browser.close');
  } finally { socket?.close();chrome.kill();server.close(); }
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});


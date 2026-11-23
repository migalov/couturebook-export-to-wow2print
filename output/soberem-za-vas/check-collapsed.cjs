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
  const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=19339',`--user-data-dir=${path.join(out,'chrome-collapsed-profile')}`,'about:blank'], {windowsHide:true, stdio:'ignore'});
  let socket;
  try {
    let targets;
    for(let i=0;i<40;i++) {try {targets=await (await fetch('http://127.0.0.1:19339/json')).json(); break;}catch{await sleep(250);}}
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

    await send('Network.enable'); await send('Network.setBlockedURLs',{urls:['https://*','http://couturebook.ru/*']});
    await send('Page.navigate',{url:'http://127.0.0.1:18765/soberem-za-vas.html'});
    await sleep(1500);
    const results=[];
    for (const width of [1440,390]) {
      await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});
      const result=await evaluate(`(() => {
        const items=[...document.querySelectorAll('.cb-szv .acc details')];
        const closedInitially=items.every(item=>!item.open);
        items[0].querySelector('summary').click();
        const opensOnClick=items[0].open && items.slice(1).every(item=>!item.open);
        items[0].querySelector('summary').click();
        const closesOnClick=!items[0].open;
        document.querySelector('#h-more').scrollIntoView();
        return {width:innerWidth,count:items.length,closedInitially,opensOnClick,closesOnClick};
      })()`);
      results.push(result);
      const screenshot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
      fs.writeFileSync(path.join(out,'collapsed-'+width+'.png'),Buffer.from(screenshot.data,'base64'));
    }
    fs.writeFileSync(path.join(out,'collapsed-checks.json'),JSON.stringify(results,null,2));
    console.log(JSON.stringify(results));
    if(results.some(r=>r.count!==13||!r.closedInitially||!r.opensOnClick||!r.closesOnClick))throw Error('Disclosure check failed');
  } finally { if(socket)socket.close(); chrome.kill(); server.close(); }
})();

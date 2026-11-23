const fs=require('node:fs');
(async()=>{
 const tabs=await(await fetch('http://127.0.0.1:9346/json/list')).json();const ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
 let id=0;const p=new Map();ws.onmessage=({data})=>{const m=JSON.parse(data);if(m.id){p.get(m.id)?.(m.result);p.delete(m.id)}};const c=(method,params={})=>new Promise(r=>{p.set(++id,r);ws.send(JSON.stringify({id,method,params}))});const ev=async expression=>(await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})).result?.value;
 const results=[];
 for(const width of [1440,390,320]){
 await c('Emulation.setDeviceMetricsOverride',{width,height:900,mobile:false,deviceScaleFactor:1});
 await ev("document.querySelector('.ny-bitrix').scrollIntoView({block:'center',behavior:'instant'})");await new Promise(r=>setTimeout(r,200));
 results.push(await ev(`(()=>{const b=document.querySelector('.ny-bitrix button[type=submit]').getBoundingClientRect(),a=document.querySelector('.ny-bitrix .b24-form-sign-abuse').getBoundingClientRect(),l=document.querySelector('.ny-bitrix .b24-form-sign-abuse-link').getBoundingClientRect();return {width:innerWidth,leftDelta:l.left-b.left,gap:a.top-b.bottom,spanLeft:a.left-b.left,before:getComputedStyle(document.querySelector(".ny-bitrix .b24-form-sign-abuse"),"::before").content,spanCss:["paddingLeft","marginLeft","width","whiteSpace"].map(k=>[k,getComputedStyle(document.querySelector(".ny-bitrix .b24-form-sign-abuse"))[k]]),abuse:document.querySelector(".ny-bitrix .b24-form-sign-abuse").outerHTML,computed:["marginLeft","paddingLeft","position","left","display","textIndent","textAlign"].map(k=>[k,getComputedStyle(document.querySelector(".ny-bitrix .b24-form-sign-abuse-link"))[k]])}})()`));
 const shot=await c('Page.captureScreenshot',{format:'png'});fs.writeFileSync('output/pdf/ny-report-spacing-'+width+'.png',Buffer.from(shot.data,'base64'));
 }
 console.log(JSON.stringify(results));if(results.some(r=>Math.abs(r.leftDelta)>1||r.gap<16))process.exitCode=1;
 ws.close();
})();




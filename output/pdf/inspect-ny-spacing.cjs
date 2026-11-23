const fs=require('node:fs');
(async()=>{
 const tabs=await(await fetch('http://127.0.0.1:9346/json/list')).json();
 const ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise(r=>ws.onopen=r);
 let id=0;const pending=new Map();
 ws.onmessage=({data})=>{const m=JSON.parse(data);if(m.id){pending.get(m.id)?.(m.result);pending.delete(m.id)}};
 const c=(method,params={})=>new Promise(r=>{pending.set(++id,r);ws.send(JSON.stringify({id,method,params}))});
 const ev=async expression=>(await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})).result?.value;
 await c('Page.navigate',{url:'file:///C:/Projects/refactoring/couturebook/new-year.html'});
 for(let i=0;i<100;i++){if(await ev("!!document.querySelector('.ny-bitrix .b24-form-sign-abuse')"))break;await new Promise(r=>setTimeout(r,300))}
 console.log(await ev(`JSON.stringify({ancestors:(()=>{let n=document.querySelector('.ny-bitrix .b24-form-sign-abuse'),r=[];for(let i=0;i<5;i++,n=n.parentElement){let s=getComputedStyle(n);r.push([n.tagName,n.className,n.getBoundingClientRect().left,s.padding,s.margin,s.display])}return r})(),styles:[...document.styleSheets].flatMap(s=>{try{return [...s.cssRules].filter(r=>r.cssText.includes('b24-form-sign-abuse')).map(r=>r.cssText)}catch{return []}})})`));
 ws.close();
})();


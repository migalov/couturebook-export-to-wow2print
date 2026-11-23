const {chromium}=require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
  const p=await b.newPage({viewport:{width:390,height:1000}});
  await p.goto('file:///C:/Projects/refactoring/couturebook/soberem-za-vas.html',{waitUntil:'domcontentloaded'});
  await p.evaluate(()=>document.fonts.ready);
  await p.locator('.two-col details').evaluateAll(ns=>ns.forEach(n=>n.open=true));
  for(const width of [390,320]){
   await p.setViewportSize({width,height:1000});
   console.log(await p.evaluate(()=>({width:innerWidth,styles:['.two-col .plist li > span','.two-col .plist li > b','.two-col > div:last-child summary','.two-col .plist small'].map(selector=>{
    const ns=[...document.querySelectorAll(selector)];
    return {selector,count:ns.length,fonts:[...new Set(ns.map(n=>getComputedStyle(n).fontFamily))],weights:[...new Set(ns.map(n=>getComputedStyle(n).fontWeight))]};
   }),overflow:document.documentElement.scrollWidth>innerWidth})));
  }
  await p.setViewportSize({width:390,height:1000});
  await p.addStyleTag({content:'body *{visibility:hidden!important}.two-col,.two-col *{visibility:visible!important}'});
  await p.locator('.two-col').screenshot({path:'output/mobile-pricelist-faq-fontmedium.png'});
 }finally{await b.close()}
})();

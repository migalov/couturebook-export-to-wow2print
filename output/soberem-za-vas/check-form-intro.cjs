const fs = require('fs');
const path = require('path');
const {pathToFileURL} = require('url');
const {chromium} = require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async () => {
 const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try {
 const p = await browser.newPage({viewport:{width:1440,height:1000}});
 await p.goto(pathToFileURL(path.resolve('soberem-za-vas.html')).href, {waitUntil:'domcontentloaded'});
 await p.evaluate(() => document.fonts.ready);
 await p.waitForTimeout(5000);
 const report=[];
 for (const width of [1440,1024,900,899,390]) {
 await p.setViewportSize({width,height:1000});
 await p.evaluate(()=>{document.documentElement.style.scrollBehavior='auto'; document.querySelector('[data-cb-cookie]')?.remove(); window.scrollTo(0,0)});
 await p.waitForTimeout(300);
 const layout = await p.evaluate(()=>{const el=document.querySelector('.form-intro'), wrap=el.parentElement; const ancestors=[];for(let n=el.parentElement;n;n=n.parentElement){const s=getComputedStyle(n);ancestors.push({tag:n.tagName,cls:n.className,overflow:s.overflow,transform:s.transform});}return {top:el.getBoundingClientRect().top+scrollY,height:el.offsetHeight,wrapHeight:wrap.offsetHeight,stickyTop:parseFloat(getComputedStyle(el).top),position:getComputedStyle(el).position,header:document.querySelector('.cb-header')?.getBoundingClientRect().toJSON(),ancestors}});
 const states=[];
 for(const delta of [-80,0,80,180]) {
 await p.evaluate(y=>window.scrollTo(0,y),layout.top-layout.stickyTop+delta);
 await p.waitForTimeout(150);
 states.push(await p.evaluate(()=>({scroll:scrollY,top:document.querySelector('.form-intro').getBoundingClientRect().top,wrapBottom:document.querySelector('.form-wrap').getBoundingClientRect().bottom,headerHeight:getComputedStyle(document.body).getPropertyValue('--header-height')})));
 }
 report.push({width,layout,states});
 if(width===1440) await p.screenshot({path:'output/soberem-za-vas/form-intro-sticky.png'});
 }
 fs.writeFileSync('output/soberem-za-vas/form-intro-sticky.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify(report,null,2));
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

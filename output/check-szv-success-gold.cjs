const assert=require('node:assert/strict');
const {chromium}=require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--ignore-certificate-errors']});try{
 const p=await b.newPage({viewport:{width:390,height:844}});
 await p.goto('file:///C:/Projects/refactoring/couturebook/soberem-za-vas.html',{waitUntil:'domcontentloaded'});
 await p.waitForSelector('#cb-b24-host .b24-form-success',{state:'attached'});
 const result=await p.evaluate(()=>{const host=document.querySelector('#cb-b24-host'),success=host.querySelector('.b24-form-success'),icon=success.querySelector('.b24-form-success-icon'); const probe=document.createElement('div');probe.style.color='var(--color-brown)';host.append(probe);const gold=getComputedStyle(probe).color;probe.remove();return {gold,background:getComputedStyle(success).backgroundColor,check:getComputedStyle(icon,'::after').backgroundColor,mask:getComputedStyle(icon,'::after').maskImage,oldIcon:getComputedStyle(icon).backgroundImage};});
 assert.equal(result.background,result.gold);assert.equal(result.check,result.gold);assert.equal(result.oldIcon,'none');assert.notEqual(result.mask,'none');
 await p.evaluate(()=>{const host=document.querySelector('#cb-b24-host');host.querySelector('.b24-form-content').style.display='none';host.querySelector('.b24-form-success').style.display='block';});
 await p.locator('#cb-b24-host').screenshot({path:'output/szv-success-gold-390.png'});
 console.log('Verified success background and checkmark match site gold:',result.gold);
 }finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});

const fs = require('node:fs');
const {chromium} = require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const dir='output/szv-anchor-audit'; fs.mkdirSync(dir,{recursive:true});
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const report=[];
 for(const [width,height] of [[1280,800],[768,1024],[375,812]]){
  const page=await browser.newPage({viewport:{width,height}});
  const errors=[]; page.on('pageerror',e=>errors.push(e.message));
  await page.goto('file:///C:/Projects/refactoring/couturebook/soberem-za-vas.html',{waitUntil:'load',timeout:60000});
  await page.waitForTimeout(2000);
  await page.evaluate(()=>document.querySelectorAll('.cookie-container').forEach(e=>e.remove()));
  await page.screenshot({path:`${dir}/${width}-full.png`,fullPage:true});
  const links=await page.locator('.cb-szv a[href^="#"]').evaluateAll(es=>es.map(e=>({text:e.textContent.trim(),href:e.getAttribute('href'),id:e.id,cls:e.className})));
  const checks=[];
  async function measure(){return page.evaluate(()=>{
   const rect=e=>{const r=e.getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:r.height}};
   return {scrollY,hash:location.hash,header:rect(document.querySelector('.cb-header')),topMenu:rect(document.querySelector('.cb-head-logo-user')),headerVar:getComputedStyle(document.body).getPropertyValue('--header-height'),targets:['ceny','zayavka','card'].map(id=>{const e=document.getElementById(id);return {id,...rect(e),margin:getComputedStyle(e).scrollMarginTop,heading:e.querySelector('h2,h3')?rect(e.querySelector('h2,h3')):null}})};
  });}
  for(let i=0;i<links.length;i++){
   const a=page.locator('.cb-szv a[href^="#"]').nth(i);
   if(await a.getAttribute('tabindex')==='-1'){
    await page.locator('#ceny').scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
   }
   if(!await a.isVisible() || await a.getAttribute('tabindex')==='-1'){checks.push({link:links[i],skipped:'hidden'});continue;}
   await a.click(); await page.waitForTimeout(1800);
   checks.push({link:links[i],...await measure()});
   await page.screenshot({path:`${dir}/${width}-link-${i}.png`});
  }
  await page.locator('#c-go').click(); await page.waitForTimeout(1800);
  checks.push({button:'c-go',...await measure()});
  await page.locator('.tab').nth(1).click(); await page.waitForTimeout(1800);
  checks.push({button:'tab-1',...await measure()});
  await page.screenshot({path:`${dir}/${width}-tab.png`});
  report.push({width,height,errors,checks});
  await page.close();
 }
 fs.writeFileSync(`${dir}/report.json`,JSON.stringify(report,null,2));
 console.log(JSON.stringify(report)); await browser.close();
})();

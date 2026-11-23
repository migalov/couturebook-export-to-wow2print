const fs=require('fs'),path=require('path');
const {chromium}=require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const {pathToFileURL}=require('url');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const report=[];
 try{for(const width of [1440,390])for(const name of ['live','local']){
  const context=await browser.newContext({viewport:{width,height:900}}),page=await context.newPage();const errors=[];
  page.on('pageerror',e=>errors.push(e.stack));
  await page.mouse.move(0,0);
  await page.goto(name==='live'?'https://couturebook.ru/empty':pathToFileURL(path.resolve('empty.html')).href,{waitUntil:'load'});
  await page.waitForTimeout(2500);await page.evaluate(()=>document.fonts.ready);
  const data=await page.evaluate(()=>({bodyStyle:document.body.getAttribute('style'),bodyPadding:getComputedStyle(document.body).padding,bodyMargin:getComputedStyle(document.body).margin,bodyBefore:{content:getComputedStyle(document.body,'::before').content,height:getComputedStyle(document.body,'::before').height},content:document.querySelector('.content-html-source').textContent.trim(),controls:[...document.querySelectorAll('.cb-header input')].map(e=>({id:e.id,type:e.type})),developerBadge:[...document.querySelectorAll('a')].filter(e=>/Разработано/.test(e.parentElement.textContent)&&e.parentElement.textContent.length<70).map(e=>({text:e.parentElement.textContent,href:e.href}))}));
  await page.screenshot({path:`output/empty-template-audit/${name}-${width}-stable.png`,fullPage:true});
  await page.locator('.cookie-container .agree-button').click();await page.waitForTimeout(1300);
  data.cookieClosed=!(await page.locator('.cookie-container').isVisible());
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForTimeout(1300);data.cookiePersists=!(await page.locator('.cookie-container').isVisible());
  data.errors=errors;data.width=width;data.name=name;report.push(data);console.log(name,width,JSON.stringify(data));await context.close();
 }}finally{fs.writeFileSync('output/empty-template-audit/followup.json',JSON.stringify(report,null,2));await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

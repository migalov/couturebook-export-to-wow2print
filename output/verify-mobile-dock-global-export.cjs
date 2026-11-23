const fs=require('node:fs');
const assert=require('node:assert/strict');
const {chromium}=require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const results=[];
 try{
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  await page.addInitScript(()=>{window.__cbChatPositioning=true});
  await page.goto('file:///C:/Projects/refactoring/couturebook/soberem-za-vas.html',{waitUntil:'domcontentloaded'});
  const dock=page.locator('#dock'),nav=page.locator('.cb-prehead-menu'),cookie=page.locator('[data-cb-cookie]');
  const chat=page.locator('.b24-widget-button-wrapper [data-b24-crm-button-block-button]');
  await chat.waitFor({timeout:30000});
  await page.evaluate(()=>{window.__cbChatPositioning=false;document.querySelector('link[href="couturebook-shell.css"]').remove()});
  await page.addStyleTag({content:fs.readFileSync('couturebook-shell.css','utf8').split('/* Move the entire Bitrix launcher')[0]});
  await page.addStyleTag({path:'output/mobile-chat-export/couturebook-mobile-chat.css'});
  await page.addScriptTag({path:'output/mobile-chat-export/couturebook-mobile-chat.js'});
  await page.evaluate(()=>document.fonts.ready);
  async function check(label,visible,navVisible=true){
   await page.waitForTimeout(350);
   assert.equal(await dock.evaluate(n=>!n.inert),visible,label+': dock visibility');
   assert.equal(await dock.getAttribute('aria-hidden'),visible?'false':'true');
   assert.equal(await dock.locator('a').getAttribute('tabindex'),visible?'0':'-1');
   let edge=844;
   const bands=[];
   for(const loc of [navVisible?nav:null,visible?dock:null,cookie]){
    if(!loc||await loc.isHidden())continue;
    const box=await loc.boundingBox();
    assert(Math.abs(box.y+box.height-edge)<1,label+': band gap/overlap '+JSON.stringify(box)+' expected bottom '+edge);
    bands.push(box);edge=box.y;
   }
   const button=await chat.boundingBox();
   assert(Math.abs(button.y+button.height+12-edge)<1,label+': chat overlap');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
   results.push({label,visible,bands,chat:button});
  }
  async function content(){await page.locator('.hero').evaluate(n=>window.scrollTo(0,n.getBoundingClientRect().bottom+scrollY+10));}
  await check('hero',false);
  await content();await check('after hero with cookie',true);
  await page.screenshot({path:'output/mobile-dock-cookie-chat.png'});
  await page.locator('.agree-button').click();await check('cookie dismissed',true);
  await page.screenshot({path:'output/mobile-dock-chat.png'});
  await dock.screenshot({path:'output/mobile-dock-panel.png'});
  await page.locator('#t-premium').evaluate(n=>n.click());await content();await check('collection changed',true);
  assert.equal((await page.locator('#dock-price').textContent()).replace(/\D/g,''),'3990');
  await nav.evaluate(n=>n.style.display='none');await check('without bottom navigation',true,false);
  await nav.evaluate(n=>n.style.display='');await check('navigation restored',true);
  await page.locator('#zayavka').evaluate(n=>window.scrollTo(0,n.getBoundingClientRect().top+scrollY-400));await check('form entering viewport',false);
  await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));await check('after form',false);
  await content();await check('return above form',true);
  await page.setViewportSize({width:320,height:844});await content();await check('320 px',true);
  await page.setViewportSize({width:768,height:844});await page.waitForTimeout(200);assert.equal(await dock.isVisible(),false);assert.equal(await dock.evaluate(n=>n.inert),true);
  results.push({label:'tablet hidden',visible:false});
  fs.writeFileSync('output/mobile-dock-global-export-verification.json',JSON.stringify(results,null,2));
  console.log(JSON.stringify(results.map(r=>({label:r.label,visible:r.visible}))));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

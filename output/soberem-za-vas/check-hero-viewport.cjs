const { chromium } = require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async () => {
 const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try {
 const page = await browser.newPage({ignoreHTTPSErrors:true});
 await page.goto('file:///C:/Projects/refactoring/couturebook/soberem-za-vas.html',{waitUntil:'load',timeout:60000});
 await page.evaluate(() => document.fonts.ready);
 for (const [width,height] of [[1440,900],[1920,1080],[1280,720],[1024,768],[390,844]]) {
  await page.setViewportSize({width,height});
  await page.waitForTimeout(250);
  console.log(await page.evaluate(() => { const r=document.querySelector('.cb-szv .hero').getBoundingClientRect(); const t=document.querySelector('.hero-txt'); return {width:innerWidth,height:innerHeight,top:r.top,bottom:r.bottom,heroHeight:r.height,textHeight:t.clientHeight,textScroll:t.scrollHeight,overflow:document.documentElement.scrollWidth>innerWidth}; }));
 }
 await page.setViewportSize({width:1440,height:900});
 await page.waitForTimeout(200);
 await page.screenshot({path:'output/soberem-za-vas/hero-viewport.png'});
 } finally { await browser.close(); }
})();

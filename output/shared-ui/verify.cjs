const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');
const { chromium } = require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = process.cwd();
const server = http.createServer((req, res) => {
  const file = path.resolve(root, '.' + decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
  fs.readFile(file, (err, data) => {
    if (err) return res.writeHead(404).end();
    res.setHeader('Content-Type', ({'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript'})[path.extname(file)] || 'application/octet-stream');
    res.end(data);
  });
});
(async () => {
  await new Promise(resolve => server.listen(8792, '127.0.0.1', resolve));
  const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  const results = [];
  try {
    for (const file of ['empty.html','new-year.html','s-nami-komfortno.html','soberem-za-vas.html','story-banner-page.html']) {
      const context = await browser.newContext();
      const page = await context.newPage();
      // No CRM form requests or analytics during cookie verification.
      await page.route(/bitrix24\.ru.*\/crm\/form\//, route => route.abort());
      await page.goto('http://127.0.0.1:8792/' + file, {waitUntil:'domcontentloaded'});
      await page.locator('[data-cb-cookie]').waitFor({state:'visible'});
      assert.equal(await page.locator('.cb-main-menu-level-one > li > a[href="https://couturebook.ru/happy-new-year"]').count(), 1);
      assert.equal(await page.locator('.cb-main-menu-dropdown a[href="https://couturebook.ru/happy-new-year"]').count(), 1);
      assert.equal(await page.locator('.cb-preheader-notification').count(), 0);
      assert.equal(await page.locator('.cb-footer a[href="https://couturebook.ru/new-year"]').count(), 0);
      for (const width of [320,390,1440]) {
        await page.setViewportSize({width,height:900});
        const box = await page.locator('[data-cb-cookie] > .container').boundingBox();
        assert(box && box.x >= 0 && box.x + box.width <= width && box.y >= 0 && box.y + box.height <= 900, `${file} ${width}: notice outside viewport`);
      }
      if(file === 'empty.html') {
        await page.screenshot({path:'output/shared-ui/desktop.png'});
        await page.setViewportSize({width:390,height:844});
        await page.screenshot({path:'output/shared-ui/mobile.png'});
      }
      await page.getByRole('button',{name:'Я согласен',exact:true}).click();
      assert(await page.locator('[data-cb-cookie]').isHidden());
      const cookie = (await context.cookies()).find(c => c.name === 'agreeCookie');
      assert(cookie && cookie.value === '1');
      await page.reload({waitUntil:'domcontentloaded'});
      assert(await page.locator('[data-cb-cookie]').isHidden());
      const loaders = await page.locator('script[src*="/crm/site_button/loader_"]').count();
      assert.equal(loaders,1);
      await page.addScriptTag({path:'couturebook-shell.js'});
      assert.equal(await page.locator('script[src*="/crm/site_button/loader_"]').count(),1);
      results.push({file,widths:[320,390,1440],cookieDismissed:true,cookiePersists:true,chatLoaderCount:loaders});
      await context.close();
    }
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:8792/empty.html',{waitUntil:'domcontentloaded'});
    let chatRendered = false;
    try { await page.locator('.b24-widget-button-wrapper').waitFor({state:'visible',timeout:25000}); chatRendered = true; } catch {}
    results.push({chatRendered});
    if(chatRendered) {
      await page.locator('.agree-button').click();
      await page.waitForTimeout(3000);
      await page.screenshot({path:'output/shared-ui/chat.png'});
    }
    await context.close();
    fs.writeFileSync('output/shared-ui/verification.json',JSON.stringify(results,null,2));
    console.log(JSON.stringify(results,null,2));
  } finally { await browser.close(); server.close(); }
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});

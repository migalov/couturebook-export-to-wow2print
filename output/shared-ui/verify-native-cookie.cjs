const fs = require('node:fs');
const assert = require('node:assert/strict');
const {chromium} = require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

(async () => {
  const browser = await chromium.launch({executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true});
  const results = [];
  try {
    const source = fs.readFileSync('index.html', 'utf8');
    const start = source.indexOf('<div class="cookie-container px-5">');
    const end = source.indexOf('<script type="text/javascript">', start);
    const markup = source.slice(start, end);
    assert(markup.includes('agree-button'));
    const page = await browser.newPage();
    await page.setContent('<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:0}.cb-prehead-menu{position:fixed;bottom:0;left:0;right:0;height:42px}.ny-sticky-actions{position:fixed;bottom:42px;left:0;right:0;height:70px}</style><nav class="cb-prehead-menu">Главная — Каталог — Коллекции</nav><nav class="ny-sticky-actions">Выбрать фотокнигу — Соберем за вас</nav>' + markup);
    await page.addStyleTag({path: 'couturebook-home-assets/couturebook.ru/css/5.1.5.81/2c850972fcd74db13e63e9247a8de1b0.css'});
    await page.addStyleTag({path: 'output/mobile-chat-export/couturebook-cookie.css'});
    await page.addStyleTag({path: 'output/mobile-chat-export/couturebook-mobile-chat.css'});
    await page.addScriptTag({path: 'output/mobile-chat-export/couturebook-mobile-chat.js'});
    for (const width of [320, 390, 768, 992, 1440]) {
      await page.setViewportSize({width, height: 900});
      await page.waitForTimeout(100);
      const cookie = page.locator('.cookie-container');
      assert.equal(await page.locator('.cb-cookie').count(), 0);
      const box = await cookie.locator('> .container').boundingBox();
      assert(box.x >= 0 && box.x + box.width <= width);
      assert(box.y >= 0 && box.y + box.height <= 900);
      assert(await cookie.evaluate(node => node.scrollWidth <= node.clientWidth));
      assert(await cookie.locator('> .container').evaluate(node => node.scrollWidth <= node.clientWidth));
      assert((await cookie.locator('.agree-button').boundingBox()).height >= 44);
      if (width <= 992) {
        const actions = await page.locator('.ny-sticky-actions').boundingBox();
        const outer = await cookie.boundingBox();
        assert(Math.abs(outer.y + outer.height - actions.y) < 1);
      }
      if (width === 390) await page.screenshot({path: 'output/shared-ui/native-cookie-mobile.png'});
      results.push({width, nativeCookieMarkup: true, withinViewport: true});
    }
    await page.setViewportSize({width: 390, height: 900});
    await page.locator('.cookie-container .agree-button').evaluate(node => node.addEventListener('click', () => node.closest('.cookie-container').remove()));
    await page.locator('.agree-button').click();
    await page.waitForTimeout(100);
    assert.equal(await page.evaluate(() => document.documentElement.style.getPropertyValue('--cb-chat-bottom')), '124px');
    fs.writeFileSync('output/shared-ui/native-cookie-verification.json', JSON.stringify(results, null, 2));
    console.log(JSON.stringify(results, null, 2));
  } finally { await browser.close(); }
})().catch(error => {console.error(error); process.exitCode = 1;});

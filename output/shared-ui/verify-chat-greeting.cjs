const fs = require('node:fs');
const assert = require('node:assert/strict');
const {chromium} = require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

(async () => {
  const browser = await chromium.launch({executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true});
  const results = [];
  try {
    const page = await browser.newPage({viewport: {width: 390, height: 844}});
    await page.route(/bitrix24\.ru.*\/crm\/form\//, route => route.abort());
    await page.goto('file:///' + process.cwd().replaceAll('\\', '/') + '/new-year.html');
    const popup = page.locator('.b24-widget-button-wrapper .b24-widget-button-popup');
    await popup.waitFor({state: 'attached', timeout: 30000});
    // Show Bitrix's real greeting immediately, without waiting for its timer.
    await popup.evaluate(node => { node.style.display = 'block'; node.style.opacity = '1'; });
    for (const [width, height] of [[320, 844], [375, 667], [390, 844], [540, 720], [768, 844], [992, 844], [667, 375]]) {
      await page.setViewportSize({width, height});
      await page.waitForTimeout(400);
      const rect = await popup.boundingBox();
      assert(rect.x >= 11 && rect.x + rect.width <= width - 11, `horizontal clipping: ${width}`);
      assert(rect.y >= 11 && rect.y + rect.height <= height - 11, `vertical clipping: ${width}x${height}`);
      assert(await popup.evaluate(node => node.scrollWidth <= node.clientWidth), `text overflow: ${width}`);
      const close = await popup.locator('[data-b24-hello-btn-hide]').boundingBox();
      assert(close.width === 44 && close.height === 44);
      results.push({width, height, greetingWithinViewport: true, noHorizontalTextOverflow: true});
    }
    await page.setViewportSize({width: 390, height: 844});
    await page.locator('.ny-features').evaluate(node => window.scrollTo(0, node.getBoundingClientRect().top + scrollY + 100));
    await page.waitForTimeout(500);
    const rect = await popup.boundingBox();
    assert(rect.y >= 11, 'greeting above viewport with full bottom stack');
    await page.screenshot({path: 'output/shared-ui/chat-greeting-mobile.png'});
    const oldCSS = fs.readFileSync('couturebook-shell.css', 'utf8').split('/* Move the entire Bitrix launcher')[1];
    assert(fs.readFileSync('output/mobile-chat-export/couturebook-mobile-chat.css', 'utf8').endsWith(oldCSS));
    fs.writeFileSync('output/shared-ui/chat-greeting-verification.json', JSON.stringify(results, null, 2));
    console.log(JSON.stringify(results, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

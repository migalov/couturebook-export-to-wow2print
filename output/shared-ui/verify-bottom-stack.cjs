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
    await page.locator('.b24-widget-button-wrapper').waitFor({timeout: 30000});
    const nav = page.locator('.cb-prehead-menu');
    const actions = page.locator('.ny-sticky-actions');
    const cookie = page.locator('[data-cb-cookie]');
    const launcher = page.locator('.b24-widget-button-wrapper [data-b24-crm-button-block-button]');
    async function check(label, visibleActions, visibleNav = true) {
      await page.waitForTimeout(500);
      assert.equal(await actions.evaluate(node => !node.inert), visibleActions);
      let edge = 844;
      for (const node of [visibleNav ? nav : null, visibleActions ? actions : null, cookie]) {
        if (!node || await node.isHidden()) continue;
        const box = await node.boundingBox();
        assert(Math.abs(box.y + box.height - edge) < 1, label + ': gap/overlap');
        edge = box.y;
      }
      const button = await launcher.boundingBox();
      assert(Math.abs(button.y + button.height + 12 - edge) < 1, label + ': chat offset');
      results.push({label, contiguous: true});
    }
    await check('hero: actions hidden', false);
    await page.locator('.ny-features').evaluate(node => window.scrollTo(0, node.getBoundingClientRect().top + scrollY + 100));
    await check('content: all four blocks', true);
    await page.screenshot({path: 'output/shared-ui/bottom-stack-mobile.png'});
    // Prove the standalone export works with CMS-owned cookie/chat handlers.
    await page.addInitScript(() => { window.__cbChatPositioning = true; });
    await page.reload();
    await launcher.waitFor({timeout: 30000});
    await page.evaluate(() => {
      window.__cbChatPositioning = false;
      document.querySelector('link[href="couturebook-shell.css"]').remove();
    });
    await page.addStyleTag({path: 'output/mobile-chat-export/couturebook-mobile-chat.css'});
    // Cookie appearance remains supplied by the CMS in production.
    const base = fs.readFileSync('couturebook-shell.css', 'utf8').split('/* Move the entire Bitrix launcher')[0];
    await page.addStyleTag({content: base});
    await page.addScriptTag({path: 'output/mobile-chat-export/couturebook-mobile-chat.js'});
    await page.locator('.ny-features').evaluate(node => window.scrollTo(0, node.getBoundingClientRect().top + scrollY + 100));
    await check('standalone export', true);
    await page.locator('.agree-button').click();
    await check('cookie dismissed', true);
    await nav.evaluate(node => node.style.display = 'none');
    await check('navigation hidden', true, false);
    await nav.evaluate(node => node.style.display = '');
    await page.locator('.ny-community-card--subscribe').evaluate(node => window.scrollTo(0, node.getBoundingClientRect().top + scrollY - 400));
    await check('subscription: actions leave viewport', false);
    fs.writeFileSync('output/shared-ui/bottom-stack-verification.json', JSON.stringify(results, null, 2));
    console.log(JSON.stringify(results, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

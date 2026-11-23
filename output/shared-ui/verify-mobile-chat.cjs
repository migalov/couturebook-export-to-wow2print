const fs = require('node:fs');
const assert = require('node:assert/strict');
const { chromium } = require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

(async () => {
  const browser = await chromium.launch({executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true});
  const results = [];
  try {
    const page = await browser.newPage({viewport: {width: 390, height: 844}});
    await page.route(/bitrix24\.ru.*\/crm\/form\//, route => route.abort());
    await page.goto('file:///' + process.cwd().replaceAll('\\', '/') + '/empty.html');
    const launcher = page.locator('.b24-widget-button-wrapper [data-b24-crm-button-block-button]');
    await launcher.waitFor({timeout: 30000});
    const bounds = () => launcher.boundingBox();
    for (const width of [320, 390, 768, 992]) {
      await page.setViewportSize({width, height: 844});
      await page.waitForTimeout(400);
      const button = await bounds();
      const cookie = await page.locator('[data-cb-cookie]').boundingBox();
      assert(button.x >= 0 && button.x + button.width <= width - 10);
      assert(button.y + button.height <= cookie.y - 10, `cookie overlap at ${width}`);
      assert(Math.abs(button.width - 48) < 1);
      await launcher.click();
      await page.waitForTimeout(450);
      const items = await page.locator('.b24-widget-button-wrapper .b24-widget-button-social-item').all();
      assert.equal(items.length, 3);
      let previous = button.y;
      for (const item of items) {
        const box = await item.boundingBox();
        assert(box.width === 44 && box.height === 44);
        assert(Math.abs(box.x + box.width - button.x - button.width) < 1);
        assert(box.y + box.height <= previous - 7);
        assert(box.y >= 0, `channel clipped at ${width}`);
        previous = box.y;
      }
      if (width === 390) await page.screenshot({path: 'output/shared-ui/chat-mobile-expanded.png'});
      await launcher.click();
      results.push({width, cookieCleared: true, rightAlignedChannels: 3, launcherSize: 48, channelSize: 44});
    }
    await page.setViewportSize({width: 390, height: 844});
    await page.evaluate(() => {
      const actions = document.createElement('nav');
      actions.id = 'chat-test-actions';
      actions.className = 'ny-sticky-actions';
      actions.style.cssText = 'position:fixed;bottom:99px;left:0;right:0;height:80px;background:#fff';
      actions.textContent = 'Выбрать фотокнигу — Соберем за вас';
      document.body.append(actions);
    });
    for (let mask = 0; mask < 8; mask++) {
      await page.evaluate(mask => {
        document.querySelector('.cb-prehead-menu').style.display = mask & 1 ? '' : 'none';
        document.querySelector('#chat-test-actions').inert = !(mask & 2);
        document.querySelector('#chat-test-actions').style.visibility = mask & 2 ? '' : 'hidden';
        document.querySelector('[data-cb-cookie]').hidden = !(mask & 4);
      }, mask);
      await page.waitForTimeout(350);
      let edge = 844;
      for (const [bit, selector] of [[1, '.cb-prehead-menu'], [2, '#chat-test-actions'], [4, '[data-cb-cookie]']]) {
        if (!(mask & bit)) continue;
        const rect = await page.locator(selector).boundingBox();
        assert(Math.abs(rect.y + rect.height - edge) < 1, `gap or overlap in stack ${mask}: ${selector}`);
        edge = rect.y;
      }
      const button = await bounds();
      assert(Math.abs(button.y + button.height + 12 - edge) < 1, `chat gap in stack ${mask}`);
    }
    await page.locator('#chat-test-actions').evaluate(node => node.remove());
    results.push({stackCombinationsWithoutGaps: 8});
    await page.locator('.agree-button').click();
    await page.waitForTimeout(400);
    const nav = await page.locator('.cb-prehead-menu').boundingBox();
    const withoutCookie = await bounds();
    assert(withoutCookie.y + withoutCookie.height <= nav.y - 10);
    await page.evaluate(() => {
      const bar = document.createElement('div');
      bar.id = 'chat-test-bar';
      bar.style.cssText = 'position:fixed;bottom:42px;left:0;right:0;height:70px;background:#eee;transition:transform 200ms';
      bar.textContent = 'Дополнительная нижняя панель';
      document.body.append(bar);
    });
    await page.waitForTimeout(400);
    const bar = page.locator('#chat-test-bar');
    const barBox = await bar.boundingBox();
    const aboveBar = await bounds();
    assert(aboveBar.y + aboveBar.height <= barBox.y - 10);
    await bar.evaluate(node => node.style.height = '110px');
    await page.waitForTimeout(400);
    assert((await bounds()).y < aboveBar.y - 30);
    await bar.evaluate(node => node.style.transform = 'translateY(200px)');
    await page.waitForTimeout(600);
    assert(Math.abs((await bounds()).y - withoutCookie.y) < 1);
    await bar.evaluate(node => node.remove());
    await page.addScriptTag({path: 'couturebook-shell.js'});
    assert.equal(await page.locator('script[src*="/crm/site_button/loader_"]').count(), 1);
    await page.screenshot({path: 'output/shared-ui/chat-mobile-collapsed.png'});
    await page.emulateMedia({reducedMotion: 'reduce'});
    assert.equal(await page.locator('.b24-widget-button-wrapper').evaluate(node => getComputedStyle(node).transitionDuration), '0s');
    await page.setViewportSize({width: 1440, height: 900});
    await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => document.documentElement.style.getPropertyValue('--cb-chat-bottom')), '');
    results.push({dynamicPanel: true, resizePanel: true, animatedPanelExit: true, cookieDismissed: true, reducedMotion: true, desktopReset: true, duplicateLoader: false});
    fs.writeFileSync('output/shared-ui/mobile-chat-verification.json', JSON.stringify(results, null, 2));
    console.log(JSON.stringify(results, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

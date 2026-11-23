const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

(async () => {
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const results = [];
  try {
    const page = await browser.newPage();
    await page.goto('file:///C:/Projects/refactoring/couturebook/soberem-za-vas.html', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#t-light');
    await page.evaluate(async () => {
      document.querySelectorAll('.cb-szv img').forEach(image => image.loading = 'eager');
      await document.fonts.ready;
    });
    await page.waitForTimeout(3000);
    for (const width of [1920, 390, 768, 320, 901]) {
      await page.setViewportSize({ width, height: 1080 });
      await page.evaluate(() => window.scrollTo(0, 0));
      const result = await page.evaluate(() => ({
        width: innerWidth,
        documentWidth: document.documentElement.scrollWidth,
        sections: [...document.querySelectorAll('.cb-szv > section')].map(section => {
          const style = getComputedStyle(section);
          const rect = section.getBoundingClientRect();
          return { id: section.getAttribute('aria-labelledby') || 'hero', top: rect.top + scrollY, height: rect.height, paddingTop: parseFloat(style.paddingTop), paddingBottom: parseFloat(style.paddingBottom) };
        }),
      }));
      const space = width >= 900 ? 112 : 56;
      for (const section of result.sections) {
        const top = ['hero', 'h-gift', 'h-inc', 'h-team', 'h-more'].includes(section.id) ? 0 : space;
        const bottom = ['hero', 'h-team'].includes(section.id) || (section.id === 'h-gift' && width >= 900) ? 0 : space;
        if (section.paddingTop !== top || section.paddingBottom !== bottom) throw Error(`Incorrect spacing at ${width}: ${JSON.stringify(section)}`);
      }
      if (result.documentWidth !== width) throw Error(`Horizontal overflow at ${width}`);
      results.push(result);
      if ([1920, 390].includes(width)) {
        const overlayStyle = await page.addStyleTag({ content: '.cookie-container,[data-cb-cookie],.b24-widget-button-wrapper,.cb-prehead-menu { visibility:hidden!important; }' });
        await page.locator('.cb-szv').screenshot({ path: path.join(__dirname, `after-${width}.jpg`), type: 'jpeg', quality: 80 });
        await page.locator('section[aria-labelledby="h-path"]').screenshot({ path: path.join(__dirname, `paths-${width}.png`) });
        await page.locator('#ceny').screenshot({ path: path.join(__dirname, `calculator-${width}.png`) });
        await overlayStyle.evaluate(node => node.remove());
      }
    }
    fs.writeFileSync(path.join(__dirname, 'checks.json'), JSON.stringify(results, null, 2));
    console.log('PASS: PDF section spacing and no horizontal overflow at 1920, 390, 768, 320, 901 px.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

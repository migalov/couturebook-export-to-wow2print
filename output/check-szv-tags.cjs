const fs = require('node:fs');
const { chromium } = require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async () => {
  const mode = process.argv[2];
  const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe', headless:true});
  const report = [];
  try {
    for (const width of [1920, 768, 390, 320]) {
      const page = await browser.newPage({viewport:{width,height:900}, reducedMotion:'reduce'});
      await page.route(/^https?:/, route => route.abort());
      await page.goto('file:///C:/Projects/refactoring/couturebook/soberem-za-vas.html');
      await page.evaluate(() => document.fonts.ready);
      const data = await page.evaluate(() => {
        const root = document.querySelector('.cb-szv');
        return { overflow:document.documentElement.scrollWidth > innerWidth, items:[...root.querySelectorAll('b, .text-accent')].map(n => {
          const s = getComputedStyle(n), r = n.getBoundingClientRect();
          return {text:n.textContent, font:s.fontFamily, weight:s.fontWeight, size:s.fontSize, line:s.lineHeight, color:s.color, display:s.display, margin:s.margin, x:r.x, y:r.y, width:r.width, height:r.height};
        })};
      });
      report.push({width,...data});
      if (mode === 'after') {
        if (await page.locator('.cb-szv b').count()) throw new Error('Remaining b tags');
        for (const [id, value] of [['light','1490'],['premium','3990'],['heritage','4990']]) {
          await page.locator('#t-' + id).click();
          const price = await page.locator('#c-price').textContent();
          if (price.replace(/\D/g,'') !== value) throw new Error('Wrong price: '+id+' '+price);
        }
        await page.locator('#t-light').click();
      }
      await page.screenshot({path:`output/szv-tags-${mode}-${width}.png`, fullPage:true});
      await page.close();
    }
    fs.writeFileSync(`output/szv-tags-${mode}.json`,JSON.stringify(report,null,2));
    console.log(mode, report.map(x=>({width:x.width,count:x.items.length,overflow:x.overflow})));
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

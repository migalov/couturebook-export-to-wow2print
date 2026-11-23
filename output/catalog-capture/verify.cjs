const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async () => {
 const browser = await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try {
  const page = await browser.newPage({viewport:{width:1440,height:1000}});
  const errors = [], failures = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('requestfailed', req => {if(req.url().startsWith('file:')) failures.push(req.url());});
  // Verify the snapshot without any network access.
  await page.route(/^https?:/, route => route.abort());
  await page.goto(pathToFileURL(path.resolve('catalog.html')).href);
  await page.waitForTimeout(300);
  const cards = page.locator('.cb-catalog-content .cb-product-card');
  const initial = await cards.count();
  if (initial !== 48) throw Error('Expected 48 cards, got '+initial);
  const light = page.locator('.cb-filter-checkbox input[value="legkaya-light"]');
  const travel = page.locator('.cb-filter-checkbox input[value="puteshestviya"]');
  await light.click(); await page.waitForTimeout(150);
  const lightCount = await cards.count();
  if (lightCount !== 13) throw Error('Light filter: '+lightCount);
  await travel.click(); await page.waitForTimeout(150);
  const intersection = await cards.count();
  if (intersection !== 7) throw Error('Intersection: '+intersection);
  await light.click(); await page.waitForTimeout(150);
  const travelCount = await cards.count();
  if (travelCount !== 16) throw Error('Travel filter: '+travelCount);
  await travel.click(); await page.waitForTimeout(150);
  if (await cards.count() !== 48) throw Error('Reset did not restore full catalog');
  await page.evaluate(async()=>{
   const imgs = [...document.querySelectorAll('.cb-catalog-content img')];
   imgs.forEach(img=>img.loading='eager');
   await Promise.all(imgs.map(img=>img.decode().catch(()=>{})));
   await document.fonts.ready;
  });
  const brokenImages = await page.locator('.cb-catalog-content img').evaluateAll(imgs=>imgs.filter(img=>!img.naturalWidth).map(img=>img.src));
  await page.screenshot({path:'output/catalog-capture/catalog-desktop.png'});
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:'output/catalog-capture/catalog-mobile.png'});
  const mobile = await page.evaluate(()=>({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,cards:document.querySelectorAll('.cb-catalog-content .cb-product-card').length}));
  const result={initial,lightCount,intersection,travelCount,restored:await cards.count(),brokenImages,errors,failures,mobile};
  fs.writeFileSync('output/catalog-capture/verification.json',JSON.stringify(result,null,2));
  console.log(JSON.stringify(result));
  if(brokenImages.length||errors.length||failures.length) throw Error('Snapshot has broken local resources or browser exceptions');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});

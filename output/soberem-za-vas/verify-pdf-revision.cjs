const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async () => {
  const dest=path.resolve('output/soberem-za-vas/pdf-revision');
  const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  try {
    const page=await browser.newPage();
    const errors=[]; page.on('pageerror',e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve('soberem-za-vas.html')).href,{waitUntil:'domcontentloaded'});
    await page.waitForTimeout(8000);
    await page.evaluate(async()=>{document.querySelectorAll('.cb-szv img').forEach(im=>im.loading='eager');await document.fonts.ready;});
    const sizes=[];
    for (const width of [1920,390,768,320]) {
      await page.setViewportSize({width,height:1000});
      await page.evaluate(()=>window.scrollTo(0,0));
      await page.waitForTimeout(250);
      sizes.push(await page.evaluate(()=>{
        const r=document.querySelector('.cb-szv');
        const ids=[...r.querySelectorAll('[id]')].map(n=>n.id);
        return {width:innerWidth,docWidth:document.documentElement.scrollWidth,rootWidth:r.clientWidth,
          containers:[...r.querySelectorAll('section>.w')].map(n=>({section:n.closest('section').className,width:n.getBoundingClientRect().width,x:n.getBoundingClientRect().x})),
          missingImages:[...r.querySelectorAll('img')].filter(im=>!im.naturalWidth).map(im=>im.getAttribute('src')),
          duplicateIds:ids.filter((id,i)=>ids.indexOf(id)!==i),h1:document.querySelectorAll('h1').length,
          brokenAnchors:[...r.querySelectorAll('a[href^="#"]')].filter(a=>!document.getElementById(a.hash.slice(1))).map(a=>a.hash)};
      }));
      if(width===1920||width===390) {
        await page.screenshot({path:path.join(dest,`v2-viewport-${width}.png`)});
        await page.locator('.cb-szv').screenshot({path:path.join(dest,`v2-full-${width}.jpg`),type:'jpeg',quality:75});
      }
    }
    const prices=[];
    for(const [tab,expected] of [[0,[1490,2690,2990]],[1,[3990]],[2,[4990]],[3,[2790,3990,5990,7990]]]) {
      await page.locator('.cb-szv [role=tab]').nth(tab).click();
      for(let i=0;i<expected.length;i++) {
        await page.locator('.cb-szv .pg').nth(i).click();
        const price=await page.locator('#c-price').textContent();
        if(Number(price.replace(/\D/g,''))!==expected[i]) throw Error('Incorrect price '+price);
        prices.push(price);
      }
    }
    await page.locator('#c-go').click();
    const plan=await page.locator('#f-plan').inputValue();
    const form=await page.locator('#cb-b24-host .b24-form-field').count();
    await page.setViewportSize({width:1920,height:1080});
    await page.locator('#t-light').click();
    await page.locator('#sl-next').click();
    await page.waitForTimeout(650);
    const gallery=await page.locator('#sl-count').textContent();
    if(gallery!=='2 / 2') throw Error('Gallery did not advance: '+gallery);
    await page.locator('#sl-prev').click();
    await page.waitForTimeout(650);
    const faq=page.locator('.acc details').last();
    await faq.locator('summary').click();
    if(await faq.getAttribute('open')!==null) throw Error('FAQ did not collapse');
    await faq.locator('summary').click();
    const confirmed=await page.evaluate(()=>{
      const r=document.querySelector('.cb-szv');
      return {deadline:r.querySelector('.facts').textContent.includes('до 14 дней'),
        gift:r.querySelector('#gift-go').getAttribute('href'),
        stamping:r.querySelector('.two-col').textContent.includes('3 000 ₽')&&r.querySelector('.two-col').textContent.includes('4 000 ₽'),
        supplied:[...new Set([...r.querySelectorAll('img')].map(im=>im.getAttribute('src')))]};
    });
    if(!confirmed.deadline||!confirmed.stamping||confirmed.gift!=='#zayavka') throw Error('Confirmed content missing');
    const result={sizes,prices,plan,crmFields:form,gallery,confirmed,errors};
    fs.writeFileSync(path.join(dest,'v2-checks.json'),JSON.stringify(result,null,2));
    console.log(JSON.stringify(result));
    if(sizes.some(v=>v.docWidth>v.width+1||v.missingImages.length||v.duplicateIds.length||v.brokenAnchors.length)||errors.length) process.exitCode=1;
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});

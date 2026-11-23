const fs=require('fs');const path=require('path');const {pathToFileURL}=require('url');
const {chromium}=require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{const out=path.resolve('output/soberem-za-vas/book-images');const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
try{const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(pathToFileURL(path.resolve('soberem-za-vas.html')).href,{waitUntil:'domcontentloaded'});await page.locator('[data-cb-cookie]').evaluateAll(nodes=>nodes.forEach(n=>n.remove()));const checks=[];
for(const width of [1440,390]){await page.setViewportSize({width,height:1000});for(const [i,count]of [4,1,1,5].entries()){
 await page.locator('.cb-szv [role=tab]').nth(i).click();await page.locator('#c-sl').scrollIntoViewIfNeeded();
 await page.locator('#c-sl').evaluate(async el=>{await Promise.all([...el.querySelectorAll('img')].map(im=>{im.loading='eager';return im.decode()}))});
 const actual=await page.locator('#c-sl img').count();if(actual!==count)throw Error('Image count '+actual);
 const photos=await page.locator('#c-sl img').evaluateAll(imgs=>imgs.map(im=>({src:im.src,width:im.naturalWidth,height:im.naturalHeight})));
 if(photos.some(im=>!im.width||!im.src.startsWith('https://static0.wow2print.com/')))throw Error('Broken image');
 if(count>1){await page.locator(width>640?'#sl-next':'#sl-dots button:nth-child(2)').click();await page.waitForFunction(()=>document.querySelector('#sl-count').textContent.startsWith('2 /'));await page.locator(width>640?'#sl-prev':'#sl-dots button:first-child').click();await page.waitForFunction(()=>document.querySelector('#sl-count').textContent.startsWith('1 /'));}
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);if(overflow)throw Error('Overflow at '+width);
 await page.locator('.cb-szv .calc-card').count().then(async n=>{if(n)await page.locator('.cb-szv .calc-card').screenshot({path:path.join(out,`gallery-${width}-${i}.png`)});else await page.locator('#c-pic').screenshot({path:path.join(out,`gallery-${width}-${i}.png`)})});
 checks.push({width,tab:i,count,photos,overflow});}}
 const prices=[];for(const[i,values]of [[0,[1490,2690,2990]],[1,[3990]],[2,[4990]],[3,[2790,3990,5990,7990]]]){await page.locator('.cb-szv [role=tab]').nth(i).click();for(const[j,value]of values.entries()){await page.locator('.cb-szv .pg').nth(j).click();const actual=Number((await page.locator('#c-price').textContent()).replace(/\D/g,''));if(actual!==value)throw Error('Price changed');prices.push(actual);}}
 fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify({checks,prices,errors},null,2));console.log(JSON.stringify({viewports:[1440,390],galleryCounts:[4,1,1,5],loadedImages:checks.reduce((sum,c)=>sum+c.count,0),prices,errors}));if(errors.length)process.exitCode=1;
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});


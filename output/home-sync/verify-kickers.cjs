const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const {chromium} = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
	const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
	const results=[];
	try {
		for(const width of [1440,390]) {
			const page=await browser.newPage({viewport:{width,height:900}});
			const errors=[];
			page.on('pageerror',e=>errors.push(e.message));
			await page.route('http://preview.test/**',route=>{
				const file=path.resolve('.','.'+decodeURIComponent(new URL(route.request().url()).pathname));
				if(!file.startsWith(path.resolve('.')+path.sep)||!fs.existsSync(file))return route.fulfill({status:404,body:''});
				const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.svg':'image/svg+xml','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png'}[path.extname(file)];
				return route.fulfill({body:fs.readFileSync(file),contentType:mime||'application/octet-stream'});
			});
			await page.goto('http://preview.test/index.html',{waitUntil:'domcontentloaded'});
			await page.waitForTimeout(2000);
			await page.evaluate(()=>document.fonts.ready);

            const sizes=await page.locator('.home-hero__kicker').evaluateAll(nodes=>nodes.map(el=>({text:el.textContent.trim(),fontSize:getComputedStyle(el).fontSize})));
            assert(sizes.length>1); assert(sizes.every(el=>el.fontSize===sizes[0].fontSize),JSON.stringify(sizes));
            await page.locator('.home-hero__arrow--next').click(); await page.waitForTimeout(500);
            await page.screenshot({path:'output/home-sync/kickers-'+width+'.png'});
            results.push({width,sizes,errors}); await page.close();
        }
        fs.writeFileSync('output/home-sync/kicker-verification.json',JSON.stringify(results,null,2)); console.log(JSON.stringify(results));
    } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

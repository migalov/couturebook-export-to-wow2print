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
			const state=await page.evaluate(()=>({
				overflow:document.documentElement.scrollWidth>innerWidth,
				h1:[...document.querySelectorAll('h1')].map(e=>e.textContent.trim()),
				slides:document.querySelectorAll('.home-hero__slide').length,
				heroReady:!!document.querySelector('[data-hero-initialized]'),
				header:!!document.querySelector('.cbh'),footer:!!document.querySelector('footer'),
				cart:!!document.querySelector('.count-shopping-cart-icon'),city:!!document.querySelector('.change-city-location, .cbh-menu-city'),
				lightFontIssues:[...document.querySelectorAll('.cb-home *, .cb-hero-export *, .cb-certificate *')].filter(e=>getComputedStyle(e).fontWeight==='300' && !getComputedStyle(e).fontFamily.includes(getComputedStyle(document.documentElement).getPropertyValue('--font-unique').trim().split(',')[0].replaceAll('"',''))).slice(0,5).map(e=>({tag:e.tagName,class:e.className,font:getComputedStyle(e).fontFamily})),
				brokenImages:[...document.images].filter(e=>e.getBoundingClientRect().top<900 && e.getBoundingClientRect().bottom>0 && e.currentSrc && e.complete && !e.naturalWidth).map(e=>e.src)
			}));
			console.log(JSON.stringify({state,errors})); assert.equal(state.overflow,false);
			assert.equal(state.slides,10);
			assert(state.heroReady && state.header && state.footer && state.cart);
			assert.equal(state.lightFontIssues.length,0,JSON.stringify(state.lightFontIssues));
			await page.screenshot({path:`output/home-sync/local-${width}.png`});
			const before=await page.locator('.home-hero__slide.is-current').getAttribute('aria-label');
			await page.locator('.home-hero__arrow--next').click();
			await page.waitForTimeout(600);
			const after=await page.locator('.home-hero__slide.is-current').getAttribute('aria-label');
			assert.notEqual(before,after);
			const tabs=page.locator('[data-tab]');
			await tabs.nth(1).click();
			assert.equal(await tabs.nth(1).getAttribute('aria-selected'),'true');
			results.push({width,...state,sliderWorks:true,tabsWork:true,errors});
			await page.close();
		}
		fs.writeFileSync('output/home-sync/verification.json',JSON.stringify(results,null,2)+'\n');
		console.log(JSON.stringify(results,null,2));
	} finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});


const fs = require('node:fs');
const assert = require('node:assert/strict');
const {chromium,devices} = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const current = fs.readFileSync('fotoknigi.js','utf8').trim();
(async () => {
	const browser = await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
	try {
		const report=[];
		for (const mode of ['mobile','desktop']) {
			const context = await browser.newContext(mode==='mobile'?{...devices['iPhone 13']}:{viewport:{width:1440,height:1000}});
			const page = await context.newPage();
			page.setDefaultTimeout(15000);
			page.setDefaultNavigationTimeout(30000);
			const errors=[];page.on('pageerror',e=>errors.push(e.message));
			page.on('response',r=>{if(r.request().resourceType()==='xhr'&&r.url().includes('/fotoknigi'))console.log('ajax',r.status(),r.url());});
			let patched=false;
			await page.route('**/widget-js-*.js',async route=>{
				const response=await route.fetch();
				const original=await response.text();
				let body=original;
				if(original.includes('const promotions =')){
					const start=original.indexOf('/* Enhances the original developer cards');
					assert(start>=0,'Expected catalog entry point');
					const end=original.lastIndexOf('})();');
					body=original.slice(0,start)+current+'\n'+original.slice(end);
					patched=true;
				}
				await route.fulfill({response,body});
			});
			await page.goto('https://couturebook.ru/fotoknigi',{waitUntil:'domcontentloaded'});
			await page.waitForSelector('.cb-catalog-ready');
			assert(patched,'Expected the installed catalog script');
			await page.waitForFunction(()=>document.querySelectorAll('.widget-products__items > [data-catalog-promo]').length===2);
			console.log(mode + ': promos mounted');
			await page.evaluate(()=>document.querySelectorAll('[data-cb-cookie],.cb-cookie').forEach(e=>e.remove()));
			async function checkPromos() {
				const values=await page.locator('[data-catalog-promo]').evaluateAll(nodes=>nodes.map(e=>({key:e.dataset.catalogPromo,parent:e.parentElement.className,display:getComputedStyle(e).display,bg:getComputedStyle(e).backgroundColor,order:Number(e.style.order),width:e.getBoundingClientRect().width,scoped:!!e.closest('.cb-fotoknigi')})));
				assert.equal(values.length,2);
				for(const value of values){assert.equal(value.parent,'widget-products__items');assert(value.scoped);assert.equal(value.display,'flex');assert.notEqual(value.bg,'rgba(0, 0, 0, 0)');}
				assert.deepEqual(values.map(e=>e.order),mode==='mobile'?[7,17]:[11,27]);
				return values;
			}
			const initial=await checkPromos();
			if(mode==='mobile'){
				await page.locator('[data-catalog-promo="gift"]').scrollIntoViewIfNeeded();
				await page.screenshot({path:'output/fotoknigi-cms/mobile-gift-fixed.png'});
				await page.locator('[data-catalog-promo="service"]').scrollIntoViewIfNeeded();
				await page.screenshot({path:'output/fotoknigi-cms/mobile-service-fixed.png'});
				await page.locator('.cb-collection[data-filter-tag="legkaya-light"]').click({force:true});
				console.log(mode + ': filter selected');
				await page.waitForFunction(()=>document.querySelectorAll('.bg-content-site .category-block').length===13);
				await page.waitForFunction(()=>[...document.querySelectorAll('[data-catalog-promo]')].every(e=>e.hidden));
				await page.waitForFunction(()=>document.querySelector('.widget-products').getAttribute('aria-busy')!=='true');
				await page.locator('.cb-filter-reset').evaluate(button=>button.click());
				await page.waitForTimeout(1000);
				console.log('reset state',await page.evaluate(()=>({count:document.querySelectorAll('.bg-content-site .category-block').length,selected:[...document.querySelectorAll('.tags-block input[data-tag]')].filter(e=>e.checked||e.classList.contains('active')).map(e=>e.dataset.tag),promos:[...document.querySelectorAll('[data-catalog-promo]')].map(e=>({hidden:e.hidden,parent:e.parentElement.className,order:e.style.order})),errors:document.querySelector('.cb-catalog-error')?.textContent})));
				await page.waitForFunction(()=>document.querySelectorAll('.bg-content-site .category-block').length>14&&document.querySelectorAll('.widget-products__items > [data-catalog-promo]:not([hidden])').length===2);
				await checkPromos();
				for(const width of [320,390]){
					await page.setViewportSize({width,height:844});
					assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
					await checkPromos();
				}
			}
			assert.deepEqual(errors,[]);
			report.push({mode,initial,ajaxReset:mode==='mobile',errors});
			await context.close();
		}
		fs.writeFileSync('output/fotoknigi-cms/promo-fix-verification.json',JSON.stringify(report,null,2));
		console.log(JSON.stringify(report));
	}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

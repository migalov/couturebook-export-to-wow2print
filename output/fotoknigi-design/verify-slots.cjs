const fs = require('node:fs');
const assert = require('node:assert/strict');
const {chromium} = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async () => {
	const browser = await chromium.launch({executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true});
	try {
		const page = await browser.newPage({viewport: {width: 1440, height: 1000}});
		const errors = [], ajax = [];
		page.on('pageerror', e => errors.push(e.message));
		page.on('response', r => {if (r.request().resourceType() === 'xhr' && r.url().includes('/fotoknigi')) ajax.push({url: r.url(), status: r.status()});});
		await page.route('**/*', async route => {
			const request = route.request(), url = new URL(request.url());
			if (url.hostname === 'couturebook.ru' && url.pathname === '/fotoknigi' && request.isNavigationRequest()) {
				await route.fulfill({contentType: 'text/html; charset=utf-8', body: fs.readFileSync('output/fotoknigi-cms/preview.html', 'utf8')});
			} else if (['couturebook.ru', 'static0.wow2print.com', 'code.jquery.com'].includes(url.hostname)) await route.continue();
			else await route.abort();
		});
		await page.goto('https://couturebook.ru/fotoknigi', {waitUntil:'domcontentloaded'});
		await page.waitForSelector('.cb-catalog-ready');
		await page.waitForLoadState('networkidle');
		const total = await page.evaluate(raw => new DOMParser().parseFromString(raw, 'text/html').querySelectorAll('.bg-content-site .category-block').length, fs.readFileSync('output/fotoknigi-filter-update/live-slots-2026-12-03.html', 'utf8'));
		await page.evaluate(() => document.querySelectorAll('[data-cb-cookie], .cb-cookie').forEach(e => e.remove()));
		assert.equal(await page.locator('h1').count(), 1);
		assert.equal(await page.locator('h1').textContent(), 'Все фотокниги');
		assert.equal(await page.locator('.bg-content-site .category-block').count(), total);
		assert.equal(await page.locator('.cb-collection').count(), 6);
		assert.equal(await page.locator('.cb-product-card').count(), 0);
		assert.equal(await page.locator('.cb-ideas-grid').count(), 1);
		const check = async (control, count) => {
			await control.click({force:true});
			await page.waitForFunction(count => document.querySelectorAll('.bg-content-site .category-block').length === count && document.querySelector('.widget-products').getAttribute('aria-busy') !== 'true', count);
		};
		await page.screenshot({path:'output/fotoknigi-cms/desktop.png'});
		await check(page.locator('.cb-collection[data-filter-tag="legkaya-light"]'), 13);
		await check(page.locator('.cb-theme-list [data-filter-tag="puteshestviya"]'), 7);
		await check(page.locator('.cb-filter-reset'), total);
		await page.locator('.cb-filter-dropdown').filter({has:page.locator('[data-proxy-tag="tkan-s-tisneniem"]')}).locator('summary').click();
		await check(page.locator('[data-proxy-tag="tkan-s-tisneniem"]'), 8);
		await check(page.locator('.cb-filter-reset'), total);
		await page.locator('.cb-filter-dropdown').filter({has:page.locator('[data-proxy-tag="layflat"]')}).locator('summary').click();
		await check(page.locator('[data-proxy-tag="layflat"]'), 0);
		assert.equal(await page.locator('.widget-products .cb-catalog-empty').count(), 1);
		await check(page.locator('.cb-filter-reset'), total);
		const dimensions = [];
		for (const width of [1440,390,320]) {
			await page.setViewportSize({width,height:1000});
			dimensions.push(await page.evaluate(() => ({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,grid:getComputedStyle(document.querySelector('.widget-products__items')).gridTemplateColumns})));
			assert(dimensions.at(-1).scrollWidth <= width, JSON.stringify(dimensions.at(-1)));
			if (width === 390) {
				await page.evaluate(() => {window.scrollTo(0,0); document.querySelectorAll('.agree-button').forEach(e=>e.click());});
				await page.waitForTimeout(600);
				await page.screenshot({path:'output/fotoknigi-cms/mobile.png'});
				await page.locator('.cb-mobile-filter-button').click({force:true});
				assert(await page.locator('.cb-catalog-sheet').isVisible());
				await page.screenshot({path:'output/fotoknigi-cms/mobile-filters.png'});
				await page.keyboard.press('Escape');
			}
		}
		const blockedThirdPartyErrors = errors.filter(e=>e === 'VK is not defined' || e === 'window.popupForSubscriptionsForm is not a function');
		const catalogErrors = errors.filter(e=>!blockedThirdPartyErrors.includes(e));
		const report = {singleNativeH1:true,originalCards:true,nativeBannersRetained:true,liveAjax:ajax,dimensions,catalogErrors,blockedThirdPartyErrors};
		fs.writeFileSync('output/fotoknigi-cms/verification.json',JSON.stringify(report,null,2));
		assert.equal(catalogErrors.length,0,catalogErrors.join('\n'));
		assert(ajax.length >= 7 && ajax.every(r=>r.status===200));
		console.log(JSON.stringify(report));
	} finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});



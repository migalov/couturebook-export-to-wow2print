const fs = require('node:fs');
const {chromium, devices} = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async () => {
	const browser = await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
	try {
		for (const mode of ['desktop','mobile']) {
			const context = await browser.newContext(mode === 'mobile' ? {...devices['iPhone 13']} : {viewport:{width:1440,height:1000}});
			const page = await context.newPage();
			const errors=[]; page.on('pageerror',e=>errors.push(e.message));
			await page.goto('https://couturebook.ru/fotoknigi',{waitUntil:'domcontentloaded'});
			await page.waitForTimeout(2500);
			fs.writeFileSync(`output/fotoknigi-cms/live-${mode}-promos.html`,await page.content());
			console.log(JSON.stringify({mode,errors,...await page.evaluate(()=>({
				root:[...document.querySelectorAll('.cb-fotoknigi')].map(e=>({tag:e.tagName,cls:e.className})),
				intro:document.querySelector('.cb-catalog-intro')?.outerHTML.slice(0,200),
				ready:!!document.querySelector('.cb-catalog-ready'),
				promos:[...document.querySelectorAll('[data-catalog-promo]')].map(e=>({key:e.dataset.catalogPromo,parent:e.parentElement.className,scoped:!!e.closest('.cb-fotoknigi'),display:getComputedStyle(e).display,bg:getComputedStyle(e).backgroundColor,order:e.style.order,hidden:e.hidden,ancestors:[...function*(n){while(n){yield n.tagName+'.'+n.className;n=n.parentElement}}(e)].slice(0,7)})),
				catalog:document.querySelector('.widget-products')?.outerHTML.slice(0,200)
			}))}));
			await context.close();
		}
	} finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

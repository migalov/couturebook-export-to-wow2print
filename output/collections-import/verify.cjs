const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = path.resolve(__dirname,'../..');
const routes = {premium:'premium-collection',classic:'kollekciya-klassika',heritage:'heritage-collection',minimalism:'kollekciya-minimalizm',light:'kollekciya-light',photocards:'photocards'};
const out = path.join(__dirname,'screenshots');
fs.mkdirSync(out,{recursive:true});
const types = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.svg':'image/svg+xml'};
(async()=>{
	const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
	const context=await browser.newContext();
	await context.addCookies([{name:'agreeCookie',value:'1',domain:'couturebook.ru',path:'/',secure:true,sameSite:'Lax'}]);
	const results=[];
	try {
		const confirm=process.argv.includes('--confirm');
		const jobs=Object.entries(routes).flatMap(([key,route])=>confirm
			? [{key,route,width:390,mode:'cms'},{key,route,width:320,mode:'local'}]
			: [1440,390].flatMap(width=>['local','cms'].map(mode=>({key,route,width,mode}))));
		async function check({key,route,width,mode}) {
			const page=await context.newPage({viewport:{width,height:width===1440?900:844}});
			await page.setViewportSize({width,height:width===1440?900:width===320?568:844});
			const errors=[];
			page.on('pageerror',e=>errors.push({message:e.message,stack:e.stack}));
			await page.route('**/*',async r=>{
				const u=new URL(r.request().url());
				if(r.request().method()!=='GET')return r.abort();
				if(/metrika|google-analytics|googletagmanager|facebook|jivosite|top-fwz1|mc\.yandex/.test(u.hostname))return r.abort();
				if(r.request().isNavigationRequest() && u.hostname==='couturebook.ru' && u.pathname==='/'+route) {
					const file=mode==='cms'?path.join(__dirname,key,'preview.html'):path.join(root,route+'.html');
					return r.fulfill({body:fs.readFileSync(file),contentType:'text/html'});
				}
				if(u.hostname==='couturebook.ru') {
					const file=path.resolve(root,'.'+decodeURIComponent(u.pathname));
					if(file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile())return r.fulfill({body:fs.readFileSync(file),contentType:types[path.extname(file)]||'application/octet-stream'});
				}
				return r.continue();
			});
			try {
				await page.goto('https://couturebook.ru/'+route,{waitUntil:'domcontentloaded',timeout:45000});
				await page.evaluate(()=>Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,8000))]));
				await page.locator('[data-cb-cookie] .agree-button, .cookie-container .agree-button').first().click({timeout:500}).catch(()=>{});
				await page.locator('img[src*="collection-assets/"]').evaluateAll(imgs=>imgs.forEach(i=>i.loading='eager'));
				await page.waitForFunction(()=>[...document.querySelectorAll('img[src*="collection-assets/"]')].every(i=>i.complete&&i.naturalWidth),null,{timeout:15000});
				await page.waitForTimeout(300);
				const result=await page.evaluate(()=>{
					const visible=e=>!!e.getClientRects().length&&getComputedStyle(e).display!=='none';
					const cfg=JSON.parse(document.querySelector('#cb-collection-catalog-settings').textContent);
					const widgets=[...document.querySelectorAll('.widget-products')].map(w=>[...w.querySelectorAll('.category-block')].filter(visible).map(card=>({path:new URL(card.querySelector('.category-title').href).pathname,order:Number(getComputedStyle(card).order),label:getComputedStyle(card.querySelector('.category-title'),'::before').content,title:getComputedStyle(card.querySelector('.category-title'),'::after').content})).sort((a,b)=>a.order-b.order));
					const hero=document.querySelector('.cb-collection-hero');
					const copy=hero.querySelector('.cb-collection-hero-copy');
					return {width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth,wide:[...document.querySelectorAll('.cb-collection-page *,.bg-content-site *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&visible(e)).slice(-10).map(e=>[e.tagName,e.className,e.textContent.trim().slice(0,100),e.getBoundingClientRect().width]),visibleH1:[...document.querySelectorAll('h1')].filter(visible).length,heroBottom:hero.getBoundingClientRect().bottom,viewport:innerHeight,copyScroll:copy.scrollHeight>copy.clientHeight,widgets,expected:cfg.recommendedOrder,broken:[...document.querySelectorAll('img[src*="collection-assets/"]')].filter(i=>!i.naturalWidth).map(i=>i.src),form:!!document.querySelector('[data-b24-form]'),formRendered:!!document.querySelector('.request-bitrix form'),missingAnchors:[...document.querySelectorAll('.cb-collection-page a[href^="#"]')].filter(a=>!document.getElementById(a.hash.slice(1))).map(a=>a.hash)};
				});
				assert(!result.overflow,JSON.stringify({key,width,mode,wide:result.wide}));
				assert.equal(result.visibleH1,1,key+' H1');
				assert(Math.abs(result.heroBottom-result.viewport)<3,JSON.stringify({key,width,mode,hero:result.heroBottom,viewport:result.viewport}));
				assert.equal(result.broken.length,0);
				assert(result.form);
				assert.equal(result.missingAnchors.length,0);
				if(confirm)assert(!result.copyScroll,key+' mobile hero scroll');
				assert.deepEqual(result.widgets.flat().map(c=>c.path),result.expected,key+' product order/membership');
				assert(result.widgets.flat().every(c=>c.title!=='none'&&c.label!=='none'),key+' product metadata');
				if(key!=='photocards') {
					await page.locator('[data-cb-collection-tab="0"]').focus();
					await page.keyboard.press('ArrowRight');
					assert.equal(await page.locator('[data-cb-collection-tab="1"]').getAttribute('aria-selected'),'true');
					assert.equal(await page.locator('#cb-collection-selection-panel .cb-collection-featured:not([hidden])').count(),1);
					await page.locator('[data-cb-collection-tab="0"]').dispatchEvent('click');
				}
				const seo=page.locator('[data-cb-collection-seo]');
				await seo.click();
				assert.equal(await seo.getAttribute('aria-expanded'),'true');
				assert(await page.locator('.cb-seo').evaluate(e=>e.classList.contains('cb-seo---show')));
				await seo.click();
				assert.equal(await seo.getAttribute('aria-expanded'),'false');
				assert(!await page.locator('.cb-seo').evaluate(e=>e.classList.contains('cb-seo---show')));
				if(confirm)assert.equal(errors.length,0,JSON.stringify(errors));
				await page.evaluate(()=>scrollTo(0,0));
				await page.screenshot({path:path.join(out,`${key}-${mode}-${width}-hero.png`)});
				await page.screenshot({path:path.join(out,`${key}-${mode}-${width}.png`),fullPage:true});
				results.push({key,mode,...result,errors});
				console.log(`${key} ${mode} ${width}: ${result.widgets.flat().length} products, no overflow, one H1, hero fits viewport`);
			} finally { await page.close(); }
		}
		// Three independent pages at a time; no form submissions are permitted.
		const selected=process.argv.find(a=>a.startsWith('--only='))?.slice(7);
		const selectedJobs=selected?jobs.filter(j=>selected.split(',').includes(j.key)):jobs;
		for(let i=0;i<selectedJobs.length;i+=3)await Promise.all(selectedJobs.slice(i,i+3).map(check));
	} finally {
		fs.writeFileSync(path.join(__dirname,process.argv.includes('--confirm')?'browser-confirmation.json':'browser-verification.json'),JSON.stringify(results,null,2));
		await browser.close();
	}
})().catch(e=>{console.error(e);process.exitCode=1;});

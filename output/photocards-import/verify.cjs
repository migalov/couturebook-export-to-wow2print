const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require(path.join(process.env.USERPROFILE, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'));
const root = path.resolve(__dirname, '../..');
const { divs, nativeParts, section } = require('../photocards-cms.cjs');
const mime = { '.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.woff2':'font/woff2', '.woff':'font/woff', '.webp':'image/webp', '.png':'image/png', '.jpg':'image/jpeg', '.svg':'image/svg+xml' };
const cache = new Map();
async function main() {
	const browser = await chromium.launch({ executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless:true });
	const results = [];
	const live = fs.readFileSync(path.join(__dirname,'photocards-live.html'),'utf8');
	const native = nativeParts(live);
	try {
		for (const mode of ['local','cms']) for (const width of [1440,390,320]) {
			const page = await browser.newPage({ viewport:{ width,height:width===1440?900:width===390?844:568 }, ignoreHTTPSErrors:true });
			const errors = [], failed = [];
			page.on('pageerror', e => errors.push(e.stack || e.message));
			await page.route('**/*', async route => {
				const request = route.request(), url = new URL(request.url());
				if (request.method() !== 'GET' || /metrika|analytics|googletagmanager|facebook|jivosite|top-fwz1|bitrix|integrations-hub/.test(url.hostname)) return route.abort();
				if (request.isNavigationRequest() && url.pathname === '/photocards') return route.fulfill({ contentType:'text/html',body:fs.readFileSync(path.join(root,mode==='local'?'photocards.html':'output/photocards-import/preview.html')) });
				if (url.hostname === 'couturebook.ru') {
					const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
					if (file.startsWith(root+path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()) return route.fulfill({body:fs.readFileSync(file),contentType:mime[path.extname(file)]||'application/octet-stream'});
				}
				try {
					if (!cache.has(request.url())) cache.set(request.url(),fetch(request.url(), { signal:AbortSignal.timeout(20000) }).then(async r=>({status:r.status,contentType:r.headers.get('content-type')||'application/octet-stream',body:Buffer.from(await r.arrayBuffer())})));
					return route.fulfill(await cache.get(request.url()));
				} catch { failed.push(request.url()); return route.abort(); }
			});
			await page.goto('https://couturebook.ru/photocards',{waitUntil:'load',timeout:60000});
			await page.evaluate(()=>document.fonts.ready);
			await page.locator('.agree-button').first().click({timeout:500}).catch(()=>{});
			await page.locator('.cb-collection-page img').evaluateAll(imgs=>imgs.forEach(i=>i.loading='eager'));
			await page.waitForFunction(()=>[...document.querySelectorAll('.cb-collection-page img,.widget-products img')].every(i=>i.complete),null,{timeout:20000});
			const data = await page.evaluate(()=>{
				const visible = e => !!e.getClientRects().length && getComputedStyle(e).display!=='none';
				const paths = root => [...root.querySelectorAll('.category-block')].filter(visible).sort((a,b)=>+getComputedStyle(a).order-+getComputedStyle(b).order).map(c=>new URL(c.querySelector('.category-title').href).pathname);
				return {
					overflow:document.documentElement.scrollWidth>innerWidth,
					h1:[...document.querySelectorAll('h1')].filter(visible).length,
					headProducts:paths(document.querySelector('.cb-collection-inline-catalog')),
					mainProducts:paths(document.querySelector('.bg-content-site')),
					nativeMainCount:document.querySelectorAll('.bg-content-site .category-block').length,
					broken:[...document.querySelectorAll('.cb-collection-page img,.widget-products img')].filter(i=>!i.naturalWidth).map(i=>i.src),
					heroBottom:document.querySelector('.cb-collection-hero').getBoundingClientRect().bottom,
					height:innerHeight,
					missingAnchors:[...document.querySelectorAll('.cb-collection-page a[href^="#"]')].filter(a=>!document.getElementById(a.hash.slice(1))).map(a=>a.hash),
					form:!!document.querySelector('[data-b24-form]'),
				};
			});
			assert(!data.overflow, JSON.stringify({mode,width,...data}));
			assert.equal(data.h1,1);
			assert.equal(data.nativeMainCount,12);
			assert.equal(data.headProducts.length,4);
			assert.equal(data.mainProducts.length,8);
			assert.equal(new Set([...data.headProducts,...data.mainProducts]).size,12);
			assert.equal(data.broken.length,0,JSON.stringify(data.broken));
			assert(Math.abs(data.heroBottom-data.height)<3);
			assert.equal(data.missingAnchors.length,0);
			assert(data.form);
			assert.equal(errors.length,0,JSON.stringify({errors,failed}));
			// Allow the CMS's own hover images and decimal-zero price formatting.
			// The surrounding UI must preserve all other native nodes and attributes.
			const integrity = await page.evaluate(({widget,middle})=>{
				const parse=s=>new DOMParser().parseFromString(s,'text/html');
				const normalize=e=>{ const copy=e.cloneNode(true);copy.querySelectorAll('.slider__product_block-hover-image').forEach(i=>i.remove());return JSON.stringify([copy,...copy.querySelectorAll('*')].map(n=>[n.tagName,[...n.attributes].map(a=>[a.name,a.value]),[...n.childNodes].filter(c=>c.nodeType===3).map(c=>{const text=c.data.replace(/[ \t\r\n]+/g,' ').trim();return n.classList.contains('price')?text.replace(/\.00$/,''):text;}).filter(Boolean)])); };
				return {
					head:normalize(document.querySelector('.cb-collection-inline-catalog .container-widget'))===normalize(parse(widget).querySelector('.container-widget')),
					main:normalize(document.querySelector('.bg-content-site'))===normalize(parse(middle).querySelector('.bg-content-site')),
				};
			},native);
			if (!integrity.head || !integrity.main) {
				fs.writeFileSync(path.join(__dirname,'runtime-head.html'),await page.locator('.cb-collection-inline-catalog .container-widget').evaluate(e=>e.outerHTML));
				fs.writeFileSync(path.join(__dirname,'runtime-main.html'),await page.locator('.bg-content-site').evaluate(e=>e.outerHTML));
			}
			assert(integrity.head && integrity.main,JSON.stringify(integrity));
			const seo = page.locator('[data-cb-collection-seo]');
			await seo.click();assert.equal(await seo.getAttribute('aria-expanded'),'true');
			await seo.click();assert.equal(await seo.getAttribute('aria-expanded'),'false');
			await page.evaluate(()=>scrollTo(0,0));
			await page.screenshot({path:path.join(__dirname,`${mode}-${width}-hero.png`)});
			await page.screenshot({path:path.join(__dirname,`${mode}-${width}.png`),fullPage:true});
			results.push({mode,width,...data,integrity,seoToggle:true,errors,failed,formSubmission:'not performed; external form blocked during QA'});
			console.log(`${mode} ${width}: native catalog intact, 12 visible products, no overflow or JS errors`);
			await page.close();
		}
	} finally {
		fs.writeFileSync(path.join(__dirname,'browser-verification.json'),JSON.stringify(results,null,2)+'\n');
		await browser.close();
	}
}
main().catch(e=>{console.error(e);process.exitCode=1;});

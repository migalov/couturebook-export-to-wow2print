const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = path.resolve(__dirname, '..');
(async () => {
	const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
	try {
		for (const [width, height] of [[1440, 900], [390, 844], [320, 568], [767, 900], [768, 900], [844, 390]]) {
			const page = await browser.newPage({ viewport: { width, height } });
			const errors = [];
			page.on('pageerror', e => errors.push(e.message));
			await page.route('**/*', route => {
				const url = new URL(route.request().url());
				if (url.hostname !== 'preview.test') return route.abort();
				const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
				if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.fulfill({ status: 404, body: '' });
				return route.fulfill({ body: fs.readFileSync(file), contentType: { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' }[path.extname(file)] || 'application/octet-stream' });
			});
			await page.goto('http://preview.test/new-year-deadlines.html');
			await page.evaluate(() => document.fonts.ready);
			await page.waitForTimeout(100);
			const result = await page.evaluate(() => ({
				heroBottom: document.querySelector('.nd-hero').getBoundingClientRect().bottom,
				imageHeight: document.querySelector('.nd-hero-image').getBoundingClientRect().height,
				copyHeight: document.querySelector('.nd-hero-copy').getBoundingClientRect().height,
				heroTop: document.querySelector('.nd-hero').getBoundingClientRect().top,
				headerBottom: document.querySelector('[data-cbh]').getBoundingClientRect().bottom,
				dockTop: (() => { const dock = document.querySelector('.cbh-mobile-dock'); return dock && getComputedStyle(dock).display !== 'none' ? dock.getBoundingClientRect().top : innerHeight; })(),
				overflow: document.documentElement.scrollWidth > innerWidth,
				wide: [...document.querySelectorAll('body *')].filter(el=>el.getBoundingClientRect().right>innerWidth+1).slice(0,8).map(el=>el.className),
				rows: [...document.querySelectorAll('.nd-table-section tbody')].map(t => t.rows.length),
				headings: [...document.querySelectorAll('.cb-deadlines h1, .cb-deadlines h2')].map(el => ({ font: getComputedStyle(el).fontFamily, weight: getComputedStyle(el).fontWeight })),
				image: document.querySelector('.nd-hero-image').naturalWidth,
				yo: /[\u0451\u0401]/.test(document.querySelector('.cb-deadlines').textContent),
				cart: !!document.querySelector('.count-shopping-cart-icon'),
				city: !!document.querySelector('#cb-city-dialog'),
				livret: document.fonts.check('300 40px "TT Livret Display"'),
			}));
			console.log(JSON.stringify({ width, height, heroBottom: result.heroBottom, imageHeight: result.imageHeight, copyHeight: result.copyHeight, overflow: result.overflow, errors }));
			assert.ok(Math.abs(result.heroBottom - result.dockTop) <= 1, 'Hero ends above bottom navigation');
			assert.ok(result.heroTop >= result.headerBottom - 1, 'Hero starts below header');
			if (width <= 767) assert.ok(Math.abs(result.imageHeight - result.copyHeight) <= 1, 'Mobile hero has equal halves');
			assert.equal(result.overflow, false);
			assert.deepEqual(result.rows, [10, 8, 7]);
			assert.equal(result.yo, false);
			assert.ok(result.image && result.cart && result.city && result.livret);
			assert.ok(result.headings.every(h => h.weight === '300' && h.font.includes('TT Livret Display')));
			if ([1440, 390, 320].includes(width)) {
				await page.evaluate(() => document.documentElement.setAttribute('data-cb-cookie-consent', 'accepted'));
				await page.screenshot({ path: path.join(root, 'tmp', `deadlines-hero-${width}.png`) });
			}
			await page.locator('.nd-button').click();
			await page.waitForTimeout(1000);
			assert.equal(new URL(page.url()).hash, '#deadlines');
			assert.equal(await page.locator('.nd-status').count(), 0);
			assert.equal(await page.locator('#deadlines').getAttribute('aria-labelledby'), 'nd-group-1');
			const targetTop = await page.locator('#deadlines').evaluate(el => el.getBoundingClientRect().top);
			const expectedTop = await page.locator('#deadlines').evaluate(el => parseFloat(getComputedStyle(el).scrollMarginTop));
			assert.ok(Math.abs(targetTop - expectedTop) <= 2, 'First table scrolls below header');
			await page.setViewportSize({ width, height: height + 80 });
			await page.evaluate(() => window.scrollTo(0, 0));
			await page.waitForTimeout(150);
			const resizedGap = await page.locator('.nd-hero').evaluate(el => {
				const dock = document.querySelector('.cbh-mobile-dock');
				const dockHeight = dock && getComputedStyle(dock).display !== 'none' ? dock.getBoundingClientRect().height : 0;
				return el.getBoundingClientRect().bottom + scrollY - (innerHeight - dockHeight);
			});
			assert.ok(Math.abs(resizedGap) <= 1, 'Hero follows viewport resize above dock');
			await page.close();
		}
	} finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = path.resolve(__dirname, '..');
(async () => {
	const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
	try {
		for (const width of [320, 390, 600, 601, 844, 1100, 1101, 1440]) {
			const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch: width <= 1100 });
			await page.route('**/*', route => {
				const url = new URL(route.request().url());
				if (url.hostname !== 'preview.test') return route.abort();
				const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
				if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.fulfill({ status: 404, body: '' });
				const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' }[path.extname(file)] || 'application/octet-stream';
				return route.fulfill({ body: fs.readFileSync(file), contentType: mime });
			});
			for (const route of ['s-nami-komfortno.html', 'index.html']) {
				await page.goto('http://preview.test/' + route);
				await page.waitForFunction(() => document.documentElement.hasAttribute('data-cbh-ready'));
				const sizes = await page.evaluate(() => {
					const rect = selector => { const r = document.querySelector(selector).getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; };
					return { header: rect('.cbh'), top: rect('.cbh-top'), burger: rect('.cbh-burger'), account: rect('.cbh-account > summary'), cart: rect('.cbh-cart-link'), offset: getComputedStyle(document.documentElement).getPropertyValue('--cbh-header-height'), overflow: document.documentElement.scrollWidth > innerWidth };
				});
				assert.equal(sizes.header.height, width <= 1100 ? 96 : 192);
				assert.equal(parseInt(sizes.offset), sizes.header.height);
				if (width <= 1100) {
					for (const key of ['burger', 'account', 'cart']) {
						assert.ok(sizes[key].width >= 44 && sizes[key].height >= 44, key + ' touch area');
						assert.ok(sizes[key].x >= 0 && sizes[key].x + sizes[key].width <= width, key + ' in viewport');
					}
					await page.locator('.cbh-burger').tap();
					await page.waitForFunction(() => document.querySelector('.cbh').classList.contains('is-drawer'));
					await page.locator('.cbh-menu-close').tap();
					await page.waitForFunction(() => !document.querySelector('.cbh').classList.contains('is-drawer'));
				}
				if ([390, 1440].includes(width)) await page.screenshot({ path: path.join(root, 'tmp', `compact-header-${route}-${width}.png`) });
				console.log(JSON.stringify({ width, route, ...sizes }));
			}
			await page.close();
		}
	} finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

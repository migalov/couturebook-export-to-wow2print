const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = path.resolve(__dirname, '..');
(async () => {
	const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
	try {
		for (const width of [320, 390, 844, 1440]) {
			const page = await browser.newPage({ viewport: { width, height: 900 }, isMobile: width < 1100, hasTouch: width < 1100 });
			await page.addInitScript(() => {
				const viewport = new EventTarget();
				Object.assign(viewport, { width: innerWidth, height: innerHeight, offsetTop: 0, offsetLeft: 0 });
				Object.defineProperty(window, 'visualViewport', { value: viewport });
			});
			await page.route('**/*', route => {
				const url = new URL(route.request().url());
				if (url.hostname !== 'preview.test') return route.abort();
				const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
				if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.fulfill({ status: 404, body: '' });
				if (process.argv.includes('--export') || process.argv.includes('--live')) {
					const live = process.argv.includes('--live');
					if (url.pathname === '/couturebook-shell.js') return route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(root, live ? 'tmp/mobile-dock-live.js' : 'output/mobile-navigation-fix/js/couturebook-mobile-chat.js')) });
					if (url.pathname === '/couturebook-shell.css') {
						const shell = fs.readFileSync(file, 'utf8').replace(/\t\/\* Navigation is the base layer[^]*?\t\}\r?\n/, '');
						return route.fulfill({ contentType: 'text/css', body: shell + '\n' + fs.readFileSync(path.join(root, live ? 'tmp/mobile-dock-live.css' : 'output/mobile-navigation-fix/css/couturebook-mobile-chat.css'), 'utf8') });
					}
				}
				const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' }[path.extname(file)] || 'application/octet-stream';
				return route.fulfill({ body: fs.readFileSync(file), contentType: mime });
			});
			for (const route of ['index.html', 's-nami-komfortno.html']) {
				await page.goto('http://preview.test/' + route);
				await page.waitForFunction(() => document.documentElement.hasAttribute('data-cbh-ready'));
				if (width > 1100) {
					assert.equal(await page.locator('.cbh-mobile-dock').evaluate(node => getComputedStyle(node).display), 'none');
					continue;
				}
				for (const navigation of ['dock', 'legacy', 'custom']) {
					await page.evaluate(kind => {
						const node = document.querySelector('[data-cb-bottom-layer="navigation"]');
						node.className = kind === 'dock' ? 'cbh-mobile-dock' : kind === 'legacy' ? 'cb-prehead-menu' : 'test-navigation';
						if (kind !== 'dock') node.style.cssText = 'position:fixed;left:0;right:0;height:52px;display:flex;background:white';
					}, navigation);
					for (const gap of [0, 24, 40, 300, 0]) {
						await page.evaluate(gap => {
							visualViewport.height = innerHeight - gap;
							visualViewport.dispatchEvent(new Event('resize'));
							window.scrollTo(0, gap ? 500 : 0);
						}, gap);
						await page.waitForTimeout(100);
						const geometry = await page.locator('[data-cb-bottom-layer="navigation"]').evaluate(node => ({ bottom: getComputedStyle(node).bottom, edge: node.getBoundingClientRect().bottom, height: innerHeight, offset: document.documentElement.style.getPropertyValue('--cb-navigation-bottom') }));
						assert.equal(geometry.bottom, '0px', JSON.stringify({ width, route, navigation, gap, geometry }));
						assert.ok(Math.abs(geometry.edge - geometry.height) <= 1);
						if (!process.argv.includes('--live')) assert.equal(geometry.offset, '');
					}
				}
				console.log(JSON.stringify({ width, route, navigationVariants: 3, viewportTransitions: 5, result: 'passed' }));
			}
			await page.close();
		}
	} finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

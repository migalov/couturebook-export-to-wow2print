const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = path.resolve(__dirname, '..');

(async () => {
	const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
	try {
		for (const width of [390, 844, 1440]) {
			const touch = width !== 1440;
			const page = await browser.newPage({ viewport: { width, height: 900 }, hasTouch: touch, isMobile: touch });
			const errors = [];
			page.on('pageerror', error => errors.push(error.message));
			await page.route('**/*', route => {
				const url = new URL(route.request().url());
				if (url.hostname !== 'preview.test') return route.abort();
				const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
				if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.fulfill({ status: 404, body: '' });
				const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' }[path.extname(file)] || 'application/octet-stream';
				return route.fulfill({ body: fs.readFileSync(file), contentType: mime });
			});
			await page.goto('http://preview.test/s-nami-komfortno.html');
			const summary = page.locator('.cbh-account > summary');
			const account = page.locator('.cbh-account');
			const activate = locator => touch ? locator.tap() : locator.click();
			await activate(summary);
			await page.waitForFunction(() => document.querySelector('.cbh-account').open);
			await activate(summary);
			assert.equal(await account.evaluate(el => el.open), false, 'Second activation closes the menu');
			await activate(summary);
			await page.waitForFunction(() => document.querySelector('.cbh-account').open);
			// Safari can blur to the body before delivering a click to a panel link.
			await summary.evaluate(el => el.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null })));
			assert.equal(await account.evaluate(el => el.open), true, 'Null focus destination must preserve the menu until click');
			await summary.evaluate(el => el.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: el.parentElement.querySelector('a') })));
			assert.equal(await account.evaluate(el => el.open), true, 'Focus inside the menu preserves it');
			await page.evaluate(() => {
				window.accountLinkClicked = false;
				document.querySelector('.cbh-account-panel a').addEventListener('click', event => { event.preventDefault(); window.accountLinkClicked = true; });
			});
			await activate(page.locator('.cbh-account-panel a').first());
			assert.equal(await page.evaluate(() => window.accountLinkClicked), true, 'Panel link receives activation');
			await page.locator('body').dispatchEvent('click');
			assert.equal(await account.evaluate(el => el.open), false, 'Outside click closes the menu');
			await summary.focus();
			await page.keyboard.press('ArrowDown');
			assert.equal(await account.evaluate(el => el.open), true, 'ArrowDown opens the menu');
			await page.keyboard.press('Escape');
			assert.equal(await account.evaluate(el => el.open), false, 'Escape closes the menu');
			assert.equal(await summary.evaluate(el => el === document.activeElement), true, 'Escape restores focus');
			await activate(summary);
			await page.waitForFunction(() => document.querySelector('.cbh-account').open);
			await summary.evaluate(el => el.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: document.querySelector('.cbh-cart-link') })));
			assert.equal(await account.evaluate(el => el.open), false, 'Focus moving outside closes the menu');
			assert.deepEqual(errors, [], 'No uncaught script errors');
			console.log(`PASS ${width}px: ${touch ? 'touch' : 'mouse'}, focus transitions, links, keyboard`);
			await page.close();
		}
	} finally {
		await browser.close();
	}
})().catch(error => { console.error(error); process.exitCode = 1; });

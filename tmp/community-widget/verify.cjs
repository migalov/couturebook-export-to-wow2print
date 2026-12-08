const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = process.cwd();
const id = 'c86a3f140ec84b16ab40732cda97f621';
const out = 'output/community-widget';
fs.mkdirSync(out, { recursive: true });
const server = http.createServer((req, res) => {
	const filename = path.resolve(root, '.' + decodeURI(req.url.split('?')[0]));
	if (!filename.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
	fs.readFile(filename, (error, data) => {
		if (error) { res.writeHead(404).end(); return; }
		res.setHeader('Content-Type', ({ '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.svg': 'image/svg+xml' })[path.extname(filename)] || 'application/octet-stream');
		res.end(data);
	});
});
(async () => {
	await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
	const base = `http://127.0.0.1:${server.address().port}`;
	const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
	const results = [];
	try {
		const page = await browser.newPage();
		await page.route('https://couturebook.ru/css/fonts.css', route => route.abort());
		await page.route('https://fonts.googleapis.com/**', route => route.abort());
		const errors = [];
		page.on('pageerror', e => errors.push(e.message));
		for (const surface of ['standalone', 'home']) {
			for (const width of [1440, 390, 320]) {
				await page.setViewportSize({ width, height: 1000 });
				await page.goto(base + (surface === 'home' ? '/index.html' : `/widgets/${id}/index.html`), { waitUntil: 'load' });
				await page.locator('.cb-community').scrollIntoViewIfNeeded();
				await page.evaluate(async () => { await document.fonts.load('300 24px Inter'); await document.fonts.ready; });
				const metrics = await page.locator('.cb-community').evaluate(root => {
					const grid = root.querySelector('.cb-community__grid');
					const title = root.querySelector('h2');
					return { overflow: root.scrollWidth > root.clientWidth, columns: getComputedStyle(grid).gridTemplateColumns.split(' ').length, titleFont: getComputedStyle(title).fontFamily, weight: getComputedStyle(title).fontWeight, fontLoaded: document.fonts.check('300 24px Inter'), formReady: root.querySelector('form').dataset.cbCommunityReady };
				});
				assert.equal(metrics.overflow, false);
				assert.equal(metrics.columns, width > 767 ? 2 : 1);
				assert.equal(metrics.weight, '300');
				assert(metrics.titleFont.includes('Inter'), JSON.stringify({ surface, width, ...metrics }));
				assert(metrics.fontLoaded);
				assert.equal(metrics.formReady, 'true');
				if (surface === 'home' && width !== 320) {
					const reference = JSON.parse(fs.readFileSync(`${out}/remote-inspection.json`, 'utf8')).find(item => item.width === width);
					const comparison = await page.locator('.cb-community').evaluate((root, reference) => {
						const elements = [root, ...root.querySelectorAll('*')];
						return reference.elements.flatMap((expected, i) => {
							const el = elements[i], actual = getComputedStyle(el), errors = [];
							for (const [key, value] of Object.entries(expected.style)) {
								if (['fontFamily', 'fontWeight'].includes(key) || (i < 2 && key === 'margin')) continue;
								if (key === 'margin' && el.matches('.cb-community__status')) continue;
								if (actual[key] !== value) errors.push({ i, tag: el.tagName, key, expected: value, actual: actual[key] });
							}
							for (const key of ['width', 'height']) if (Math.abs(el.getBoundingClientRect()[key] - expected.rect[key]) > .1) errors.push({ i, key, expected: expected.rect[key], actual: el.getBoundingClientRect()[key] });
							return errors;
						});
					}, reference);
					fs.writeFileSync(`${out}/comparison-${width}.json`, JSON.stringify(comparison, null, 2));
					assert.deepEqual(comparison, [], 'Live page comparison differs');
				}
				await page.locator('.cb-community').screenshot({ path: `${out}/${surface}-${width}.png` });
				results.push({ surface, width, ...metrics });
			}
		}
		await page.goto(`${base}/widgets/${id}/index.html`);
		let release, requests = 0;
		await page.route('https://h.integrations-hub.ru/**', async route => {
			requests++;
			assert(route.request().postData().includes('first@example.com'));
			await new Promise(resolve => { release = resolve; });
			await route.fulfill({ status: 200, body: 'OK' });
		});
		const form = page.locator('form');
		await form.locator('input').fill('first@example.com');
		await form.locator('button').click();
		await page.waitForFunction(() => document.querySelector('form').dataset.pending === 'true');
		assert(await form.locator('button').isDisabled());
		await form.evaluate(f => f.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
		await page.waitForTimeout(100);
		assert.equal(requests, 1);
		release();
		await page.waitForFunction(() => document.querySelector('[role="status"]').textContent.startsWith('Спасибо'));
		assert.equal(await form.locator('input').inputValue(), '');
		assert.equal(await form.locator('button').isEnabled(), true);
		await page.unroute('https://h.integrations-hub.ru/**');
		await page.route('https://h.integrations-hub.ru/**', route => route.fulfill({ status: 500, body: 'Error' }));
		await form.locator('input').fill('retry@example.com');
		await form.locator('button').click();
		await page.waitForFunction(() => document.querySelector('[role="status"]').textContent.startsWith('Не'));
		assert.equal(await form.locator('input').inputValue(), 'retry@example.com');
		assert.equal(await form.locator('button').isEnabled(), true);
		// Two copies and a repeated script load must keep independent handlers.
		await page.evaluate(() => document.body.append(document.querySelector('.cb-community').cloneNode(true)));
		await page.locator('.cb-community').last().locator('form').evaluate(f => { delete f.dataset.cbCommunityReady; });
		await page.addScriptTag({ url: `${base}/widgets/${id}/script.js` });
		assert.equal(await page.locator('[data-cb-community-ready="true"]').count(), 2);
		assert.equal(await page.locator('[id]').count(), 0);
		await page.locator('.cb-community').last().locator('input').fill('second@example.com');
		await page.locator('.cb-community').last().locator('button').click();
		await page.waitForFunction(() => [...document.querySelectorAll('[role="status"]')][1].textContent.startsWith('Не'));
		fs.writeFileSync(`${out}/verification.json`, JSON.stringify({ results, formStates: ['pending', 'duplicate blocked', 'success', 'error', 'independent copies'], errors }, null, 2));
		console.log(JSON.stringify({ responsiveChecks: results.length, formStates: 'passed', errors }));
	} finally { await browser.close(); server.close(); }
})().catch(error => { console.error(error); server.close(); process.exitCode = 1; });

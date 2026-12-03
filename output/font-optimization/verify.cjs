const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = path.resolve(__dirname, '../..');
const phase = process.argv[2] || 'after';

(async () => {
	const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
	try {
		const results = [];
		for (const width of [1440, 390]) {
			const page = await browser.newPage({ viewport: { width, height: 900 } });
			await page.route('**/*', async route => {
				const url = new URL(route.request().url());
				if (url.hostname !== 'preview.test') return route.abort();
				const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
				if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return route.fulfill({ status: 404, body: '' });
				const body = fs.readFileSync(file);
				// Simulated 150 ms RTT and 1.6 Mbit/s font transfer; fresh context per viewport.
				if (/\.(ttf|woff2)$/.test(file)) await new Promise(resolve => setTimeout(resolve, 150 + body.length / 200));
				const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.ttf': 'font/ttf', '.woff2': 'font/woff2' }[path.extname(file)] || 'application/octet-stream';
				return route.fulfill({ body, contentType: mime });
			});
			await page.goto('http://preview.test/fotoknigi.html', { waitUntil: 'load' });
			await page.evaluate(() => document.fonts.ready);
			const result = await page.evaluate(() => {
				const heading = document.querySelector('#cb-catalog-title');
				const style = getComputedStyle(heading);
				return {
					width: innerWidth, family: style.fontFamily, weight: style.fontWeight,
					loaded: document.fonts.check('300 48px "TT Livret Display"'),
					faces: [...document.fonts].filter(f => f.family.includes('Livret') && f.weight === '300').map(f => ({ style: f.style, status: f.status, display: f.display })),
					requests: performance.getEntriesByType('resource').filter(r => /Livret.*\.(ttf|woff2)/.test(r.name)).map(r => ({ url: r.name, start: Math.round(r.startTime), end: Math.round(r.responseEnd), duration: Math.round(r.duration) })),
				};
			});
			assert.match(result.family, /TT Livret Display/);
			assert.equal(result.weight, '300');
			assert(result.loaded);
			if (phase === 'after') {
				assert.equal(result.requests.filter(r => /Light\.woff2$/.test(r.url)).length, 1);
				assert(!result.requests.some(r => /Light.*\.ttf$/.test(r.url)));
			}
			results.push(result);
			await page.close();
		}
		fs.writeFileSync(path.join(__dirname, phase + '.json'), JSON.stringify(results, null, 2));
		console.log(JSON.stringify({ phase, results }, null, 2));
	} finally {
		await browser.close();
	}
})().catch(error => { console.error(error); process.exitCode = 1; });

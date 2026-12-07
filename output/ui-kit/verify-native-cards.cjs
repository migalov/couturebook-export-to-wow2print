const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = path.resolve(__dirname, '../..');

(async () => {
	const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
	const results = [];
	try {
		for (const width of [1440, 768, 390, 320]) {
			const page = await browser.newPage({ viewport: { width, height: 1000 } });
			const errors = []; page.on('pageerror', error => errors.push(error.message));
			await page.route('**/*', route => {
				const url = new URL(route.request().url());
				let file;
				if (url.hostname === 'preview.test') file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
				else if (url.hostname === 'static0.wow2print.com') {
					file = ['ui-kit-assets', 'test-widget-assets'].map(dir => path.join(root, dir, path.basename(url.pathname))).find(file => fs.existsSync(file));
				}
				if (!file || !file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.abort();
				const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.jpg': 'image/jpeg' }[path.extname(file)] || 'application/octet-stream';
				return route.fulfill({ body: fs.readFileSync(file), contentType: mime });
			});
			await page.goto('http://preview.test/ui-kit.html');
			await page.evaluate(() => document.fonts.ready);
			assert.equal(await page.locator('.uk-native-card .category-block').count(), 3);
			await page.locator('#uk-native-cards').scrollIntoViewIfNeeded();
			await page.locator('.uk-native-card img').evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
			const state = await page.evaluate(() => {
				const samples = JSON.parse(document.querySelector('#uk-native-card-samples').textContent);
				const inspect = root => [root, ...root.querySelectorAll('*')].filter(el => !el.closest('.uk-native-data, .uk-native-description, .uk-native-price') && !el.classList.contains('slider__product_block-hover-image')).map(el => ({
					tag: el.tagName, attrs: [...el.attributes].map(attr => [attr.name, attr.value]).sort(),
					text: [...el.childNodes].filter(node => node.nodeType === 3).map(node => node.textContent).join(''),
				}));
				return {
					width: innerWidth, scroll: document.documentElement.scrollWidth,
					cards: [...document.querySelectorAll('.uk-native-card')].map(host => {
						const original = new DOMParser().parseFromString(samples[host.dataset.ukNativeSample], 'text/html').querySelector('.category-block');
						const card = host.querySelector('.category-block');
						const title = getComputedStyle(card.querySelector('.uk-native-title a'));
						const image = card.querySelector('img').getBoundingClientRect();
						const price = getComputedStyle(card.querySelector('.uk-native-price'));
						return {
							source: host.dataset.ukNativeSample,
							originalDOMUnchanged: JSON.stringify(inspect(original)) === JSON.stringify(inspect(card)),
							differences: inspect(original).flatMap((node, i) => JSON.stringify(node) !== JSON.stringify(inspect(card)[i]) ? [{ original: node, actual: inspect(card)[i] }] : []).slice(0, 2),
							title: { font: title.fontFamily, weight: title.fontWeight, size: title.fontSize },
							price: { font: price.fontFamily, weight: price.fontWeight, size: price.fontSize, color: price.color },
							imageSquare: Math.abs(image.width - image.height) < 1,
							sourceLink: host.parentElement.querySelector('figcaption a').href,
						};
					}),
				};
			});
			assert(state.scroll <= width, JSON.stringify(state));
			assert(state.cards.every(card => card.originalDOMUnchanged), JSON.stringify(state.cards.filter(card => !card.originalDOMUnchanged)));
			assert(state.cards.every(card => card.imageSquare));
			assert(state.cards.every(card => card.title.font.includes('TT Livret Display') && card.title.weight === '300' && card.title.size === (width <= 700 ? '17px' : '26px')));
			assert(state.cards.every(card => card.price.font.includes('TT Livret Display') && card.price.weight === '300' && card.price.size === '16px' && card.price.color === 'rgb(35, 31, 32)'));
			assert.deepEqual(state.cards.map(card => card.sourceLink), ['https://couturebook.ru/status', 'https://couturebook.ru/test-widget', 'https://couturebook.ru/test-widget']);
			if (width === 1440 || width === 390) {
				await page.evaluate(() => { for (const el of document.querySelectorAll('body *')) if (!el.closest('.uk-page') && !el.contains(document.querySelector('.uk-page')) && ['fixed', 'sticky'].includes(getComputedStyle(el).position)) el.style.opacity = '0'; });
				await page.locator('#uk-native-cards').screenshot({ path: path.join(__dirname, `native-cards-${width}.png`) });
			}
			const transfer = await page.evaluate(() => {
				const capture = host => [...host.querySelectorAll('.uk-native-title a, .uk-native-price, .uk-native-description')].map(el => { const s = getComputedStyle(el); return [s.fontFamily, s.fontSize, s.fontWeight, s.color]; });
				return [...document.querySelectorAll('.uk-native-card')].every(host => {
					const expected = capture(host);
					const neutral = document.createElement('div'); neutral.style.cssText = `width:${host.getBoundingClientRect().width}px;font:20px Georgia;color:magenta;`;
					document.body.append(neutral); neutral.append(host);
					return JSON.stringify(expected) === JSON.stringify(capture(host));
				});
			});
			assert(transfer, 'No UI-kit page wrapper dependency');
			if (width === 1440) {
				await page.evaluate(() => { const price = document.querySelector('.uk-native-card .price'); window.originalPriceNode = price; price.firstChild.textContent = '8 123.45 '; });
				await page.waitForFunction(() => document.querySelector('.uk-native-card .uk-native-price').textContent.includes('8\u00a0123,45'));
				assert(await page.evaluate(() => document.querySelector('.uk-native-card .price') === window.originalPriceNode));
				const fallback = await page.evaluate(() => {
					const original = JSON.parse(document.querySelector('#uk-native-card-samples').textContent)['test-catalog'];
					const host = document.createElement('div'); host.className = 'uk-native-card';
					const data = document.createElement('script'); data.type = 'application/json'; data.className = 'uk-native-metadata'; data.textContent = '{}';
					const template = document.createElement('template'); template.innerHTML = original;
					host.append(data, template.content); document.body.append(host);
					document.dispatchEvent(new Event('uk-native-cards-init'));
					const checks = { originalVisible: host.querySelector('.category-title').getClientRects().length > 0, noInventedTitle: !host.querySelector('.uk-native-title'), price: !!host.querySelector('.uk-native-price') };
					host.remove(); return checks;
				});
				assert(fallback.originalVisible && fallback.noInventedTitle && fallback.price);
			}
			assert.deepEqual(errors, []);
			results.push({ ...state, transfer });
			await page.close();
		}
	} finally { await browser.close(); }
	fs.writeFileSync(path.join(__dirname, 'native-cards-verification.json'), JSON.stringify(results, null, 2));
	console.log('Verified three card structures: original nodes/attributes/text unchanged, source labels, supplements, live price updates, fallback, images and standalone styles at 1440/768/390/320px.');
})().catch(error => { console.error(error); process.exitCode = 1; });

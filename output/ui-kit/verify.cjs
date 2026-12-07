const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const root = path.resolve(__dirname, '../..');
(async () => {
	const browser = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true });
	const results = [];
	try {
		for (const width of [1440, 390, 320]) {
			const page = await browser.newPage({ viewport: { width, height: 1000 } });
			await page.route('**/*', route => {
				const url = new URL(route.request().url());
				if (url.hostname !== 'preview.test') return route.abort();
				const file = path.resolve(root, '.' + decodeURIComponent(url.pathname));
				if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return route.fulfill({ status: 404, body: '' });
				const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.ttf': 'font/ttf' }[path.extname(file)] || 'application/octet-stream';
				return route.fulfill({ body: fs.readFileSync(file), contentType: mime });
			});
			await page.goto('http://preview.test/ui-kit.html');
			await page.evaluate(() => document.fonts.ready);
			const state = await page.evaluate(homeSource => {
				const kit = document.querySelector('.uk-page');
				const source = new DOMParser().parseFromString(homeSource, 'text/html');
				const normalize = el => {
					const copy = el.cloneNode(true);
					for (const br of copy.querySelectorAll('br')) br.replaceWith(' ');
					return copy.textContent.replace(/\s+/gu, ' ').trim();
				};
				const cards = [...kit.querySelectorAll('#uk-steps .uk-steps li')];
				const originalCards = [...source.querySelectorAll('.hm-start .hm-steps li')];
				const inspect = selector => {
					const s = getComputedStyle(kit.querySelector(selector));
					return { family: s.fontFamily, weight: s.fontWeight, size: s.fontSize, color: s.color, spacing: s.letterSpacing };
				};
				return {
					width: innerWidth, scrollWidth: document.documentElement.scrollWidth,
					h1Count: document.querySelectorAll('h1').length,
					types: Object.fromEntries(['.uk-h1', '.uk-h1-mobile', '.uk-h3-mobile', '.uk-price', '.uk-price--product', '.uk-price--total', '.uk-rubric', '.uk-tag', '.uk-body', '.uk-description', '.uk-button-type'].map(s => [s, inspect(s)])),
					lightFonts: [...kit.querySelectorAll('*')].filter(e => getComputedStyle(e).fontWeight === '300').every(e => getComputedStyle(e).fontFamily.includes('TT Livret Display')),
					wrongFonts: [...kit.querySelectorAll('*')].filter(e => getComputedStyle(e).fontWeight === '300' && !getComputedStyle(e).fontFamily.includes('TT Livret Display')).map(e => ({ tag: e.tagName, class: e.className, family: getComputedStyle(e).fontFamily })),
					fontLoaded: document.fonts.check('300 36px "TT Livret Display"') && document.fonts.check('italic 300 36px "TT Livret Display"') && document.fonts.check('400 16px Inter') && document.fonts.check('500 12.5px Inter'),
					colors: [...kit.querySelectorAll('.uk-swatch')].map(e => getComputedStyle(e).backgroundColor),
					lines: getComputedStyle(kit.querySelector('.uk-rubric'), '::before').width,
					rubrics: {
						ink: inspect('.uk-rubric--ink').color,
						white: inspect('.uk-rubric--white').color,
						background: getComputedStyle(kit.querySelector('.uk-rubric-preview')).backgroundColor,
						whiteLine: getComputedStyle(kit.querySelector('.uk-rubric--white'), '::before').backgroundColor,
					},
					forbiddenLetters: /[\u0451\u0401]/u.test(kit.textContent),
					quotes: [...kit.querySelectorAll('.uk-quote')].map(el => ({
						textMatches: normalize(el.querySelector('blockquote')) === normalize(source.querySelector('.hm-manifesto h2')),
						color: getComputedStyle(el).color,
						background: getComputedStyle(el).backgroundColor,
						image: getComputedStyle(el).backgroundImage,
						font: getComputedStyle(el.querySelector('blockquote p')).fontFamily,
						rubric: getComputedStyle(el.querySelector('.uk-rubric')).color,
					})),
					fourSteps: [...kit.querySelectorAll('.uk-four-steps li')].map(el => ({
						text: normalize(el),
						x: el.getBoundingClientRect().x, y: el.getBoundingClientRect().y,
						numberFont: getComputedStyle(el, '::before').fontFamily,
						numberSize: getComputedStyle(el, '::before').fontSize,
						columns: getComputedStyle(el).gridTemplateColumns.split(' ').length,
					})),
					steps: {
						textsMatch: cards.length === 3 && cards.every((el, i) => normalize(el) === normalize(originalCards[i])),
						catalogLink: kit.querySelector('.uk-steps a')?.getAttribute('href'),
						backgrounds: cards.map(el => getComputedStyle(el).backgroundColor),
						xPositions: cards.map(el => el.getBoundingClientRect().x),
						yPositions: cards.map(el => el.getBoundingClientRect().y),
						numbers: [...kit.querySelectorAll('#uk-steps .uk-step-number')].map(el => el.textContent),
					},
					variants: [...kit.querySelectorAll('.uk-step-variant')].map(el => ({
						id: el.dataset.variant,
						links: el.querySelectorAll('.uk-step-link').length,
						background: getComputedStyle(el.querySelector('.uk-step-surface')).backgroundColor,
						cards: [...el.querySelectorAll('li')].map(card => ({
							background: getComputedStyle(card).backgroundColor,
							x: card.getBoundingClientRect().x, y: card.getBoundingClientRect().y,
						})),
						contentMatches: [...el.querySelectorAll('li')].every((card, i) => {
							const original = source.querySelectorAll('.hm-paths .hm-steps li')[i];
							return normalize(card.querySelector('h4')) === normalize(original.querySelector('h3')) && normalize(card.querySelector('p')) === normalize(original.querySelector('p')) && (!card.querySelector('a') || card.querySelector('a').getAttribute('href') === original.querySelector('a').getAttribute('href'));
						}),
					})),
				};
			}, fs.readFileSync(path.join(root, 'pages/index.html'), 'utf8'));
			assert(state.scrollWidth <= width, JSON.stringify(state));
			assert.equal(state.h1Count, 1);
			assert(state.lightFonts && state.fontLoaded, JSON.stringify(state));
			assert(!state.forbiddenLetters);
			assert.equal(state.quotes.length, 3);
			assert(state.quotes.every(quote => quote.textMatches && quote.font.includes('TT Livret Display') && quote.rubric === quote.color));
			assert.equal(state.quotes[0].background, 'rgb(171, 147, 113)');
			assert.equal(state.quotes[0].color, 'rgb(255, 255, 255)');
			assert.equal(state.quotes[1].background, 'rgb(242, 242, 243)');
			assert.equal(state.quotes[1].color, 'rgb(35, 31, 32)');
			assert(state.quotes[2].image.includes('new-year-tartan.jpg'));
			assert.equal(state.quotes[2].color, 'rgb(255, 255, 255)');
			assert(fs.statSync(path.join(root, 'ui-kit-assets/new-year-tartan.jpg')).size > 0);
			assert.equal(state.fourSteps.length, 4);
			assert.equal(new Set(state.fourSteps.map(step => width < 900 ? step.x : step.y)).size, 1);
			assert(state.fourSteps.every(step => step.numberFont.includes('TT Livret Display') && step.numberSize === (width < 900 ? '64px' : '72px') && step.columns === (width < 900 ? 2 : 1)));
			const originalFour = await page.evaluate(source => [...new DOMParser().parseFromString(source, 'text/html').querySelectorAll('.cb-szv .steps .step')].map(el => el.textContent.replace(/\s+/gu, ' ').trim()), fs.readFileSync(path.join(root, 'pages/soberem-za-vas.html'), 'utf8'));
			assert.deepEqual(state.fourSteps.map(step => step.text), originalFour);
			assert(state.steps.textsMatch, 'Numbered cards must preserve homepage text');
			assert.deepEqual(state.steps.numbers, ['01', '02', '03']);
			assert.equal(state.steps.catalogLink, 'catalog.html');
			assert(state.steps.backgrounds.every(color => color === 'rgb(242, 242, 242)'));
			assert.equal(new Set(width < 768 ? state.steps.xPositions : state.steps.yPositions).size, 1, 'Expected one mobile column or one desktop row');
			assert.equal(state.variants.length, 4);
			for (const variant of state.variants) {
				const white = variant.id.startsWith('white');
				assert.equal(variant.links, variant.id.endsWith('links') ? 3 : 0);
				assert.equal(variant.background, white ? 'rgb(242, 242, 242)' : 'rgb(255, 255, 255)');
				assert(variant.contentMatches);
				assert.equal(variant.cards.length, 3);
				assert(variant.cards.every(card => card.background === (white ? 'rgb(255, 255, 255)' : 'rgb(242, 242, 242)')));
				assert.equal(new Set(variant.cards.map(card => width < 768 ? card.x : card.y)).size, 1);
			}
			for (const [selector, size] of Object.entries({ '.uk-h1': width < 768 ? 26 : 36, '.uk-h1-mobile': 26, '.uk-h3-mobile': 17, '.uk-price': 16, '.uk-price--product': 24, '.uk-price--total': 29, '.uk-rubric': 14, '.uk-tag': 10.5, '.uk-body': 16, '.uk-description': 13, '.uk-button-type': 12.5 })) assert.equal(state.types[selector].size, size + 'px', selector);
			assert.equal(state.types['.uk-button-type'].weight, '500');
			assert.equal(state.lines, '48px');
			assert.deepEqual(state.rubrics, { ink: 'rgb(35, 31, 32)', white: 'rgb(255, 255, 255)', background: 'rgb(35, 31, 32)', whiteLine: 'rgb(255, 255, 255)' });
			assert.deepEqual(state.colors, ['rgb(152, 130, 95)', 'rgb(171, 147, 113)', 'rgb(215, 217, 217)', 'rgb(242, 242, 243)', 'rgb(35, 31, 32)', 'rgb(255, 255, 255)', 'rgb(132, 131, 129)']);
			if (width !== 320) {
				// Hide only floating shell overlays in component documentation captures.
				await page.evaluate(() => {
					for (const el of document.querySelectorAll('body *')) {
						if (el.closest('.uk-page') || el.contains(document.querySelector('.uk-page'))) continue;
						if (['fixed', 'sticky'].includes(getComputedStyle(el).position)) el.style.opacity = '0';
					}
				});
				await page.locator('.uk-page').screenshot({ path: path.join(__dirname, width === 1440 ? 'desktop.png' : 'mobile.png') });
				await page.locator('#uk-steps').screenshot({ path: path.join(__dirname, width === 1440 ? 'steps-desktop.png' : 'steps-mobile.png') });
				await page.locator('#uk-four-steps').screenshot({ path: path.join(__dirname, `four-steps-${width}.png`) });
				await page.locator('#uk-quotes').screenshot({ path: path.join(__dirname, `quotes-${width}.png`) });
				await page.locator('.uk-rubric-preview').screenshot({ path: path.join(__dirname, `rubric-white-${width}.png`) });
				for (const id of ['gray-links', 'white-links']) await page.locator(`[data-variant="${id}"]`).screenshot({ path: path.join(__dirname, `variant-${id}-${width}.png`) });
			}
			results.push(state);
			// Transfer actual components outside every documentation wrapper and
			// compare their styles against an unrelated page's inherited defaults.
			const standalone = await page.evaluate(() => {
				const selectors = ['#uk-steps .uk-steps', '.uk-step-surface', '.uk-four-surface', '.uk-quote', '#uk-typography .uk-rubric', '.uk-h1', '.uk-h1-mobile', '.uk-h3-mobile', '.uk-price', '.uk-tag', '.uk-body', '.uk-description', '.uk-button-type'];
				const properties = ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'lineHeight', 'color', 'backgroundColor', 'backgroundImage', 'padding', 'margin', 'gap', 'letterSpacing', 'textTransform', 'borderTopColor', 'borderTopWidth', 'boxSizing'];
				const snapshot = root => [root, ...root.querySelectorAll('*')].map(el => Object.fromEntries(['', '::before', '::after'].map(pseudo => {
					const style = getComputedStyle(el, pseudo || null);
					return [pseudo, Object.fromEntries(properties.map(property => [property, style[property]]))];
				})));
				const differences = [];
				for (const selector of selectors) for (const original of document.querySelectorAll('.uk-page ' + selector)) {
					const expected = snapshot(original);
					const host = document.createElement('div');
					host.style.cssText = `position:absolute;left:0;top:0;width:${original.getBoundingClientRect().width}px;font:19px/2 Georgia;color:magenta;`;
					const copy = original.cloneNode(true);
					host.append(copy);
					document.body.append(host);
					const actual = snapshot(copy);
					for (let i = 0; i < expected.length; i++) for (const pseudo of ['', '::before', '::after']) for (const property of properties) {
						if (expected[i][pseudo][property] !== actual[i][pseudo][property]) differences.push({ selector, element: i, pseudo, property, expected: expected[i][pseudo][property], actual: actual[i][pseudo][property] });
					}
					host.remove();
				}
				return differences;
			});
			assert(standalone.length === 0, 'Standalone differences: ' + JSON.stringify(standalone.slice(0, 12)));
			await page.close();
		}
	} finally { await browser.close(); }
	fs.writeFileSync(path.join(__dirname, 'verification.json'), JSON.stringify(results, null, 2));
	console.log('Verified fonts, sizes, palette, 48px rules and no overflow at 1440, 390, 320px.');
})().catch(error => { console.error(error); process.exitCode = 1; });

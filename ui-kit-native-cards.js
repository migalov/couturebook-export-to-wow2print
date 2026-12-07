/* Preserve every native card node; append optional editorial and price-display slots. */
(() => {
	'use strict';
	const enhanced = new WeakSet();
	const parse = el => {
		try { return el ? JSON.parse(el.textContent) : {}; }
		catch (error) { console.warn('Invalid native card data', error); return {}; }
	};
	const words = ['а', 'и', 'но', 'да', 'или', 'либо', 'ни', 'не', 'что', 'чтобы', 'как', 'если', 'то', 'хотя', 'пока', 'когда', 'поскольку', 'зато', 'также', 'тоже', 'будто', 'словно', 'в', 'во', 'на', 'к', 'ко', 'с', 'со', 'у', 'о', 'об', 'обо', 'от', 'до', 'по', 'из', 'за', 'для', 'без', 'над', 'под', 'перед', 'при', 'про', 'через', 'между', 'ради', 'около', 'возле', 'после', 'кроме', 'вместо', 'вокруг', 'вдоль', 'поперек', 'напротив', 'внутри', 'вне', 'среди', 'посреди', 'благодаря', 'согласно', 'вопреки', 'вследствие', 'ввиду', 'насчет'];
	const binding = new RegExp('(?<![\\p{L}\\p{N}_])(' + words.join('|') + ')[ \\t]+(?=\\S)', 'giu');
	const human = value => String(value ?? '').replace(/[\u0451\u0401]/g, c => c === '\u0451' ? 'е' : 'Е').replace(/\s+/gu, ' ').trim()
		.replace(binding, '$1\u00a0').replace(/\s+(?=[—–])/gu, '\u00a0').replace(/(?<=[\p{L}\p{N}])[-‐](?=[\p{L}\p{N}])/gu, '\u2011');
	const name = value => human(value.replace(/[«»„“”"]/g, '').replace(/[\t \u00a0]+\/[\t \u00a0]+/g, ' | '));
	const create = (tag, cls, value) => {
		const el = document.createElement(tag); el.className = cls;
		if (value !== undefined) el.textContent = human(value);
		return el;
	};
	function init(host) {
		if (host.dataset.ukNativeReady) return;
		const metadata = parse(host.querySelector('.uk-native-metadata') || document.querySelector('#uk-native-card-data'));
		const collectionByTag = new Map((metadata.collections || []).map(item => [item.tag, item]));
		function refresh() {
			host.querySelectorAll('.category-block').forEach(card => {
				const original = card.querySelector('.category-title');
				if (!original) return;
				const url = new URL(original.getAttribute('href'), 'https://couturebook.ru');
				const data = metadata.products?.[url.pathname] || {};
				if (!enhanced.has(card)) {
					const target = original.closest('h3, h4') || original;
					const collection = collectionByTag.get(data.collection);
					const label = data.collectionLabel || (collection ? collection.name + ' · ' + collection.english : '');
					if (label || data.shortTitle) {
						const slot = create('div', 'uk-native-data');
						if (label) slot.append(create('span', 'uk-native-collection', label));
						if (data.shortTitle) {
							const heading = create('h3', 'uk-native-title');
							const link = create('a', '', name(data.shortTitle)); link.href = url.href;
							heading.append(link); slot.append(heading);
						}
						target.before(slot);
					}
					if (data.description) target.after(create('p', 'uk-native-description', data.description));
					enhanced.add(card);
				}
				const nativePrice = card.querySelector('.price');
				const container = card.querySelector('.product-min-price-container');
				const value = Number.parseFloat(nativePrice?.textContent.replace(/[^\d.,]/g, '').replace(',', '.'));
				if (container && Number.isFinite(value)) {
					let display = container.querySelector('.uk-native-price');
					if (!display) { display = create('span', 'uk-native-price'); container.append(display); }
					const formatted = 'от\u00a0' + new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 }).format(value).replace(/\s/gu, '\u00a0') + '\u00a0₽';
					if (display.textContent !== formatted) display.textContent = formatted;
				}
			});
		}
		refresh();
		new MutationObserver(refresh).observe(host, { childList: true, subtree: true, characterData: true });
		host.dataset.ukNativeReady = 'true';
	}
	function start() {
		const samples = parse(document.querySelector('#uk-native-card-samples'));
		document.querySelectorAll('.uk-native-card').forEach(host => {
			// Documentation copies are mounted verbatim from the exported CMS fragments.
			if (!host.querySelector('.category-block') && samples[host.dataset.ukNativeSample]) {
				host.append(document.createRange().createContextualFragment(samples[host.dataset.ukNativeSample]));
				host.addEventListener('click', event => {
					const link = event.target.closest('a[href^="/"]');
					if (!link || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
					event.preventDefault(); window.location.assign(new URL(link.getAttribute('href'), 'https://couturebook.ru').href);
				});
			}
			init(host);
		});
	}
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
	document.addEventListener('uk-native-cards-init', start);
})();

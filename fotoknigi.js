/* Enhances the original developer cards and delegates filtering to native inputs. */
(() => {
	'use strict';
	function init() {
		const intro = document.querySelector('.cb-catalog-intro');
		const catalog = document.querySelector('.bg-content-site .widget-products');
		const nativeFilters = document.querySelector('.bg-content-site .tags-block');
		if (!intro || !catalog || !nativeFilters || intro.dataset.initialized) return;
		const root = intro.closest('.cb-fotoknigi') || intro.closest('.main') || document.body;
		root.classList.add('cb-fotoknigi');
		let metadata;
		try { metadata = JSON.parse(document.querySelector('#cb-catalog-metadata').textContent); }
		catch (error) { console.warn('Catalog metadata unavailable', error); return; }
		const promotions = [...root.querySelectorAll('[data-catalog-promo]')];
		const collections = metadata.collections || [];
		const collectionByTag = new Map(collections.map(c => [c.tag, c]));
		const inputs = [...nativeFilters.querySelectorAll('input[data-tag]')];
		const inputByTag = new Map(inputs.map(input => [input.dataset.tag, input]));
		const labelFor = input => input.closest('label').textContent.trim();
		const groups = [...nativeFilters.querySelectorAll('.tag-block')].map(group => ({
			name: group.querySelector('.block-title').textContent.trim(),
			inputs: [...group.querySelectorAll('input[data-tag]')]
		}));
		const themes = groups[1]?.inputs || [];
		const nativeCards = () => [...catalog.querySelectorAll('.category-block')];
		const pathFor = card => new URL(card.querySelector('.category-title').getAttribute('href'), location.href).pathname;
		const priceFor = card => Number((card.querySelector('.price')?.textContent || '').replace(/[^\d.,]/g, '').replace(',', '.'));
		const inventory = nativeCards().map(card => ({path: pathFor(card), price: priceFor(card)}));
		const formatPrice = price => new Intl.NumberFormat('ru-RU', {maximumFractionDigits: 0}).format(price) + '\u00a0₽';
		const selected = () => new Set(inputs.filter(input => input.checked || input.classList.contains('active')).map(input => input.dataset.tag));
		const node = (tag, cls, text) => {
			const el = document.createElement(tag);
			if (cls) el.className = cls;
			if (text !== undefined) el.textContent = text;
			return el;
		};
		function button(cls, text, click) {
			const el = node('button', cls, text); el.type = 'button';
			el.addEventListener('click', click); return el;
		}
		// Update all desired states, then let one real input click issue one native request.
		function applySelection(next) {
			const before = selected();
			const trigger = inputs.find(input => before.has(input.dataset.tag) !== next.has(input.dataset.tag));
			if (!trigger) { sync(); return; }
			inputs.forEach(input => {
				const on = input === trigger ? !next.has(input.dataset.tag) : next.has(input.dataset.tag);
				input.checked = on; input.classList.toggle('active', on);
			});
			trigger.click();
			sync();
		}
		function toggle(tag, exclusive = []) {
			const next = selected(); const wasSelected = next.has(tag);
			exclusive.forEach(value => next.delete(value));
			if (wasSelected) next.delete(tag); else next.add(tag);
			applySelection(next);
		}
		const collectionTags = collections.map(c => c.tag);
		collections.forEach(collection => {
			if (!inputByTag.has(collection.tag)) return;
			const books = inventory.filter(book => metadata.products?.[book.path]?.collection === collection.tag);
			const card = button('cb-collection', '', () => toggle(collection.tag, collectionTags));
			card.dataset.filterTag = collection.tag;
			card.append(node('span', 'cb-collection__label', 'Коллекция · ' + books.length + ' книг'));
			const title = node('span', 'cb-collection__title', collection.name);
			title.append(document.createElement('br'), document.createTextNode(collection.english));
			card.append(title, node('span', 'cb-collection__description', collection.description));
			if (books.length) card.append(node('span', 'cb-collection__price', 'от\u00a0' + formatPrice(Math.min(...books.map(b => b.price)))));
			intro.querySelector('.cb-collection-list').append(card);
		});
		const allThemes = button('cb-filter-chip', 'Все темы', () => {
			const next = selected(); themes.forEach(input => next.delete(input.dataset.tag)); applySelection(next);
		});
		intro.querySelector('.cb-theme-list').append(allThemes);
		themes.forEach(input => {
			const chip = button('cb-filter-chip', labelFor(input), () => toggle(input.dataset.tag, themes.map(i => i.dataset.tag)));
			chip.dataset.filterTag = input.dataset.tag;
			intro.querySelector('.cb-theme-list').append(chip);
		});
		const dropdowns = [];
		const allDropdowns = () => [...intro.querySelectorAll('.cb-filter-dropdown')];
		function registerDropdown(details) {
			details.addEventListener('toggle', () => { if (details.open) allDropdowns().forEach(other => { if (other !== details) other.open = false; }); });
		}
		groups.slice(2).forEach(group => {
			if (group.inputs.length === 1) {
				const input = group.inputs[0];
				const chip = button('cb-filter-chip', labelFor(input), () => toggle(input.dataset.tag));
				chip.dataset.filterTag = input.dataset.tag;
				intro.querySelector('.cb-parameter-list').append(chip); return;
			}
			const details = node('details', 'cb-filter-dropdown');
			const summary = node('summary', '', group.name);
			const panel = node('div', 'cb-filter-dropdown__panel');
			group.inputs.forEach(input => {
				const label = node('label', 'cb-filter-option');
				const checkbox = document.createElement('input'); checkbox.type = 'checkbox'; checkbox.dataset.proxyTag = input.dataset.tag;
				checkbox.addEventListener('change', () => toggle(input.dataset.tag));
				label.append(checkbox, node('span', '', labelFor(input))); panel.append(label);
			});
			details.append(summary, panel);
			registerDropdown(details);
			intro.querySelector('.cb-parameter-list').append(details);
			dropdowns.push(details);
		});
		document.addEventListener('click', event => { if (!event.target.closest('.cb-filter-dropdown') && !nativeFilters.contains(event.target)) allDropdowns().forEach(d => d.open = false); });
		document.addEventListener('keydown', event => { if (event.key === 'Escape') allDropdowns().forEach(d => { if (d.open) { d.open = false; d.querySelector('summary').focus(); } }); });
		function sync() {
			const active = selected();
			intro.querySelectorAll('[data-filter-tag]').forEach(control => control.setAttribute('aria-pressed', String(active.has(control.dataset.filterTag))));
			intro.querySelectorAll('[data-proxy-tag]').forEach(control => control.checked = active.has(control.dataset.proxyTag));
			allThemes.setAttribute('aria-pressed', String(!themes.some(i => active.has(i.dataset.tag))));
			dropdowns.forEach((details, index) => {
				const group = groups.slice(2).filter(g => g.inputs.length !== 1)[index];
				const count = group.inputs.filter(input => active.has(input.dataset.tag)).length;
				details.querySelector('summary').textContent = group.name + (count ? '\u00a0' + count : '');
				details.classList.toggle('has-selection', count > 0);
			});
			const selection = intro.querySelector('.cb-catalog-selection'); selection.replaceChildren();
			active.forEach(tag => {
				const input = inputByTag.get(tag); if (!input) return;
				const chip = button('cb-selected-filter', '', () => { const next = selected(); next.delete(tag); applySelection(next); });
				chip.append(node('span', '', labelFor(input)), node('span', '', '×'));
				chip.setAttribute('aria-label', 'Убрать фильтр: ' + labelFor(input)); selection.append(chip);
			});
			if (active.size) selection.append(button('cb-filter-reset', 'Сбросить все', () => applySelection(new Set())));
		}
		const sort = intro.querySelector('select');
		const sortDropdown = node('details', 'cb-filter-dropdown cb-sort-dropdown');
		const sortSummary = node('summary');
		const sortLabel = node('span', 'cb-sort-label', 'Сортировка:');
		const sortValue = node('span', 'cb-sort-value', sort.selectedOptions[0].textContent);
		sortSummary.append(sortLabel, sortValue);
		const sortPanel = node('div', 'cb-filter-dropdown__panel cb-sort-panel');
		sortPanel.setAttribute('role', 'group');
		sortPanel.setAttribute('aria-label', 'Сортировка книг');
		[...sort.options].forEach(option => {
			const label = node('label', 'cb-filter-option cb-sort-option');
			const radio = document.createElement('input');
			radio.type = 'radio'; radio.name = 'cb-catalog-sort'; radio.value = option.value; radio.checked = option.selected;
			radio.addEventListener('change', () => {
				if (!radio.checked) return;
				sort.value = radio.value;
				sort.dispatchEvent(new Event('change', {bubbles: true}));
			});
			// Arrow keys retain focus in the native radio group; pointer selection closes it.
			label.addEventListener('click', event => {
				if (event.detail) { sortDropdown.open = false; sortSummary.focus({preventScroll: true}); }
			});
			label.append(radio, node('span', '', option.textContent)); sortPanel.append(label);
		});
		sortDropdown.append(sortSummary, sortPanel);
		registerDropdown(sortDropdown);
		function fitSortPanel() {
			if (!sortDropdown.open) return;
			const bottomSpace = window.innerWidth <= 700 ? 80 : 20;
			sortPanel.style.maxHeight = Math.max(132, window.innerHeight - sortSummary.getBoundingClientRect().bottom - bottomSpace - 6) + 'px';
		}
		sortDropdown.addEventListener('toggle', fitSortPanel);
		window.addEventListener('resize', fitSortPanel);
		sort.closest('.cb-catalog-sort').hidden = true;
		sort.closest('.cb-catalog-sort').after(sortDropdown);
		function enhance() {
			const cards = nativeCards();
			cards.forEach((card, index) => {
				if (!card.dataset.catalogOrder) card.dataset.catalogOrder = String(index + 1);
				const title = card.querySelector('.category-title');
				const meta = metadata.products?.[pathFor(card)];
				const collection = collectionByTag.get(meta?.collection);
				if (meta && !card.dataset.catalogEnhanced) {
					card.dataset.catalogEnhanced = 'true';
					title.setAttribute('aria-label', title.textContent.trim());
					if (meta.shortTitle) title.textContent = meta.shortTitle;
					if (collection) title.before(node('span', 'cb-book-collection', collection.name + ' · ' + collection.english));
					if (meta.description) title.after(node('p', 'cb-book-description', meta.description));
				}
				// Preserve the native price element and product link.
				const price = card.querySelector('.price');
				if (price?.firstChild?.nodeType === 3) price.firstChild.textContent = price.firstChild.textContent.replace(/\.00\b/, '');
			});
			const mode = sort.value;
			const groupFor = card => {
				const meta = metadata.products?.[pathFor(card)];
				return mode === 'collection' ? collectionByTag.get(meta?.collection)?.name : meta?.binding;
			};
			const ordered = [...cards].sort((a, b) => {
				if (mode === 'price-asc') return priceFor(a) - priceFor(b);
				if (mode === 'price-desc') return priceFor(b) - priceFor(a);
				if (mode === 'name') return a.querySelector('.category-title').textContent.localeCompare(b.querySelector('.category-title').textContent, 'ru');
				if (mode === 'collection' || mode === 'binding') {
					const first = groupFor(a), second = groupFor(b);
					const comparison = first && second ? first.localeCompare(second, 'ru') : Number(!first) - Number(!second);
					if (comparison) return comparison;
				}
				return Number(a.dataset.catalogOrder) - Number(b.dataset.catalogOrder);
			});
			ordered.forEach((card, index) => card.style.order = index * 2);
			const items = catalog.querySelector('.widget-products__items');
			promotions.forEach((promo, index) => {
				promo.hidden = selected().size > 0 || mode !== 'recommended' || cards.length < 14;
				promo.style.order = index === 0 ? 11 : 27;
				if (items && promo.parentElement !== items) items.append(promo);
			});
			catalog.querySelector('[data-catalog-empty]')?.remove();
			if (!cards.length) {
				const existingMessage = catalog.querySelector('.widget-products__items > p');
				if (!existingMessage) { const empty = node('p', 'cb-catalog-empty', 'По выбранным параметрам книги не найдены. Измените фильтры или сбросьте их.'); empty.dataset.catalogEmpty = ''; catalog.append(empty); }
			}
			intro.querySelector('.cb-catalog-count').textContent = cards.length + '\u00a0' + (cards.length % 10 === 1 && cards.length % 100 !== 11 ? 'книга' : [2,3,4].includes(cards.length % 10) && ![12,13,14].includes(cards.length % 100) ? 'книги' : 'книг');
			sync();
		}
		let scheduled = false;
		new MutationObserver(records => {
			if (!records.some(record => [...record.addedNodes, ...record.removedNodes].some(n => n.nodeType === 1 && (n.matches('.category-block, .widget-products__items') || n.querySelector('.category-block'))))) return;
			if (!scheduled) { scheduled = true; queueMicrotask(() => { scheduled = false; enhance(); }); }
		}).observe(catalog, {childList:true, subtree:true});
		nativeFilters.addEventListener('change', () => queueMicrotask(sync));
		sort.addEventListener('change', () => {
			sortValue.textContent = sort.selectedOptions[0].textContent;
			sortPanel.querySelectorAll('input').forEach(input => input.checked = input.value === sort.value);
			enhance();
		});
		if (window.jQuery) {
			let pending;
			const isCatalog = settings => {
				const url = new URL(settings.url, location.href);
				return url.pathname === location.pathname && (url.searchParams.has('tags') || String(settings.data || '').includes('tags='));
			};
			jQuery(document).on('ajaxSend.cbCatalog', (_, xhr, settings) => {
				if (!isCatalog(settings)) return;
				if (pending && pending !== xhr && pending.readyState !== 4) pending.abort();
				pending = xhr; catalog.setAttribute('aria-busy','true'); intro.querySelector('.cb-catalog-error').hidden = true;
			}).on('ajaxComplete.cbCatalog', (_, xhr, settings) => {
				if (!isCatalog(settings) || pending !== xhr) return;
				catalog.setAttribute('aria-busy','false');
			}).on('ajaxError.cbCatalog', (_, xhr, settings) => {
				if (!isCatalog(settings) || xhr.statusText === 'abort') return;
				intro.querySelector('.cb-catalog-error').hidden = false;
				catalog.querySelector('.widget-products__items')?.style.removeProperty('opacity');
			});
		}
		enhance();
		intro.hidden = false; intro.dataset.initialized = 'true';
		root.classList.add('cb-catalog-ready'); document.body.classList.add('cb-catalog-redesign');
		function restoreQuery() {
			if (!window.jQuery) return;
			const tags = new URLSearchParams(location.search).get('tags') || '';
			const active = new Set(tags.split(';').filter(Boolean));
			inputs.forEach(input => { const on = active.has(input.dataset.tag); input.checked = on; input.classList.toggle('active', on); });
			sync();
			jQuery.ajax({url: location.href, data: {tags}, success: html => jQuery(catalog).html(html)});
		}
		if ((location.protocol === 'file:' || root.dataset.catalogPreview === 'snapshot') && new URLSearchParams(location.search).has('tags')) restoreQuery();
		window.addEventListener('popstate', restoreQuery);
	}
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true}); else init();
})();

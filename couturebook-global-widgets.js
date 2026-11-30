(function () {
	'use strict';
	if (window.__cbGlobalWidgets) return;
	window.__cbGlobalWidgets = true;

	// Use the CMS contracts without loading its catalogue/calculator bundles.
	var site = /(^|\.)couturebook\.ru$/.test(location.hostname) ? location.origin : 'https://couturebook.ru';
	var dialog = document.querySelector('#cb-city-dialog');
	if (!dialog) return;
	var input = dialog.querySelector('.cb-city-search');
	var results = dialog.querySelector('.cb-city-results');
	var status = dialog.querySelector('.cb-city-status');
	var retry = dialog.querySelector('.cb-city-retry');
	var country = readCookie('countryLocationId') || '1';
	var timer;
	var request;
	var cityRevision = 0;
	var syncing = false;
	var syncRevision = 0;

	function readCookie(name) {
		var part = document.cookie.split(';').find(function (item) { return item.trim().startsWith(name + '='); });
		try { return part ? decodeURIComponent(part.trim().slice(name.length + 1)) : ''; }
		catch (error) { return ''; }
	}

	function displayText(value) {
		return String(value).replace(/\u0451/g, 'е').replace(/\u0401/g, 'Е').replace(/(?<=[\p{L}\p{N}])[-‐](?=[\p{L}\p{N}])/gu, '\u2011')
			.replace(/\s+(?=[—–])/g, '\u00a0')
			.replace(/(?<![\p{L}\p{N}_])(а|и|но|да|или|либо|ни|не|что|чтобы|чтоб|как|если|то|хотя|пока|когда|поскольку|ибо|причем|зато|нежели|также|тоже|будто|словно|в|во|на|к|ко|с|со|у|о|об|обо|от|ото|до|по|из|изо|за|для|без|безо|над|надо|под|подо|перед|передо|пред|при|про|через|сквозь|между|меж|ради|около|возле|после|кроме|вместо|вокруг|вдоль|поперек|напротив|внутри|вне|среди|посреди|посредством|благодаря|согласно|вопреки|вследствие|ввиду|насчет)\s+/giu, '$1\u00a0');
	}

	function setCity(name, region) {
		document.querySelectorAll('.city-location-name').forEach(function (label) {
			label.textContent = displayText(name);
			label.title = displayText(region || '');
		});
	}

	function setCount(value) {
		if (!/^\d+$/.test(String(value))) return;
		var count = Number(value);
		document.querySelectorAll('.count-shopping-cart-icon').forEach(function (badge) {
			badge.textContent = count > 0 ? String(count) : '';
			badge.style.display = count > 0 ? 'inline' : 'none';
			badge.closest('a').setAttribute('aria-label', count > 0 ? 'Корзина. Заказов: ' + count : 'Корзина');
		});
	}

	// /empty renders the authenticated cart count and resolved city on the server.
	// Do not cache or persist a customer's cart count in localStorage.
	async function sync() {
		if (syncing) return;
		syncing = true;
		var revision = cityRevision;
		var cartRevision = syncRevision;
		try {
			var response = await fetch(site + '/empty', { credentials: 'include', cache: 'no-store', signal: AbortSignal.timeout(10000) });
			if (!response.ok) throw new Error('Widget state unavailable');
			var doc = new DOMParser().parseFromString(await response.text(), 'text/html');
			var badge = doc.querySelector('.count-shopping-cart-icon:not([data-cb-cart-count])') || doc.querySelector('.count-shopping-cart-icon');
			if (badge && cartRevision === syncRevision) setCount(badge.textContent.trim() || '0');
			var city = doc.querySelector('.city-location-name');
			if (city && city.textContent.trim() && revision === cityRevision) setCity(city.textContent.trim(), city.title);
		} catch (error) {
			// Keep server-rendered values and the working cart link when offline.
		} finally { syncing = false; }
	}

	async function loadCities() {
		country = readCookie('countryLocationId') || '1';
		clearTimeout(timer);
		if (request) request.abort();
		request = new AbortController();
		var current = request;
		var query = input.value.trim();
		status.textContent = 'Загружаем города…';
		results.replaceChildren();
		retry.hidden = true;
		results.setAttribute('aria-busy', 'true');
		try {
			var endpoint = query ? '/delivery/getCities/' : '/delivery/getMainCities/';
			var url = new URL(site + endpoint + encodeURIComponent(country));
			url.searchParams.set('lang', readCookie('front_language'));
			if (query) url.searchParams.set('q', query);
			var response = await fetch(url, { credentials: 'include', signal: AbortSignal.any([current.signal, AbortSignal.timeout(10000)]) });
			if (!response.ok) throw new Error('Cities unavailable');
			var data = await response.json();
			if (current.signal.aborted) return;
			var cities = Object.values(data).filter(function (city) { return city && city.id != null && typeof city.name === 'string'; });
			status.textContent = cities.length ? 'Выберите город из списка.' : 'Города не найдены. Измените запрос.';
			cities.forEach(function (city) {
				var button = document.createElement('button');
				button.type = 'button';
				button.className = 'cb-city-option';
				button.textContent = displayText(city.name + (query && city.region ? ' [' + city.region + ']' : ''));
				button.addEventListener('click', function () { selectCity(city); });
				results.appendChild(button);
			});
		} catch (error) {
			if (current.signal.aborted) return;
			status.textContent = 'Не удалось загрузить города. Попробуйте еще раз.';
			retry.hidden = false;
		} finally {
			if (request === current) results.removeAttribute('aria-busy');
		}
	}

	function selectCity(city) {
		var options = '; Max-Age=2592000; Path=/; SameSite=Lax' +
			(location.protocol === 'https:' ? '; Secure' : '') +
			(/(^|\.)couturebook\.ru$/.test(location.hostname) ? '; Domain=couturebook.ru' : '');
		// Remove legacy host-only cookies, as the CMS does, before writing shared ones.
		['cityLocationId', 'countryLocationId'].forEach(function (name) {
			document.cookie = name + '=; Max-Age=0; Path=/';
		});
		document.cookie = 'cityLocationId=' + encodeURIComponent(city.id) + options;
		document.cookie = 'countryLocationId=' + encodeURIComponent(country) + options;
		cityRevision++;
		setCity(city.name, city.region);
		document.querySelectorAll('.address-country').forEach(function (field) { field.value = country; });
		document.querySelectorAll('.address-city').forEach(function (field) { field.value = city.name; });
		document.querySelectorAll('.address-label').forEach(function (label) { label.textContent = displayText(city.name); });
		document.dispatchEvent(new CustomEvent('couturebook:city-change', { detail: { id: city.id, name: city.name, country: country } }));
		dialog.close();
		if (!dialog.hasAttribute('data-not-reload')) location.reload();
	}

	document.querySelectorAll('.cb-city-trigger').forEach(function (button) {
		button.addEventListener('click', function () {
			if (dialog.open) return;
			dialog.showModal();
			input.focus();
			loadCities();
		});
	});
	dialog.querySelector('.cb-city-close').addEventListener('click', function () { dialog.close(); });
	dialog.addEventListener('click', function (event) {
		var rect = dialog.getBoundingClientRect();
		if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
	});
	dialog.addEventListener('close', function () { clearTimeout(timer); if (request) request.abort(); });
	input.addEventListener('input', function () {
		if (request) request.abort();
		results.replaceChildren();
		status.textContent = 'Загружаем города…';
		clearTimeout(timer);
		timer = setTimeout(loadCities, 300);
	});
	retry.addEventListener('click', loadCities);
	document.addEventListener('couturebook:cart-count', function (event) { syncRevision++; setCount(event.detail?.count); });
	// Existing CMS code updates .count-shopping-cart-icon directly after add-to-cart.
	var badge = document.querySelector('.count-shopping-cart-icon');
	if (badge) new MutationObserver(function () {
		syncRevision++;
		var count = badge.textContent.trim();
		badge.closest('a').setAttribute('aria-label', count ? 'Корзина. Заказов: ' + count : 'Корзина');
	}).observe(badge, { childList: true, subtree: true, characterData: true });
	window.addEventListener('pageshow', sync);
	window.addEventListener('focus', sync);
	document.addEventListener('visibilitychange', function () { if (!document.hidden) sync(); });
	sync();
})();

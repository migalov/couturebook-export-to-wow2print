(() => {
	const header = document.querySelector('[data-cbh]');
	if (!header) return;
	const burger = header.querySelector('.cbh-burger');
	const backdrop = document.querySelector('.cbh-backdrop');
	const nav = header.querySelector('.cbh-nav');
	const toggles = [...header.querySelectorAll('.cbh-expand')];
	// The CMS may nest the header inside .main: never make our own ancestor inert.
	const background = [...document.querySelectorAll('main, .main, .content-html-source, .cb-footer')]
		.filter(element => !element.contains(header));
	const previousInert = new Map();
	const account = header.querySelector('.cbh-account');
	const closeAccount = (restoreFocus = false) => {
		if (!account?.open) return false;
		account.open = false;
		if (restoreFocus) account.querySelector('summary').focus();
		return true;
	};
	const cityWidget = header.querySelector('.cbh-preheader .cbh-city');
	const menuCity = header.querySelector('[data-cbh-current-city]');
	header.querySelector('.cbh-menu-city')?.addEventListener('click', () => {
		const trigger = cityWidget?.matches('.change-city-location') ? cityWidget : cityWidget?.querySelector('.change-city-location');
		trigger?.click();
	});
	if (cityWidget && menuCity) {
		const syncCurrentCity = () => {
			const trigger = cityWidget.matches('.change-city-location') ? cityWidget : cityWidget.querySelector('.change-city-location');
			if (trigger && trigger.tagName !== 'BUTTON') {
				trigger.setAttribute('role', 'button');
				trigger.tabIndex = 0;
				trigger.setAttribute('aria-haspopup', 'dialog');
			}
			const source = cityWidget.querySelector('.city-location-name');
			const name = source?.textContent.trim() || 'Выбрать город';
			if (menuCity.textContent !== name) menuCity.textContent = name;
			for (const attribute of ['title', 'data-original-title']) {
				const value = source?.getAttribute(attribute);
				if (value === null || value === undefined) menuCity.removeAttribute(attribute);
				else if (menuCity.getAttribute(attribute) !== value) menuCity.setAttribute(attribute, value);
			}
		};
		new MutationObserver(syncCurrentCity).observe(cityWidget, {childList: true, characterData: true, attributes: true, subtree: true, attributeFilter: ['title','data-original-title']});
		syncCurrentCity();
	}
	header.addEventListener('keydown', event => {
		const city = event.target.closest('.change-city-location[role="button"]');
		if (!city || city.tagName === 'BUTTON' || (event.key !== 'Enter' && event.key !== ' ')) return;
		event.preventDefault();
		city.click();
	});
	const menuList = header.querySelector('.cbh-list');
	const menuLinks = [...menuList.querySelectorAll(':scope > .cbh-item > .cbh-item-row > a')];
	const updateMenuBounds = () => {
		if (innerWidth <= 1100) return;
		const visibleLinks = menuLinks.filter(link => link.getClientRects().length);
		if (!visibleLinks.length) return;
		const first = visibleLinks[0].getBoundingClientRect();
		const last = visibleLinks.at(-1).getBoundingClientRect();
		header.style.setProperty('--cbh-menu-content-left', `${first.left - header.getBoundingClientRect().left}px`);
		header.style.setProperty('--cbh-menu-content-width', `${last.right - first.left}px`);
	};
	const menuBoundsObserver = new ResizeObserver(updateMenuBounds);
	[menuList, ...menuLinks].forEach(element => menuBoundsObserver.observe(element));
	document.fonts.ready.then(updateMenuBounds);
	updateMenuBounds();
	const preheader = header.querySelector('.cbh-preheader');
	const preheaderDetails = [...header.querySelectorAll('.cbh-preheader details')];
	const closePreheader = (restoreFocus = false) => {
		const active = preheaderDetails.find(details => details.open);
		preheaderDetails.forEach(details => { details.open = false; });
		if (restoreFocus) active?.querySelector('summary').focus();
		return Boolean(active);
	};
	if (preheader) {
		const left = preheader.querySelector('.cbh-preheader-left');
		const news = preheader.querySelector('.cbh-preheader-news');
		const links = preheader.querySelector('.cbh-preheader-links');
		const updatePreheaderLayout = () => {
			if (innerWidth <= 1100) { preheader.classList.remove('is-compact'); return; }
			const previousStyle = news.style.cssText;
			news.style.cssText += ';position:absolute;width:max-content;max-width:none;';
			const newsWidth = news.getBoundingClientRect().width;
			news.style.cssText = previousStyle;
			const style = getComputedStyle(preheader);
			const available = preheader.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
			const sideWidth = Math.max(left.getBoundingClientRect().width, links.getBoundingClientRect().width);
			preheader.classList.toggle('is-compact', newsWidth + 2 * sideWidth + 2 * parseFloat(style.columnGap) > available);
		};
		const updatePreheaderHeight = () => header.style.setProperty('--cbh-preheader-height', `${preheader.getBoundingClientRect().height}px`);
		const preheaderObserver = new ResizeObserver(() => { updatePreheaderLayout(); updatePreheaderHeight(); });
		[preheader, left, news, links].forEach(element => preheaderObserver.observe(element));
		new MutationObserver(updatePreheaderLayout).observe(news, {childList: true, characterData: true, subtree: true});
		document.fonts.ready.then(updatePreheaderLayout);
		updatePreheaderLayout();
		updatePreheaderHeight();
		const desktopPreheaderHover = matchMedia('(min-width: 1101px) and (hover: hover)');
		preheaderDetails.forEach(details => {
			details.addEventListener('pointerenter', event => {
				if (!desktopPreheaderHover.matches || event.pointerType !== 'mouse') return;
				preheaderDetails.forEach(other => { other.open = other === details; });
			});
			details.addEventListener('pointerleave', event => {
				if (desktopPreheaderHover.matches && event.pointerType === 'mouse') details.open = false;
			});
			details.querySelector('summary').addEventListener('click', event => {
				// Linked headings keep their normal navigation, just like on the site.
				if (event.target.closest('a[href]')) return;
				if (desktopPreheaderHover.matches && event.detail > 0 && event.pointerType !== 'touch') event.preventDefault();
			});
			details.addEventListener('toggle', () => {
				if (details.open) preheaderDetails.filter(other => other !== details).forEach(other => { other.open = false; });
			});
		});
		desktopPreheaderHover.addEventListener('change', () => closePreheader());
		document.addEventListener('click', event => {
			if (!preheaderDetails.some(details => details.contains(event.target))) closePreheader();
		});
		preheader.addEventListener('focusout', event => {
			if (!preheaderDetails.some(details => details.contains(event.relatedTarget))) closePreheader();
		});
	}
	let drawer = false;
	let previousOverflow = '';
	let hoverTimer;
	if (account) {
		account.addEventListener('toggle', () => {
			if (!account.open) return;
			clearTimeout(hoverTimer);
			closePreheader();
			panels();
		});
		account.querySelector('summary').addEventListener('keydown', event => {
			if (event.key !== 'ArrowDown') return;
			event.preventDefault();
			account.open = true;
			account.querySelector('.cbh-account-panel a').focus();
		});
		account.addEventListener('focusout', event => { if (!account.contains(event.relatedTarget)) closeAccount(); });
		document.addEventListener('click', event => { if (!account.contains(event.target)) closeAccount(); });
	}
	let rootMenuScroll = 0;
	function panels(active = null) {
		const mobilePanel = drawer && innerWidth <= 1100 && Boolean(active);
		if (mobilePanel && !nav.classList.contains("has-submenu")) rootMenuScroll = nav.scrollTop;
		nav.classList.toggle("has-submenu", mobilePanel);
		header.querySelectorAll(".cbh-extra,.cbh-contact,.cbh-social").forEach(element => { element.inert = mobilePanel; });
		if (active) closeAccount();
		toggles.forEach(button => {
			const open = button === active;
			button.setAttribute('aria-expanded', String(open));
			const item = button.closest('.cbh-item');
			item.classList.toggle('is-mobile-active', mobilePanel && open);
			item.querySelector('.cbh-item-row').inert = mobilePanel;
			item.inert = mobilePanel && !open;
			const panel = document.getElementById(button.getAttribute('aria-controls'));
			if (open && panel.hidden) panel.scrollTop = 0;
			panel.hidden = !open;
			panel.inert = !open;
		});
		if (mobilePanel) nav.scrollTop = 0;
		if (drawer && !mobilePanel) {
			nav.scrollTop = rootMenuScroll;
			header.querySelectorAll('.cbh-item').forEach(item => { item.inert = false; });
		}
		header.classList.toggle('is-expanded', Boolean(active));
		backdrop.hidden = !drawer && !active;
	}
	function setDrawer(open) {
		const wasOpen = drawer;
		closeAccount();
		closePreheader();
		drawer = open;
		onScroll();
		panels();
		if (open && !wasOpen) { rootMenuScroll = 0; nav.scrollTop = 0; }
		header.classList.toggle('is-drawer', open);
		burger.setAttribute('aria-expanded', String(open));
		burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
		backdrop.hidden = !open;
		if (open && !wasOpen) { previousOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden'; }
		else if (!open && wasOpen) document.body.style.overflow = previousOverflow;
		for (const element of background) {
			if (open && !wasOpen) previousInert.set(element, element.inert);
			element.inert = open || (previousInert.get(element) ?? false);
		}
		if (!open) previousInert.clear();
		if (preheader) preheader.inert = open;
		nav.inert = !open && innerWidth <= 1100;
		if (open && !wasOpen) header.querySelector('.cbh-menu-close').focus({preventScroll: true});
	}
	header.querySelectorAll('.cbh-menu-back').forEach(back => back.addEventListener('click', () => {
		const toggle = toggles.find(button => button.getAttribute('aria-controls') === back.closest('.cbh-panel').id);
		panels();
		toggle.previousElementSibling.focus({preventScroll: true});
	}));
	header.querySelector('.cbh-menu-close').addEventListener('click', () => { setDrawer(false); burger.focus(); });
	burger.addEventListener('click', () => setDrawer(!drawer));
	backdrop.addEventListener('click', () => { setDrawer(false); burger.focus(); });
	toggles.forEach(button => {
		const link = button.previousElementSibling;
		link.addEventListener('click', event => {
			if (!drawer || innerWidth > 1100 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
			event.preventDefault();
			panels(button);
			document.getElementById(button.getAttribute('aria-controls')).querySelector('.cbh-menu-back').focus();
		});
		link.addEventListener('keydown', event => {
			if (innerWidth <= 1100 || event.key !== 'ArrowDown') return;
			event.preventDefault();
			clearTimeout(hoverTimer);
			panels(button);
			document.getElementById(button.getAttribute('aria-controls')).querySelector('.cbh-group a')?.focus();
		});
		button.addEventListener('click', () => {
			clearTimeout(hoverTimer);
			panels(button.getAttribute('aria-expanded') === 'true' ? null : button);
			if (drawer && button.getAttribute('aria-expanded') === 'true') document.getElementById(button.getAttribute('aria-controls')).querySelector('.cbh-menu-back').focus();
		});
		button.closest('li').addEventListener('pointerenter', event => {
			if (drawer || event.pointerType !== 'mouse' || innerWidth <= 1100) return;
			clearTimeout(hoverTimer); hoverTimer = setTimeout(() => panels(button), 100);
		});
	});
	header.querySelectorAll('.cbh-item').forEach(item => {
		if (item.querySelector('.cbh-expand')) return;
		item.addEventListener('pointerenter', () => { clearTimeout(hoverTimer); if (!drawer) panels(); });
	});
	header.addEventListener('pointerleave', () => { clearTimeout(hoverTimer); if (!drawer) panels(); });
	nav.addEventListener('focusout', event => { if (!drawer && !nav.contains(event.relatedTarget)) panels(); });
	document.addEventListener('keydown', event => {
		if (event.key === 'Escape') {
			if (closeAccount(true)) return;
			if (closePreheader(true)) return;
			const active = toggles.find(b => b.getAttribute('aria-expanded') === 'true');
			if (active) { panels(); (innerWidth > 1100 ? active.previousElementSibling : active).focus(); }
			else if (drawer) { setDrawer(false); burger.focus(); }
		}
		if (event.key !== 'Tab' || !drawer) return;
		const focusable = [...document.querySelectorAll('.cbh a,.cbh button,.cbh summary,.cbh-mobile-dock a,.cbh-mobile-dock button')].filter(el => el.getClientRects().length && !el.closest('[inert]') && getComputedStyle(el).visibility !== 'hidden');
		const first = focusable[0], last = focusable.at(-1);
		if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
		else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
	});
	const mobileDock = document.querySelector('.cbh-mobile-dock');
	const onScroll = () => {
		const hasHomeHero = document.documentElement.hasAttribute('data-cbh-home') || Boolean(document.getElementById('cb-hero-main'));
		header.classList.toggle('is-home', hasHomeHero);
		header.classList.toggle('is-solid', scrollY > 24 || !hasHomeHero);
		mobileDock?.classList.toggle('is-hero-top', !drawer && hasHomeHero && scrollY <= 0);
		document.documentElement.setAttribute('data-cbh-ready', '');
	};
	// The CMS embeds this script before the page's hero markup.
	document.addEventListener('DOMContentLoaded', onScroll);
	addEventListener('pageshow', onScroll);
	addEventListener('scroll', onScroll, { passive: true }); onScroll();
	const breakpoint = matchMedia('(max-width: 1100px)');
	breakpoint.addEventListener('change', () => { setDrawer(false); panels(); });
	nav.inert = breakpoint.matches;
	document.querySelector('[data-preview-toggle]')?.addEventListener('click', event => {
		const solid = header.classList.toggle('is-forced');
		event.currentTarget.setAttribute('aria-pressed', String(solid));
		event.currentTarget.textContent = solid ? 'Прозрачная шапка' : 'Светлая шапка';
		scrollTo({top: 0, behavior: 'instant'});
	});
})();

(() => {
	const header = document.querySelector('[data-cbh]');
	const dock = document.querySelector('.cbh-mobile-dock');
	if (!header) return;
	const root = document.documentElement;
	root.setAttribute('data-cbh-site', '');
	const preheader = header.querySelector('.cbh-preheader');
	let initialAnchorSettled = false;
	let userNavigated = false;
	for (const event of ['pointerdown', 'keydown', 'wheel', 'touchstart']) {
		addEventListener(event, () => { userNavigated = true; }, {once: true, passive: true});
	}
	const settleInitialAnchor = () => {
		if (initialAnchorSettled || userNavigated || !location.hash || location.hash === '#') return;
		let target;
		try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); }
		catch { return; }
		if (!target) return;
		initialAnchorSettled = true;
		// Reapply a deep link after fonts/images finish changing header geometry.
		const previous = root.style.scrollBehavior;
		root.style.scrollBehavior = 'auto';
		target.scrollIntoView({block: 'start', behavior: 'instant'});
		root.style.scrollBehavior = previous;
	};
	const updateGeometry = () => {
		const height = Math.ceil(header.getBoundingClientRect().height);
		const dockHeight = dock && getComputedStyle(dock).display !== 'none' ? Math.ceil(dock.getBoundingClientRect().height) : 0;
		const preheaderHeight = preheader ? Math.ceil(preheader.getBoundingClientRect().height) : 0;
		for (const [property, value] of [['--cbh-header-height', height], ['--cbh-dock-height', dockHeight], ['--cbh-preheader-height', preheaderHeight]]) {
			const size = `${value}px`;
			if (root.style.getPropertyValue(property) !== size) root.style.setProperty(property, size);
		}
	};
	const observer = new ResizeObserver(updateGeometry);
	observer.observe(header);
	if (dock) observer.observe(dock);
	addEventListener('resize', updateGeometry, {passive: true});
	addEventListener('pageshow', updateGeometry);
	const loaded = document.readyState === 'complete' ? Promise.resolve() : new Promise(resolve => addEventListener('load', resolve, {once: true}));
	Promise.all([document.fonts.ready, loaded]).then(() => {
		updateGeometry();
		requestAnimationFrame(settleInitialAnchor);
	});
	updateGeometry();
	// Release the background before the browser follows an in-page menu link.
	header.addEventListener('click', event => {
		const link = event.target.closest('a[href]');
		if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
		const url = new URL(link.href, location.href);
		if (url.origin === location.origin && url.pathname === location.pathname && url.search === location.search && url.hash && header.classList.contains('is-drawer')) {
			header.querySelector('.cbh-menu-close').click();
		}
	});
})();


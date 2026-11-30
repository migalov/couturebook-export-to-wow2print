(() => {
	const header = document.querySelector('[data-cbh]');
	const dock = document.querySelector('.cbh-mobile-dock');
	if (!header) return;
	const root = document.documentElement;
	root.setAttribute('data-cbh-site', '');
	const updateGeometry = () => {
		const height = Math.ceil(header.getBoundingClientRect().height);
		const dockHeight = dock && getComputedStyle(dock).display !== 'none' ? Math.ceil(dock.getBoundingClientRect().height) : 0;
		for (const [property, value] of [['--cbh-header-height', height], ['--cbh-dock-height', dockHeight]]) {
			const size = `${value}px`;
			if (root.style.getPropertyValue(property) !== size) root.style.setProperty(property, size);
		}
	};
	const observer = new ResizeObserver(updateGeometry);
	observer.observe(header);
	if (dock) observer.observe(dock);
	addEventListener('resize', updateGeometry, {passive: true});
	addEventListener('pageshow', updateGeometry);
	document.fonts.ready.then(updateGeometry);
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

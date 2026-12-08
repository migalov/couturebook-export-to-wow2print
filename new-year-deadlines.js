/* Match collection heroes to the viewport below the actual header offset. */
(() => {
	'use strict';
	const hero = document.querySelector('.nd-hero');
	if (!hero) return;
	const header = document.querySelector('[data-cbh], header.cbh');
	const dock = document.querySelector('.cbh-mobile-dock');
	let frame = 0;
	function update() {
		frame = 0;
		const top = Math.max(0, hero.getBoundingClientRect().top + window.scrollY);
		const viewport = window.visualViewport?.height || window.innerHeight;
		const dockHeight = dock && getComputedStyle(dock).display !== 'none'
			? dock.getBoundingClientRect().height : 0;
		hero.style.setProperty('--nd-hero-height', Math.max(1, Math.floor(viewport - top - dockHeight)) + 'px');
	}
	function schedule() {
		if (!frame) frame = requestAnimationFrame(update);
	}
	if (header) new ResizeObserver(schedule).observe(header);
	if (dock) new ResizeObserver(schedule).observe(dock);
	window.addEventListener('resize', schedule, { passive: true });
	window.visualViewport?.addEventListener('resize', schedule, { passive: true });
	document.fonts.ready.then(schedule);
	update();
})();

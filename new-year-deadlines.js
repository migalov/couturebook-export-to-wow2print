/* Enable the shared transparent header and dock before their initialization. */
document.documentElement.setAttribute('data-cbh-home', '');

/* The header and dock overlay the first screen. */
(() => {
	'use strict';
	function init() {
		const hero = document.querySelector('.nd-hero');
		if (!hero) return;
		const header = document.querySelector('[data-cbh], header.cbh');
		const dock = document.querySelector('.cbh-mobile-dock');
		let frame = 0;
		function update() {
			frame = 0;
			const top = Math.max(0, hero.getBoundingClientRect().top + window.scrollY);
			const viewport = window.visualViewport?.height || window.innerHeight;
			hero.style.setProperty('--nd-hero-height', Math.max(1, Math.floor(viewport - top)) + 'px');
		}
		function schedule() {
			if (!frame) frame = requestAnimationFrame(update);
		}
		if (header) new ResizeObserver(schedule).observe(header);
		if (dock) new ResizeObserver(schedule).observe(dock);
		window.addEventListener('resize', schedule, { passive: true });
		window.addEventListener('load', schedule, { once: true });
		window.addEventListener('pageshow', schedule);
		window.visualViewport?.addEventListener('resize', schedule, { passive: true });
		document.fonts.ready.then(schedule);
		update();
	}
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init, { once: true });
	} else {
		init();
	}
})();

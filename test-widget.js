// The CMS binds category navigation globally. Keep its hash behavior locally.
(() => {
	const widget = document.querySelector('.site-widget-instance-478');
	if (!widget) return;
	widget.querySelectorAll('.catalog-name').forEach(item => {
		item.addEventListener('click', () => {
			const link = item.querySelector('.catalog-link');
			if (link) window.location.hash = 'category=' + link.dataset.category;
		});
	});
})();

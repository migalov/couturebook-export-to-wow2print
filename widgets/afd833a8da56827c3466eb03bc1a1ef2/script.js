(() => {
	function init() {
		document.querySelectorAll('.cb-wedding-selection').forEach(section => {
			if (section.dataset.cbWeddingSelectionReady) return;
			const tabs = [...section.querySelectorAll('[data-wedding-product-tab]')];
			const panels = [...section.querySelectorAll('[data-wedding-product-panel]')];
			if (!tabs.length || tabs.length !== panels.length) return;
			section.dataset.cbWeddingSelectionReady = 'true';
			const prefix = 'cb-wedding-selection-' + (window.cbWeddingSelectionSequence = (window.cbWeddingSelectionSequence || 0) + 1);
			const title = section.querySelector('h2');
			title.id = prefix + '-title';
			section.setAttribute('aria-labelledby', title.id);
			if ([...document.querySelectorAll('[id="wedding-selection"]')].indexOf(section) > 0) section.id = prefix;
			tabs.forEach((tab, index) => {
				tab.id = prefix + '-tab-' + index;
				panels[index].id = prefix + '-panel-' + index;
				tab.setAttribute('aria-controls', panels[index].id);
				panels[index].setAttribute('aria-labelledby', tab.id);
			});
			const row = section.querySelector('[role="tablist"]');
			const status = section.querySelector('[role="status"]');
			function select(index) {
				tabs.forEach((tab, i) => {
					tab.setAttribute('aria-selected', String(i === index));
					tab.tabIndex = i === index ? 0 : -1;
					panels[i].hidden = i !== index;
				});
				const tabRect = tabs[index].getBoundingClientRect();
				const rowRect = row.getBoundingClientRect();
				if (tabRect.left < rowRect.left) row.scrollLeft += tabRect.left - rowRect.left;
				else if (tabRect.right > rowRect.right) row.scrollLeft += tabRect.right - rowRect.right;
				status.textContent = 'Подборка: ' + tabs[index].textContent.trim();
			}
			tabs.forEach((tab, index) => {
				tab.addEventListener('click', () => select(index));
				tab.addEventListener('keydown', event => {
					if (event.altKey || event.ctrlKey || event.metaKey) return;
					let next;
					if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
					if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
					if (event.key === 'Home') next = 0;
					if (event.key === 'End') next = tabs.length - 1;
					if (next === undefined) return;
					event.preventDefault();
					select(next);
					tabs[next].focus({ preventScroll: true });
				});
			});
		});
	}
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
	else init();
})();

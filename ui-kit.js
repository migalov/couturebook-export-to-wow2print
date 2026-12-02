(() => {
	'use strict';
	const root = document.querySelector('.cb-ui-kit');
	if (!root) return;
	const tabs = [...root.querySelectorAll('[data-tab]')];
	const occasions = [...root.querySelectorAll('[data-occasion-group]')];
	const selections = [...root.querySelectorAll('[data-selection-group]')];
	const panel = root.querySelector('#event-products');
	let current = 0;
	function select(index, occasion = 0) {
		current = index;
		tabs.forEach((tab, i) => { tab.setAttribute('aria-selected', String(i === index)); tab.tabIndex = i === index ? 0 : -1; });
		occasions.forEach((group, i) => {
			group.hidden = i !== index;
			group.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.occasionChoice) === occasion)));
		});
		selections.forEach(group => { group.hidden = Number(group.dataset.selectionGroup) !== index || Number(group.dataset.selectionOccasion) !== occasion; });
		panel.setAttribute('aria-labelledby', tabs[index].id);
		root.querySelector('#selection-status').textContent = `Подборка: ${tabs[index].textContent.trim()}, ${occasions[index].querySelector('[aria-pressed="true"]').textContent}`;
	}
	tabs.forEach((tab, i) => {
		tab.addEventListener('click', () => select(i));
		tab.addEventListener('keydown', event => {
			const next = { ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key];
			if (next === undefined) return;
			event.preventDefault(); select(next); tabs[next].focus();
		});
	});
	occasions.forEach(group => group.addEventListener('click', event => {
		const button = event.target.closest('[data-occasion-choice]');
		if (button) select(current, Number(button.dataset.occasionChoice));
	}));
	root.querySelectorAll('[data-event]').forEach(link => link.addEventListener('click', () => select(Number(link.dataset.event), Number(link.dataset.occasion))));
	root.querySelectorAll('[data-theme]').forEach(button => button.addEventListener('click', () => {
		root.querySelector('.uk-themed').dataset.background = button.dataset.theme;
		root.querySelectorAll('[data-theme]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
	}));
	const track = root.querySelector('.ny-events-grid');
	const dots = [...root.querySelectorAll('.ny-carousel-pagination button')];
	const offset = i => track.children[i].getBoundingClientRect().left - track.children[0].getBoundingClientRect().left;
	dots.forEach((button, i) => button.addEventListener('click', () => track.scrollTo({ left: offset(i), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })));
	track.addEventListener('scroll', () => {
		let nearest = 0;
		dots.forEach((_, i) => { if (Math.abs(offset(i) - track.scrollLeft) < Math.abs(offset(nearest) - track.scrollLeft)) nearest = i; });
		dots.forEach((button, i) => { if (i === nearest) button.setAttribute('aria-current', 'true'); else button.removeAttribute('aria-current'); });
	}, { passive: true });
	const quantity = root.querySelector('.uk-quantity');
	quantity.addEventListener('click', event => {
		const button = event.target.closest('[data-step]');
		if (!button) return;
		const output = quantity.querySelector('output');
		output.value = String(Math.max(1, Math.min(99, Number(output.value) + Number(button.dataset.step))));
		quantity.querySelector('[data-step="-1"]').disabled = Number(output.value) === 1;
		quantity.querySelector('[data-step="1"]').disabled = Number(output.value) === 99;
	});
	const form = root.querySelector('.uk-demo-form');
	form.addEventListener('submit', event => {
		event.preventDefault();
		const field = form.querySelector('input');
		const button = form.querySelector('button');
		const status = form.querySelector('[role="status"]');
		if (button.disabled) return;
		const valid = field.validity.valid;
		field.setAttribute('aria-invalid', String(!valid));
		status.dataset.state = valid ? 'pending' : 'error';
		if (!valid) { status.textContent = 'Укажите полный адрес электронной почты.'; field.focus(); return; }
		button.disabled = true; form.setAttribute('aria-busy', 'true'); status.textContent = 'Проверяем данные…';
		setTimeout(() => { button.disabled = false; form.removeAttribute('aria-busy'); status.dataset.state = 'success'; status.textContent = 'Готово. Демонстрация завершена, данные остались на странице.'; }, 700);
	});
	root.querySelectorAll('.uk-copy').forEach(button => button.addEventListener('click', async () => {
		try {
			await navigator.clipboard.writeText(button.parentElement.querySelector('code').textContent);
			button.textContent = 'HTML скопирован';
		} catch {
			const range = document.createRange(); range.selectNodeContents(button.parentElement.querySelector('code'));
			const selection = getSelection(); selection.removeAllRanges(); selection.addRange(range);
			button.textContent = 'Код выделен: Ctrl+C';
		}
	}));
})();
(() => {
	const group = document.querySelector('.uk-catalog-chip-demo');
	if (!group) return;
	group.addEventListener('click', event => {
		const selected = event.target.closest('button');
		if (selected) group.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button === selected)));
	});
})();

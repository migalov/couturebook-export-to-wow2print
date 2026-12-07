(() => {
	'use strict';
	const $ = id => document.getElementById(id);
	const fields = ['name', 'id', 'html', 'css', 'js'];
	let htmlDocument = '';
	const bodyPattern = /(<body\b[^>]*>)([\s\S]*?)(<\/body\s*>)/i;
	const editorHtml = html => bodyPattern.exec(html)?.[2].trim() ?? html;
	function sourceHtml() {
		const html = $('html').value;
		// Keep the existing document's head and body attributes outside the editor.
		// A pasted full document remains supported; new widgets can stay fragments.
		if (/^\s*(?:<!doctype\b|<html\b|<head\b|<body\b)/i.test(html)) return html;
		return bodyPattern.test(htmlDocument)
			? htmlDocument.replace(bodyPattern, (_, open, body, close) => open + '\n' + html + '\n' + close)
			: html;
	}
	const snapshot = () => ({ ...Object.fromEntries(fields.map(key => [key, $(key).value])), html: sourceHtml(), id: $('id').value.trim().toLowerCase() || undefined });
	let token, widget = null, items = [], dirty = false, busy = false, loading = false;
	let request = 0;
	const notify = (text, error = false) => { $('message').textContent = text; $('message').classList.toggle('error', error); };
	const state = () => {
		$('state').textContent = busy ? 'Сохранение…' : dirty ? 'Есть изменения' : widget?.version ? 'Версия сохранена' : 'Новая версия';
		$('save').disabled = busy || loading;
		$('new').disabled = busy || loading;
		fields.forEach(key => { $(key).disabled = loading; });
		document.querySelectorAll('[data-copy]').forEach(button => { button.disabled = loading; });
	};
	async function api(path, options = {}) {
		const response = await fetch('/api/' + path, { ...options, headers: { 'Content-Type': 'application/json', 'X-Admin-Token': token, ...options.headers } });
		const data = await response.json();
		if (!response.ok) throw new Error(data.error || 'Ошибка запроса. Повторите попытку.');
		return data;
	}
	function renderList() {
		const query = $('search').value.toLocaleLowerCase();
		const visible = items.filter(item => (item.name + item.id).toLocaleLowerCase().includes(query));
		$('widgets').replaceChildren();
		visible.forEach(item => {
			const button = document.createElement('button');
			button.type = 'button';
			button.className = 'widget-item';
			button.setAttribute('aria-current', String(widget?.id === item.id));
			button.append(document.createTextNode(item.name));
			const detail = document.createElement('small');
			detail.textContent = item.version ? 'Сохраненная версия' : 'Исходный виджет';
			button.append(detail);
			button.disabled = busy || loading;
			button.addEventListener('click', () => openWidget(item.id));
			$('widgets').append(button);
		});
		if (!visible.length) $('widgets').textContent = query ? 'Ничего не найдено.' : 'Создайте первый виджет.';
	}
	function publication() {
		$('assets').replaceChildren();
		$('embed').value = widget?.embed || '';
		$('embed').hidden = !widget?.embed;
		$('copy').disabled = !widget?.embed;
		$('publish-note').textContent = widget?.assets ? 'Загрузите файлы на сайт с сохранением путей. Вставьте этот код в нужное место страницы. Адреса начинаются от корня сайта.' : 'Сохраните виджет, чтобы получить файлы с хешами и код подключения.';
		Object.entries(widget?.assets || {}).forEach(([kind, path]) => {
			const link = document.createElement('a');
			link.href = '/' + path;
			link.download = path.split('/').at(-1);
			link.textContent = kind.toUpperCase() + ' · ' + path;
			$('assets').append(link);
		});
	}
	function preview() {
		// Opaque-origin sandbox: edited scripts cannot read the admin or its API token.
		const doc = new DOMParser().parseFromString(sourceHtml(), 'text/html');
		doc.querySelectorAll('base').forEach(node => node.remove());
		doc.querySelectorAll('link[rel="stylesheet"]').forEach(node => {
			if (/^(?:\.\/)?style\.css$/.test(node.getAttribute('href'))) node.remove();
		});
		doc.querySelectorAll('script[src]').forEach(node => {
			if (/^(?:\.\/)?script\.js$/.test(node.getAttribute('src'))) node.remove();
		});
		const base = doc.createElement('base');
		base.href = widget?.id ? location.origin + '/widgets/' + widget.id + '/' : location.origin + '/';
		doc.head.prepend(base);
		const meta = doc.createElement('meta');
		meta.name = 'viewport'; meta.content = 'width=device-width, initial-scale=1'; doc.head.append(meta);
		if (!doc.head.querySelector('meta[charset]')) {
			const charset = doc.createElement('meta'); charset.setAttribute('charset', 'utf-8'); doc.head.prepend(charset);
		}
		if (!doc.documentElement.lang) doc.documentElement.lang = 'ru';
		const style = doc.createElement('style'); style.textContent = $('css').value; doc.head.append(style);
		const script = doc.createElement('script'); script.textContent = $('js').value; doc.body.append(script);
		$('preview').srcdoc = '<!doctype html>\n' + doc.documentElement.outerHTML;
	}
	function fill(value) {
		widget = value;
		htmlDocument = value?.html || '';
		fields.forEach(key => { $(key).value = value?.[key] || ''; });
		$('html').value = editorHtml(value?.html || '');
		$('identity').textContent = value?.id || 'Новый виджет';
		dirty = false;
		state(); renderList(); publication(); preview();
	}
	const discard = () => !dirty || window.confirm('Есть несохраненные изменения. Перейти без сохранения?');
	async function history() {
		const id = widget?.id;
		$('history').replaceChildren();
		if (!id) { $('history').textContent = 'Пока нет сохраненных версий.'; return; }
		try {
			const entries = await api('widgets/' + id + '/versions');
			if (widget?.id !== id) return;
			if (!entries.length) $('history').textContent = 'Пока нет сохраненных версий.';
			entries.forEach(entry => {
				const row = document.createElement('div'); row.className = 'version-row';
				const time = document.createElement('time'); time.dateTime = entry.savedAt; time.textContent = new Date(entry.savedAt).toLocaleString('ru-RU');
				const code = document.createElement('code'); code.textContent = entry.version.slice(0, 12) + (widget.version === entry.version ? ' · текущая' : '');
				const button = document.createElement('button'); button.type = 'button'; button.textContent = 'Загрузить в редактор';
				button.addEventListener('click', async () => {
					if (busy || loading || !discard()) return;
					loading = true; state();
					try {
						const old = await api('widgets/' + id + '?version=' + entry.version);
						htmlDocument = old.html;
						fields.filter(key => key !== 'id').forEach(key => { $(key).value = old[key]; });
						$('html').value = editorHtml(old.html);
						dirty = true; preview();
						notify('Старая версия загружена в редактор. Сохраните ее как новую версию.');
					} catch (error) { notify(error.message, true); }
					finally { loading = false; state(); }
				});
				row.append(time, code, button); $('history').append(row);
			});
		} catch (error) { if (widget?.id === id) notify(error.message, true); }
	}
	async function openWidget(id) {
		if (busy || loading || !discard()) return;
		const own = ++request;
		loading = true; state(); renderList();
		try {
			const value = await api('widgets/' + id);
			if (own !== request) return;
			fill(value); notify(''); await history();
		} catch (error) { notify(error.message, true); }
		finally { loading = false; state(); renderList(); }
	}
	$('editor').addEventListener('submit', async event => {
		event.preventDefault();
		if (busy || loading || !$('editor').reportValidity()) return;
		const input = snapshot();
		input.expectedVersion = widget?.version ?? null;
		const before = JSON.stringify(input);
		busy = true; state(); renderList(); notify('');
		try {
			const saved = await api('widgets' + (widget?.id ? '/' + widget.id : ''), { method: widget?.id ? 'PUT' : 'POST', body: JSON.stringify(input) });
			widget = saved;
			$('identity').textContent = saved.id;
			const after = snapshot();
			after.expectedVersion = input.expectedVersion;
			dirty = before !== JSON.stringify(after);
			htmlDocument = saved.html;
			if (after.id === input.id) $('id').value = saved.id;
			publication();
			notify(dirty ? 'Версия сохранена. Новые правки в редакторе еще не сохранены.' : 'Версия сохранена. CSS и JS получили новые хеши.');
			items = await api('widgets');
			await history();
		} catch (error) { notify(error.message, true); }
		finally { busy = false; state(); renderList(); }
	});
	fields.forEach(key => $(key).addEventListener('input', () => { dirty = true; state(); }));
	['html', 'css', 'js'].forEach(key => $(key).addEventListener('keydown', event => {
		if (event.key !== 'Tab' || event.shiftKey) return;
		event.preventDefault();
		const input = event.target;
		input.setRangeText('\t', input.selectionStart, input.selectionEnd, 'end');
		dirty = true; state();
	}));
	$('new').addEventListener('click', () => {
		if (busy || loading || !discard()) return;
		fill(null); history(); notify(''); $('name').focus();
	});
	$('search').addEventListener('input', renderList);
	$('refresh').addEventListener('click', preview);
	$('width').addEventListener('change', () => { $('preview').style.width = $('width').value; });
	document.querySelectorAll('[data-copy]').forEach(button => {
		button.addEventListener('click', async () => {
			const field = $(button.dataset.copy);
			const label = button.dataset.copy.toUpperCase();
			try {
				await navigator.clipboard.writeText(field.value);
				notify(label + ': код скопирован.');
			} catch {
				field.focus(); field.select();
				notify(label + ': код выделен. Нажмите Ctrl+C.');
			}
		});
	});
	$('copy').addEventListener('click', async () => {
		try { await navigator.clipboard.writeText($('embed').value); notify('Код подключения скопирован.'); }
		catch { $('embed').focus(); $('embed').select(); notify('Выделен код подключения. Нажмите Ctrl+C.'); }
	});
	window.addEventListener('beforeunload', event => { if (dirty || busy) { event.preventDefault(); event.returnValue = ''; } });
	document.addEventListener('keydown', event => {
		if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); $('editor').requestSubmit(); }
	});
	(async () => {
		try {
			({ token } = await api('session'));
			items = await api('widgets');
			if (items.length) await openWidget(items[0].id);
			else { fill(null); await history(); }
		} catch (error) { notify(error.message, true); }
	})();
})();

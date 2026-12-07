import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { dirname, join, resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { listWidgets, readWidget, saveWidget, versions, validId, embedCode } from './store.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const project = dirname(here);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.ttf': 'font/ttf', '.woff': 'font/woff', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };

export function adminServer({ root = project } = {}) {
	const token = randomBytes(32).toString('hex');
	let queue = Promise.resolve();
	return createServer(async (req, res) => {
		const json = (status, data) => {
			res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
			res.end(JSON.stringify(data));
		};
		try {
			const port = req.socket.localPort;
			const origin = `http://127.0.0.1:${port}`;
			if (req.headers.host !== `127.0.0.1:${port}` && req.headers.host !== `localhost:${port}`) return json(403, { error: 'Доступ разрешен только с этого компьютера.' });
			const url = new URL(req.url, origin);
			const path = decodeURIComponent(url.pathname);
			if (path.startsWith('/api/')) {
				if (req.headers['sec-fetch-site'] === 'cross-site' || (req.headers.origin && ![origin, `http://localhost:${port}`].includes(req.headers.origin))) return json(403, { error: 'Откройте админку напрямую.' });
				if (path === '/api/session' && req.method === 'GET') return json(200, { token });
				if (req.headers['x-admin-token'] !== token) return json(403, { error: 'Обновите страницу админки.' });
				if (path === '/api/widgets' && req.method === 'GET') return json(200, await listWidgets(root));
				const match = /^\/api\/widgets\/([a-f0-9]{32})(?:\/(versions))?$/.exec(path);
				if (match && req.method === 'GET') {
					if (match[2]) return json(200, await versions(root, match[1]));
					const revision = url.searchParams.get('version') || undefined;
					if (revision && !validId(revision)) return json(400, { error: 'Некорректная версия.' });
					const widget = await readWidget(root, match[1], revision);
					return json(200, { ...widget, embed: embedCode(widget) });
				}
				const create = path === '/api/widgets' && req.method === 'POST';
				if (create || (match && !match[2] && req.method === 'PUT')) {
					if (!req.headers['content-type']?.startsWith('application/json')) return json(415, { error: 'Нужен формат JSON.' });
					let size = 0;
					const chunks = [];
					for await (const chunk of req) {
						size += chunk.length;
						if (size > 3 * 1024 * 1024) return json(413, { error: 'Код виджета превышает 3 МБ.' });
						chunks.push(chunk);
					}
					let input;
					try { input = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return json(400, { error: 'Некорректный JSON.' }); }
					if (!input || typeof input !== 'object' || Array.isArray(input)) return json(400, { error: 'Некорректные данные виджета.' });
					const id = create ? (input.id || randomBytes(16).toString('hex')) : match[1];
					const commit = queue.then(() => saveWidget(root, id, input, create));
					queue = commit.catch(() => {});
					const widget = await commit;
					return json(create ? 201 : 200, { ...widget, embed: embedCode(widget) });
				}
				return json(404, { error: 'Адрес не найден.' });
			}
			if (!['GET', 'HEAD'].includes(req.method)) return json(405, { error: 'Метод не поддерживается.' });
			let base, relative;
			if (path === '/' || path === '/index.html') { base = here; relative = 'index.html'; }
			else if (['/app.js', '/style.css'].includes(path)) { base = here; relative = path.slice(1); }
			else if (/^\/(widgets|couturebook-assets)\//.test(path)) { const [, section, rest] = /^\/([^/]+)\/(.*)$/.exec(path); base = join(root, section); relative = rest; }
			else return json(404, { error: 'Файл не найден.' });
			if (!types[extname(relative)] || relative.split('/').some(part => part.startsWith('.'))) return json(404, { error: 'Файл не найден.' });
			const file = await realpath(resolve(base, relative));
			const boundary = await realpath(base);
			if (!file.startsWith(boundary + sep)) return json(403, { error: 'Нет доступа к файлу.' });
			const bytes = await readFile(file);
			const headers = { 'Content-Type': types[extname(file)], 'X-Content-Type-Options': 'nosniff', 'Access-Control-Allow-Origin': '*', 'Cache-Control': /\/versions\//.test(path) ? 'public, max-age=31536000, immutable' : 'no-store' };
			if (relative === 'index.html' && base === here) headers['Content-Security-Policy'] = "default-src 'self'; style-src 'self' 'unsafe-inline' https:; script-src 'self' 'unsafe-inline' https:; img-src 'self' https: data:; font-src 'self' https: data:; connect-src 'self' https:; frame-src 'self' blob:; object-src 'none'; frame-ancestors 'none'";
			else if (extname(file) === '.html') headers['Content-Security-Policy'] = 'sandbox allow-scripts';
			res.writeHead(200, headers);
			res.end(req.method === 'HEAD' ? undefined : bytes);
		} catch (error) {
			const status = error.status || (error.code === 'ENOENT' ? 404 : 500);
			if (status === 500) console.error(error);
			json(status, { error: status === 500 ? 'Не удалось сохранить данные. Проверьте доступ к папке и повторите.' : error.code === 'ENOENT' ? 'Виджет или версия не найдены.' : error.message });
		}
	});
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	const port = Number(process.env.WIDGET_ADMIN_PORT || 4177);
	const server = adminServer();
	server.on('error', error => { console.error(error.code === 'EADDRINUSE' ? `Порт ${port} занят. Укажите другой WIDGET_ADMIN_PORT.` : error.message); process.exitCode = 1; });
	server.listen(port, '127.0.0.1', () => console.log(`Админка виджетов: http://127.0.0.1:${server.address().port}`));
}

import { once } from 'node:events';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { watchPages } from './build.mjs';
import { adminServer } from './widget-admin/server.mjs';

export async function startDev({ port = Number(process.env.WIDGET_ADMIN_PORT || 4177), selected = [] } = {}) {
	if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Некорректный WIDGET_ADMIN_PORT.');
	const server = adminServer();
	server.listen(port, '127.0.0.1');
	await once(server, 'listening');
	let watcher;
	try {
		watcher = await watchPages(selected);
	} catch (error) {
		await new Promise(resolve => server.close(resolve));
		throw error;
	}
	console.log(`Админка виджетов: http://127.0.0.1:${server.address().port}`);
	let closing;
	return {
		server,
		close() {
			return closing ??= Promise.all([
				watcher.close(),
				new Promise((resolve, reject) => {
					server.close(error => error ? reject(error) : resolve());
					server.closeAllConnections();
				}),
			]);
		},
	};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	try {
		const selected = process.argv.slice(2);
		if (selected.some(arg => arg.startsWith('-'))) throw new Error('Использование: node dev.mjs [имя.html]');
		const session = await startDev({ selected });
		const stop = () => session.close().catch(error => { console.error(error.message); process.exitCode = 1; });
		process.once('SIGINT', stop);
		process.once('SIGTERM', stop);
	} catch (error) {
		console.error(error.code === 'EADDRINUSE' ? 'Порт админки занят. Остановите прежний сервер или задайте WIDGET_ADMIN_PORT.' : error.message);
		process.exitCode = 1;
	}
}

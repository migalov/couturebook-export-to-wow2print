import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, cp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

test('unified startup serves admin, rebuilds saved widgets and closes both services', async t => {
	const root = await mkdtemp(join(tmpdir(), 'couturebook-dev-'));
	t.after(() => rm(root, { recursive: true, force: true }));
	await mkdir(join(root, 'pages'));
	await mkdir(join(root, 'widgets'));
	await cp(new URL('./', import.meta.url), join(root, 'widget-admin'), { recursive: true });
	for (const name of ['dev.mjs', 'build.mjs']) await cp(new URL('../' + name, import.meta.url), join(root, name));
	await writeFile(join(root, 'empty.html'), '<html><head><title>empty</title></head><body><div class="content-html-source">old</div></body></html>');
	await writeFile(join(root, 'pages.json'), JSON.stringify({ 'test.html': { title: 'Test' } }));
	const id = 'a'.repeat(32);
	await mkdir(join(root, 'widgets', id));
	await writeFile(join(root, 'widgets', id, 'index.html'), '<p>Initial</p>');
	await writeFile(join(root, 'pages', 'test.html'), `<div class="content-html-source">\n\t<div class="widget-container" data-hash="${id}"></div>\n</div>`);
	const { startDev } = await import(pathToFileURL(join(root, 'dev.mjs')));
	const session = await startDev({ port: 0 });
	t.after(() => session.close());
	const base = `http://127.0.0.1:${session.server.address().port}`;
	assert.match(await readFile(join(root, 'test.html'), 'utf8'), /Initial/);
	assert.match(await (await fetch(base)).text(), /id="id"/);
	const { token } = await (await fetch(base + '/api/session')).json();
	const response = await fetch(base + '/api/widgets/' + id, {
		method: 'PUT', headers: { 'Content-Type': 'application/json', 'X-Admin-Token': token },
		body: JSON.stringify({ name: 'Test', html: '<p>Saved from admin</p>', css: '', js: '', expectedVersion: null }),
	});
	assert.equal(response.status, 200);
	const saved = await response.json();
	const deadline = Date.now() + 5000;
	let html;
	do {
		html = await readFile(join(root, 'test.html'), 'utf8');
		if (html.includes(saved.assets.css)) break;
		await new Promise(resolve => setTimeout(resolve, 50));
	} while (Date.now() < deadline);
	assert.ok(html.includes(saved.assets.css));
	assert.match(html, /Saved from admin/);
	await assert.rejects(startDev({ port: session.server.address().port }), { code: 'EADDRINUSE' });
	await session.close();
	assert.equal(session.server.listening, false);
	await writeFile(join(root, 'pages', 'test.html'), '<div class="content-html-source">After stop</div>');
	await new Promise(resolve => setTimeout(resolve, 350));
	assert.equal(await readFile(join(root, 'test.html'), 'utf8'), html);
});

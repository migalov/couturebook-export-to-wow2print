import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { createHash } from 'node:crypto';
import { request } from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { adminServer } from './server.mjs';
import { listWidgets, readWidget, saveWidget, versions } from './store.mjs';

const id = 'a'.repeat(32);
const input = { name: 'Тестовый виджет', html: '<button>Тест</button>', css: 'button { color: red; }', js: 'console.log("test");', expectedVersion: null };
async function fixture(t) {
	const root = await mkdtemp(join(tmpdir(), 'couturebook-widgets-'));
	t.after(() => rm(root, { recursive: true, force: true }));
	await mkdir(join(root, 'widgets', id), { recursive: true });
	await writeFile(join(root, 'widgets', id, 'index.html'), '<!doctype html><title>Тест</title><body>Исходник</body>');
	return root;
}

test('every save creates new content hashes, preserving old versions and legacy sources', async t => {
	const root = await fixture(t);
	const first = await saveWidget(root, id, input);
	const second = await saveWidget(root, id, { ...input, expectedVersion: first.version });
	assert.notEqual(first.version, second.version);
	for (const kind of ['css', 'js']) {
		assert.notEqual(first.assets[kind], second.assets[kind]);
		for (const version of [first, second]) {
			const bytes = await readFile(join(root, version.assets[kind]));
			assert.ok(version.assets[kind].includes(createHash('sha256').update(bytes).digest('hex').slice(0, 20)));
		}
	}
	assert.equal((await readWidget(root, id)).version, second.version);
	assert.equal((await readWidget(root, id, first.version)).css, input.css);
	assert.equal((await versions(root, id)).length, 2);
	assert.match(await readFile(join(root, 'widgets', id, 'index.html'), 'utf8'), /Исходник/);
});

test('conflicts and invalid data do not replace the current version', async t => {
	const root = await fixture(t);
	const first = await saveWidget(root, id, input);
	await assert.rejects(saveWidget(root, id, input), { status: 409 });
	await assert.rejects(saveWidget(root, id, { ...input, name: '' }), { status: 400 });
	await assert.rejects(readWidget(root, '../private'), { status: 400 });
	assert.equal((await readWidget(root, id)).version, first.version);
	assert.equal((await versions(root, id)).length, 1);
});

test('changing the widget hash replaces the old widget, migrates pages and preserves history and resources', async t => {
	const root = await fixture(t);
	const first = await saveWidget(root, id, input);
	await writeFile(join(root, 'widgets', id, 'photo.svg'), '<svg/>');
	const target = 'b'.repeat(32);
	await mkdir(join(root, 'pages'));
	await writeFile(join(root, 'pages', 'test.html'), `<div data-hash="${id}" class="widget-container"></div>\n<div class="other" data-hash="${id}"></div>`);
	await assert.rejects(saveWidget(root, id, { ...input, id: '../invalid', expectedVersion: first.version }), { status: 400 });
	await assert.rejects(saveWidget(root, id, { ...input, id: target, expectedVersion: null }), { status: 409 });
	const copied = await saveWidget(root, id, { ...input, id: target, expectedVersion: first.version });
	assert.equal(copied.id, target);
	assert.ok(copied.assets.css.startsWith(`widgets/${target}/`));
	assert.equal((await versions(root, target)).length, 2);
	assert.equal((await readWidget(root, target, first.version)).css, input.css);
	assert.equal(await readFile(join(root, 'widgets', target, 'photo.svg'), 'utf8'), '<svg/>');
	await assert.rejects(readWidget(root, id), { code: 'ENOENT' });
	assert.deepEqual((await listWidgets(root)).map(widget => widget.id), [target]);
	const historical = await readWidget(root, target, first.version);
	assert.ok(historical.assets.css.startsWith(`widgets/${target}/`));
	assert.match(await readFile(join(root, historical.assets.css), 'utf8'), /color: red/);
	assert.equal(await readFile(join(root, 'pages', 'test.html'), 'utf8'), `<div data-hash="${target}" class="widget-container"></div>\n<div class="other" data-hash="${id}"></div>`);
	assert.equal((await readWidget(root, target)).version, copied.version);
});

test('an occupied replacement hash leaves the old widget and page references intact', async t => {
	const root = await fixture(t);
	const first = await saveWidget(root, id, input);
	const target = 'b'.repeat(32);
	await saveWidget(root, target, input, true);
	await assert.rejects(saveWidget(root, id, { ...input, id: target, expectedVersion: first.version }), { status: 409 });
	assert.equal((await readWidget(root, id)).version, first.version);
	assert.equal((await listWidgets(root)).length, 2);
});

test('a failed page migration rolls back changed references and keeps the original widget', async t => {
	const root = await fixture(t);
	const first = await saveWidget(root, id, input);
	const target = 'b'.repeat(32);
	const page = `<div class="widget-container" data-hash="${id}"></div>`;
	await mkdir(join(root, 'pages'));
	await writeFile(join(root, 'pages', 'a.html'), page);
	await mkdir(join(root, 'pages', 'z.html'));
	await assert.rejects(saveWidget(root, id, { ...input, id: target, expectedVersion: first.version }));
	assert.equal((await readWidget(root, id)).version, first.version);
	await assert.rejects(readWidget(root, target), { code: 'ENOENT' });
	assert.equal(await readFile(join(root, 'pages', 'a.html'), 'utf8'), page);
});

test('page builder uses current immutable assets and remains deterministic', async t => {
	const root = await fixture(t);
	await mkdir(join(root, 'widget-admin'));
	await mkdir(join(root, 'pages'));
	await writeFile(join(root, 'build.mjs'), await readFile(new URL('../build.mjs', import.meta.url)));
	await writeFile(join(root, 'widget-admin', 'store.mjs'), await readFile(new URL('./store.mjs', import.meta.url)));
	await writeFile(join(root, 'empty.html'), '<html><head><title>empty</title></head><body><div class="content-html-source">old</div></body></html>');
	await writeFile(join(root, 'pages.json'), JSON.stringify({ 'test.html': { title: 'Тест' } }));
	await writeFile(join(root, 'pages', 'test.html'), `<div class="content-html-source">\n\t<div class="widget-container" data-hash="${id}"></div>\n</div>`);
	const first = await saveWidget(root, id, input);
	const run = () => promisify(execFile)(process.execPath, [join(root, 'build.mjs')], { cwd: root });
	await run();
	const html = await readFile(join(root, 'test.html'), 'utf8');
	assert.ok(html.includes(first.assets.css));
	assert.ok(html.includes(first.assets.js));
	assert.ok(html.includes(input.html));
	assert.match((await run()).stdout, /Без изменений/);
	const second = await saveWidget(root, id, { ...input, html: '<p>Новая версия</p>', expectedVersion: first.version });
	await run();
	const next = await readFile(join(root, 'test.html'), 'utf8');
	assert.ok(next.includes(second.assets.css));
	assert.ok(!next.includes(first.assets.css));
	assert.match(next, /Новая версия/);
});

test('HTTP API imports, creates, saves, serves immutable assets, and blocks foreign writes', async t => {
	const root = await fixture(t);
	const server = adminServer({ root });
	server.listen(0, '127.0.0.1'); await once(server, 'listening');
	t.after(() => new Promise(resolve => { server.closeAllConnections(); server.close(resolve); }));
	const base = `http://127.0.0.1:${server.address().port}`;
	const { token } = await (await fetch(base + '/api/session')).json();
	const headers = { 'Content-Type': 'application/json', 'X-Admin-Token': token };
	assert.equal((await fetch(base + '/api/widgets')).status, 403);
	assert.equal((await fetch(base + '/api/session', { headers: { Origin: 'https://other.invalid' } })).status, 403);
	const foreignHost = await new Promise((resolve, reject) => {
		const req = request(base + '/api/session', { headers: { Host: 'attacker.invalid' } }, response => { response.resume(); resolve(response.statusCode); });
		req.on('error', reject); req.end();
	});
	assert.equal(foreignHost, 403);
	const list = await (await fetch(base + '/api/widgets', { headers })).json();
	assert.equal(list.length, 1);
	assert.equal(list[0].name, 'Тест');
	const created = await fetch(base + '/api/widgets', { method: 'POST', headers, body: JSON.stringify(input) });
	assert.equal(created.status, 201);
	const first = await created.json();
	assert.match(first.id, /^[a-f0-9]{32}$/);
	assert.match(first.embed, /<link rel="stylesheet"/);
	const save = body => fetch(base + '/api/widgets/' + first.id, { method: 'PUT', headers, body: JSON.stringify(body) });
	const responses = await Promise.all([save({ ...input, expectedVersion: first.version }), save({ ...input, expectedVersion: first.version })]);
	assert.deepEqual(responses.map(response => response.status).sort(), [200, 409]);
	const asset = await fetch(base + '/' + first.assets.css);
	assert.equal(asset.status, 200);
	assert.match(asset.headers.get('cache-control'), /immutable/);
	assert.match(await asset.text(), /color: red/);
	assert.equal((await fetch(base + '/api/widgets/' + first.id + '?version=bad', { headers })).status, 400);
	assert.equal((await fetch(base + '/api/widgets/' + first.id, { method: 'PUT', headers, body: 'null' })).status, 400);
	assert.equal((await fetch(base + '/widgets/' + first.id + '/manifest.json')).status, 404);
	assert.equal((await fetch(base + '/widgets/%2e%2e%2fbuild.mjs')).status, 404);
	const manualId = 'c'.repeat(32);
	const manual = await fetch(base + '/api/widgets', { method: 'POST', headers, body: JSON.stringify({ ...input, id: manualId }) });
	assert.equal(manual.status, 201);
	const custom = await manual.json();
	assert.equal(custom.id, manualId);
	assert.equal((await fetch(base + '/api/widgets', { method: 'POST', headers, body: JSON.stringify({ ...input, id: manualId }) })).status, 409);
	const changed = await fetch(base + '/api/widgets/' + manualId, { method: 'PUT', headers, body: JSON.stringify({ ...input, id: 'd'.repeat(32), expectedVersion: custom.version }) });
	assert.equal(changed.status, 200);
	assert.equal((await changed.json()).id, 'd'.repeat(32));
	assert.equal((await fetch(base + '/api/widgets', { method: 'POST', headers, body: JSON.stringify({ ...input, id: '../invalid' }) })).status, 400);
});

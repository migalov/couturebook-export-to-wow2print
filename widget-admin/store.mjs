import { readFile, readdir, mkdir, writeFile, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash, randomBytes } from 'node:crypto';

export const validId = value => /^[a-f0-9]{32}$/.test(value);
const digest = value => createHash('sha256').update(value).digest('hex').slice(0, 20);
const optional = async path => readFile(path, 'utf8').catch(error => {
	if (error.code === 'ENOENT') return '';
	throw error;
});

export function bodyFragment(html) {
	return /<body\b[^>]*>([\s\S]*?)<\/body\s*>/i.exec(html)?.[1].trim() ?? html;
}

export async function readWidget(root, id, revision) {
	if (!validId(id) || (revision && !validId(revision))) throw Object.assign(new Error('Некорректный адрес виджета.'), { status: 400 });
	const dir = join(root, 'widgets', id);
	const manifestText = await optional(join(dir, 'manifest.json'));
	const manifest = manifestText ? JSON.parse(manifestText) : null;
	if (revision || manifest) {
		const version = revision ?? manifest.current;
		if (!validId(version)) throw new Error('Некорректная версия виджета.');
		const base = join(dir, 'versions', version);
		const meta = JSON.parse(await readFile(join(base, 'version.json'), 'utf8'));
		const [html, css, js] = await Promise.all(['widget.html', 'source.css', 'source.js'].map(file => readFile(join(base, file), 'utf8')));
		return { id, ...meta, html, css, js, current: manifest?.current ?? null };
	}
	const html = await readFile(join(dir, 'index.html'), 'utf8');
	const [css, js] = await Promise.all(['style.css', 'script.js'].map(file => optional(join(dir, file))));
	const name = /<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1] || /<h[12][^>]*>([^<]*)<\/h[12]>/i.exec(html)?.[1] || id;
	return { id, name, html, css, js, version: null, current: null, savedAt: null, assets: null };
}

export async function listWidgets(root) {
	const entries = await readdir(join(root, 'widgets'), { withFileTypes: true });
	return Promise.all(entries.filter(entry => entry.isDirectory() && validId(entry.name)).map(async entry => {
		const { id, name, version, savedAt } = await readWidget(root, entry.name);
		return { id, name, version, savedAt };
	}));
}

export async function versions(root, id) {
	if (!validId(id)) throw Object.assign(new Error('Некорректный адрес виджета.'), { status: 400 });
	const names = await readdir(join(root, 'widgets', id, 'versions')).catch(error => {
		if (error.code === 'ENOENT') return [];
		throw error;
	});
	const items = await Promise.all(names.filter(validId).map(async version => JSON.parse(await readFile(join(root, 'widgets', id, 'versions', version, 'version.json'), 'utf8'))));
	return items.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

// Commits are serialized by the server; the manifest is the single atomic pointer.
export async function saveWidget(root, id, input, create = false) {
	if (!validId(id)) throw Object.assign(new Error('Некорректный адрес виджета.'), { status: 400 });
	for (const key of ['name', 'html', 'css', 'js']) {
		if (typeof input[key] !== 'string') throw Object.assign(new Error('Заполните название, HTML, CSS и JS.'), { status: 400 });
	}
	if (!input.name.trim() || input.name.length > 200) throw Object.assign(new Error('Название должно содержать от 1 до 200 символов.'), { status: 400 });
	if (!Object.hasOwn(input, 'expectedVersion')) throw Object.assign(new Error('Обновите страницу перед сохранением.'), { status: 400 });
	const current = create ? null : await readWidget(root, id);
	if (input.expectedVersion !== (current?.version ?? null)) throw Object.assign(new Error('Виджет уже изменен в другой вкладке. Скопируйте свой код и откройте виджет заново.'), { status: 409 });
	const version = randomBytes(16).toString('hex');
	// The revision comment makes the content and its hash new on EVERY save.
	const css = `/* widget revision: ${version} */\n${input.css}`;
	const js = `/* widget revision: ${version} */\n${input.js}`;
	const prefix = `widgets/${id}/versions/${version}`;
	const assets = { css: `${prefix}/style.${digest(css)}.css`, js: `${prefix}/script.${digest(js)}.js`, html: `${prefix}/widget.html` };
	const meta = { version, name: input.name.trim(), savedAt: new Date().toISOString(), assets };
	const dir = join(root, 'widgets', id);
	if (create) await mkdir(dir); // Refuse to overwrite an existing widget.
	const staging = join(dir, `.saving-${version}`);
	await mkdir(staging);
	try {
		const files = { 'widget.html': input.html, 'source.css': input.css, 'source.js': input.js, [assets.css.split('/').at(-1)]: css, [assets.js.split('/').at(-1)]: js, 'version.json': JSON.stringify(meta, null, '\t') + '\n' };
		for (const [file, value] of Object.entries(files)) await writeFile(join(staging, file), value, 'utf8');
		await mkdir(join(dir, 'versions'), { recursive: true });
		await rename(staging, join(dir, 'versions', version));
		const temp = join(dir, `.manifest-${version}.json`);
		await writeFile(temp, JSON.stringify({ current: version }, null, '\t') + '\n', 'utf8');
		await rename(temp, join(dir, 'manifest.json'));
	} finally {
		await rm(staging, { recursive: true, force: true });
	}
	return readWidget(root, id);
}

export function embedCode(widget) {
	if (!widget.assets) return '';
	const fragment = bodyFragment(widget.html).replace(/<script\b[^>]*\bsrc=["'](?:\.\/)?script\.js["'][^>]*>\s*<\/script>/gi, '');
	return `<link rel="stylesheet" href="/${widget.assets.css}">\n${fragment}\n<script defer src="/${widget.assets.js}"></script>`;
}

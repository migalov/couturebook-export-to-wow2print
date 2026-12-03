const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const root = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const out = path.join(root, 'output/fotoknigi-cms');
fs.mkdirSync(out, {recursive: true});
const source = read('pages/fotoknigi.html');
const live = read('output/fotoknigi-filter-update/live-slots-2026-12-03.html');
const slot = (name, html) => {
	const start = `<!-- BEGIN ${name} CATALOG -->`;
	const end = `<!-- END ${name} CATALOG -->`;
	assert.equal(html.split(start).length, 2);
	assert.equal(html.split(end).length, 2);
	return {start, end, content: html.slice(html.indexOf(start) + start.length, html.indexOf(end))};
};
let intro = source.slice(source.indexOf('\t<section class="container cb-catalog-intro"'), source.indexOf('\t<div class="bg-content-site">')).trimEnd();
assert(intro.includes('id="cb-catalog-metadata"'));
intro = intro.replace(/<h1 id="cb-catalog-title">[\s\S]*?<\/h1>/, '<div data-catalog-native-heading></div>');
const promos = source.match(/\t<aside class="container cb-catalog-promotions"[\s\S]*?<\/aside>/)[0];
const bootstrap = `(() => {
	'use strict';
	function mount() {
		const install = document.getElementById('cb-catalog-install');
		const heading = document.querySelector('.main > .heading-line');
		const title = heading?.querySelector('h1');
		if (!install || !heading || !title || !window.jQuery) return;
		const placeholder = install.querySelector('[data-catalog-native-heading]');
		title.id = 'cb-catalog-title';
		placeholder.replaceWith(title);
		install.querySelectorAll('.cb-catalog-intro, .cb-catalog-controls, .cb-catalog-meta').forEach(section => heading.before(section));
		const host = install.closest('.content-html-source');
		if (host) host.hidden = true;
	}
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, {once: true});
	else mount();
})();`;
const script = read('fotoknigi.js').trim();
assert(!/<\/script/i.test(script));
const head = `<style data-catalog-styles>\n${read('fotoknigi.css').trim()}\n</style>\n<div id="cb-catalog-install">\n${intro}\n</div>\n`;
const footAddition = `${promos}\n<script data-catalog-mount>\n${bootstrap}\n</script>\n<script data-catalog-script>\n${script}\n</script>\n`;
fs.writeFileSync(path.join(out, 'head-catalog.html'), head);
fs.writeFileSync(path.join(out, 'foot-catalog-addition.html'), footAddition);
// JS field of the catalog FOOT widget; the CMS supplies its own wrapper.
fs.writeFileSync(path.join(out, 'foot-widget.js'), bootstrap + '\n' + script + '\n');
// Keep the site's current editorial banners and their original dependencies.
fs.writeFileSync(path.join(out, 'foot-catalog.html'), slot('FOOT', live).content.trim() + '\n' + footAddition);
for (const mode of [[], ['--dashes'], ['--yo-to-e']]) {
	execFileSync(process.execPath, [path.join(root, 'output/apply-nbsp.cjs'), '--file=output/fotoknigi-cms/foot-catalog.html', ...mode], {cwd:root});
}
function preview() {
	let html = live;
	for (const name of ['HEAD', 'FOOT']) {
		const range = slot(name, html);
		const content = fs.readFileSync(path.join(out, name.toLowerCase() + '-catalog.html'), 'utf8');
		html = html.slice(0, html.indexOf(range.start) + range.start.length) + '\n' + content + html.slice(html.indexOf(range.end));
	}
	fs.writeFileSync(path.join(out, 'preview.html'), html);
}
preview();
console.log('Prepared HEAD, complete FOOT, FOOT addition and preview from the live CMS shell.');

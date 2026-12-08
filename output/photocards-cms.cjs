const fs = require('node:fs');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');

// Read source offsets without serializing (or altering) native CMS markup.
function divs(html, className) {
	const stack = [], result = [];
	const tokens = /<!--[\s\S]*?-->|<(script|style|textarea)\b[^>]*>[\s\S]*?<\/\1\s*>|<\/?div\b(?:"[^"]*"|'[^']*'|[^'">])*>/gi;
	for (const token of html.matchAll(tokens)) {
		const tag = token[0];
		if (!/^<\/?div\b/i.test(tag)) continue;
		if (!/^<\//.test(tag)) {
			const cls = tag.match(/\bclass\s*=\s*["']([^"']*)["']/i)?.[1] || '';
			stack.push({ start: token.index, inner: token.index + tag.length, matches: cls.split(/\s+/).includes(className) });
		} else {
			const item = stack.pop();
			if (item?.matches) result.push({ ...item, close: token.index, end: token.index + tag.length });
		}
	}
	return result.sort((a, b) => a.start - b.start);
}
const section = (html, name) => html.split(`<!-- BEGIN ${name} SECTION -->`)[1].split(`<!-- END ${name} SECTION -->`)[0];
const middle = html => html.split('<!-- END HEAD SECTION -->')[1].split('<!-- BEGIN FOOT SECTION -->')[0];
const hash = text => crypto.createHash('sha256').update(text).digest('hex');

function nativeParts(live) {
	const head = section(live, 'HEAD');
	const widget = divs(head, 'container-widget').find(span => head.slice(span.start, span.end).includes('widget-products-408'));
	assert(widget, 'Missing four-product CMS widget');
	return { widget: head.slice(widget.start, widget.end), middle: middle(live) };
}

function exportPage() {
	const out = 'output/photocards-import';
	const live = fs.readFileSync(`${out}/photocards-live.html`, 'utf8');
	const source = fs.readFileSync('pages/collections/photocards.html', 'utf8');
	const compiled = fs.readFileSync('photocards.html', 'utf8');
	const native = nativeParts(live);
	assert.equal(middle(source), native.middle, 'CMS middle differs from fresh export');
	assert(section(source, 'HEAD').includes(native.widget), 'CMS HEAD widget changed');
	// Use unindented source fragments to preserve the widget bytes in the CMS fields.
	// Critical CSS remains readable, as in the source; shared files are minified.
	const assets = fragment => fragment.trim().replace(/\b(href|src|srcset)="(collection(?:\.min\.(?:css|js)|-pages\.css|-assets\/))/g, '$1="/$2');
	const head = assets(section(source, 'HEAD'));
	const foot = assets(section(source, 'FOOT'));
	assert(!divs(head, 'bg-content-site').length && !divs(foot, 'bg-content-site').length);
	let preview = live;
	for (const name of ['HEAD', 'FOOT']) {
		preview = preview.replace(section(preview, name), '\n' + (name === 'HEAD' ? head : foot) + '\n');
	}
	assert.equal(middle(preview), native.middle);
	assert(section(preview, 'HEAD').includes(native.widget));
	for (const [file, text] of [['HEAD.html', head + '\n'], ['FOOT.html', foot + '\n'], ['preview.html', preview]]) fs.writeFileSync(`${out}/${file}`, text);
	for (const file of ['collection.min.css', 'collection-pages.css', 'collection.min.js']) fs.copyFileSync(file, `${out}/${file}`);
	fs.cpSync('collection-assets/photocards', `${out}/collection-assets/photocards`, { recursive: true });
	// Keep the existing six-page import directory consistent with the new source.
	for (const file of ['HEAD.html', 'FOOT.html', 'preview.html']) fs.copyFileSync(`${out}/${file}`, `output/collections-import/photocards/${file}`);
	fs.copyFileSync(`${out}/photocards-live.html`, 'output/collections-import/snapshots/photocards.html');
	fs.copyFileSync('collection-pages.css', 'output/collections-import/collection-pages.css');
	const report = {
		url: 'https://couturebook.ru/photocards', importedAt: new Date().toISOString(),
		source: 'pages/collections/photocards.html', compiled: 'photocards.html',
		nativeMiddleUnchanged: true, nativeMiddleSha256: hash(native.middle),
		nativeCatalogSha256: (() => { const span = divs(live, 'bg-content-site')[0]; return hash(live.slice(span.start, span.end)); })(),
		nativeHeadWidgetUnchanged: true, nativeHeadWidgetSha256: hash(native.widget),
		nativeHeadProducts: 4, nativeMainProducts: 12, exportedFields: ['HEAD.html', 'FOOT.html'],
		compiledHasNativeCatalog: compiled.includes('widget-products-0831a9ebd92aaded2945157fb65c1bef'),
	};
	fs.writeFileSync(`${out}/verification.json`, JSON.stringify(report, null, 2) + '\n');
	console.log('CMS middle and four-product HEAD widget are unchanged. Exported HEAD/FOOT.');
}
module.exports = { divs, section, middle, nativeParts, hash };
if (require.main === module) exportPage();

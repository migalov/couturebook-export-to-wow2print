import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const prettier = require('../../tmp/home-sync-tooling/node_modules/prettier');
const read = p => fs.readFileSync(p, 'utf8');
const write = (p, s) => fs.writeFileSync(p, s, 'utf8');
let source = read('output/home-sync/live-content.html');
function elementRange(html, start, tag) {
	const tokens = new RegExp(`<\\/?${tag}\\b(?:"[^"]*"|'[^']*'|[^'">])*>`, 'gi');
	tokens.lastIndex = start;
	let depth = 0;
	for (let m; (m = tokens.exec(html));) {
		depth += m[0].startsWith('</') ? -1 : 1;
		if (!depth) return {start, end: tokens.lastIndex};
	}
	throw Error('Unclosed ' + tag);
}
const heroId = '0492a006700ce117eba50dbf0a9c208f';
const certificateId = 'a5453a8eff7863b1c7dedb4c37559eb9';
for (const [id, selector, tag, label] of [
	[heroId, '<div class="cb-hero-export"', 'div', 'Главная страница: главный слайдер [2]'],
	[certificateId, '<section class="cb-certificate"', 'section', 'Баннер сертификата: Некоторые моменты слишком важны, чтобы оставаться в телефоне'],
]) {
	const start = source.indexOf(selector);
	if (start < 0) throw Error(selector);
	const range = elementRange(source, start, tag);
	let fragment = source.slice(range.start, range.end);
	const old = read(`widgets/${id}/index.html`);
	fragment = /<body\b/.test(old) ? old.replace(/(<body\b[^>]*>)[\s\S]*?(<\/body>)/i, '$1\n' + fragment + '\n$2') : fragment;
	write(`widgets/${id}/index.html`, await prettier.format(fragment, {parser:'html',useTabs:true,embeddedLanguageFormatting:'off',htmlWhitespaceSensitivity:'css'}));
	source = source.slice(0,range.start) + `<div class="widget-container" data-hash="${id}">${label}</div>` + source.slice(range.end);
}
source = source.replace(/<script\b[^>]*src="https:\/\/static0\.wow2print\.com\/storage\/1619\/widget\/assets\/widget-js-[^"]*"[^>]*><\/script>/g, '');
// Every weight-300 rule uses the project's Livret family, including imported CSS.
const livret = css => css.replace(/[^{}]+\{[^{}]*\}/g, rule => {
	if (!/font-weight\s*:\s*300\b/.test(rule)) return rule;
	if (/font-family\s*:/.test(rule)) return rule.replace(/font-family\s*:[^;}]+/g, match => 'font-family:var(--font-unique)' + (match.includes('!important') ? '!important' : ''));
	return rule.replace(/\}$/, ';font-family:var(--font-unique)}');
});
source = source.replace(/<style>([\s\S]*?)<\/style>/g, (_,css)=>'<style>'+livret(css)+'</style>');
write('pages/index.html', source);
write(`widgets/${heroId}/style.css`, livret(read('output/home-sync/hero.css')));
write(`widgets/${heroId}/script.js`,read('output/home-sync/hero.js'));
write(`widgets/${certificateId}/style.css`,livret(read('output/home-sync/certificate.css')));
const live = read('output/home-sync/live.html');
let settings = read('pages.json');
const current = JSON.parse(settings)['index.html'];
const updated = {...current,title:live.match(/<title>([^<]*)<\/title>/)[1],description:live.match(/<meta name="description" content="([^"]*)"/)[1]};
settings = settings.replace(/("index\.html"\s*:\s*)\{[^}]*\}/,(_,prefix)=>prefix+JSON.stringify(updated,null,2));
write('pages.json',settings);
console.log('Imported current home and its two CMS widgets.');

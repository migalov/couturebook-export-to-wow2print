const fs = require('node:fs');
const assert = require('node:assert/strict');
const { chromium } = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const compact = require('../output/compact-html-tags.cjs');
const names = ['premium-collection','kollekciya-klassika','heritage-collection','kollekciya-minimalizm','kollekciya-light','photocards'];
const container = 'div|section|header|article|figure|picture|ol|ul|table|thead|tbody|tr|form|details|nav';
const text = 'p|h1|h2|h3|li|th|td|figcaption';
function format(source) {
	const raw = [];
	source = source.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/g, s => `\n@@RAW${raw.push(s)-1}@@\n`);
	source = source.replace(new RegExp(`<\/?(?:${container})\\b[^>]*>`, 'g'), s => `\n${s}\n`)
		.replace(new RegExp(`<(?:${text})\\b[^>]*>`, 'g'), s => '\n'+s)
		.replace(new RegExp(`<\/(?:${text})>`, 'g'), s => s+'\n');
	let depth = 0;
	return source.split('\n').map(line => line.trim()).filter(Boolean).map(line => {
		if (new RegExp(`^<\/(?:${container})>`).test(line)) depth--;
		assert(depth >= 0, 'Unbalanced structure');
		const result = '\t'.repeat(depth)+line;
		if (new RegExp(`^<(?:${container})\\b`).test(line)) depth++;
		return result;
	}).join('\n').replace(/^(\t*)@@RAW(\d+)@@$/gm, (_,indent,i) => indent+raw[i])+'\n';
}
(async () => {
	const browser = await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
	try {
		const page = await browser.newPage();
		for (const name of names) {
			const file = `pages/collections/${name}.html`;
			const before = fs.readFileSync(file,'utf8');
			const after = compact(format(before));
			const result = await page.evaluate(({before,after}) => {
				const inspect = html => [...new DOMParser().parseFromString(html,'text/html').querySelectorAll('*')].map(e=>[e.tagName,[...e.attributes].map(a=>[a.name,a.value]),e.matches('script,style')?e.textContent:[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.data.replace(/[ \t\r\n]+/g,' ').trim()).filter(Boolean).join(' ')]);
				return JSON.stringify(inspect(before))===JSON.stringify(inspect(after));
			},{before,after});
			assert(result, name+' DOM altered');
			fs.writeFileSync(file,after);
		}
		console.log('Six sources formatted with tabs. DOM, attributes, copy and scripts preserved.');
	} finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});

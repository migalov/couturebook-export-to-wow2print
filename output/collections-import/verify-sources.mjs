import {readFile,stat,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {build} from '../../build.mjs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const compact=require('../compact-html-tags.cjs');
const routes=['premium-collection','kollekciya-klassika','heritage-collection','kollekciya-minimalizm','kollekciya-light','photocards'];
const outputs=routes.map(n=>n+'.html').concat(['collection.min.css','collection.min.js']);
const before=await Promise.all(outputs.map(async file=>({file,text:await readFile(file,'utf8'),mtime:(await stat(file)).mtimeMs})));
await build(routes.map(n=>n+'.html'));
for(const entry of before){
	assert.equal(await readFile(entry.file,'utf8'),entry.text,entry.file+' changed on repeated build');
	assert.equal((await stat(entry.file)).mtimeMs,entry.mtime,entry.file+' timestamp changed');
}
const report={repeatBuildStable:true,pages:[]};
for(const route of routes){
	const files=['pages/collections/'+route+'.html',route+'.html'];
	for(const file of files){
		const html=await readFile(file,'utf8');
		assert.equal(compact(html),html,file+' multiline tags');
		const markup=html.replace(/<(script|style|pre)\b[^>]*>[\s\S]*?<\/\1\s*>|<!--[\s\S]*?-->/gi,'');
		assert(!/^[\t]* +\S/m.test(markup),file+' space indentation');
		assert(!/[\u0451\u0401]/u.test(markup),file+' forbidden characters');
	}
	const source=await readFile(files[0],'utf8');
	assert(!/[\u0451\u0401]/u.test(source),files[0]+' forbidden dynamic text');
	const settings=JSON.parse((source.match(/<script type="application\/json" id="cb-collection-catalog-settings">([\s\S]*?)<\/script>/)||[])[1]);
	assert(settings&&Object.keys(settings.products).length===settings.recommendedOrder.length);
	report.pages.push({route,tabIndentation:true,compactTags:true,noForbiddenCharacters:true,catalogProducts:settings.recommendedOrder.length,sha256:createHash('sha256').update(source).digest('hex')});
}
await writeFile('output/collections-import/source-verification.json',JSON.stringify(report,null,2)+'\n');
console.log('Six sources and outputs passed formatting, characters, configuration and repeat-build checks.');

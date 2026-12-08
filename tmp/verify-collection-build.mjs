import { readFile, readdir, stat } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { build } from '../build.mjs';
const names = (await readdir('.')).filter(n=>n.endsWith('.html')).concat(['collection.min.css','collection.min.js']);
const before = await Promise.all(names.map(async n=>[await readFile(n,'utf8'), (await stat(n)).mtimeMs]));
await build();
for(const [i,n] of names.entries()) {
 assert.equal(await readFile(n,'utf8'),before[i][0],n+' content');
 assert.equal((await stat(n)).mtimeMs,before[i][1],n+' timestamp');
}
console.log('Repeated build: content and timestamps unchanged.');


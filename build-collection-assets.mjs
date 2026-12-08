import { readFile, writeFile } from 'node:fs/promises';
import { transform } from 'esbuild';

const root = new URL('./', import.meta.url);

async function writeChanged(name, content) {
	const file = new URL(name, root);
	const previous = await readFile(file, 'utf8').catch(error => {
		if (error.code !== 'ENOENT') throw error;
		return null;
	});
	if (previous !== content) await writeFile(file, content, 'utf8');
}

export async function buildCollectionAssets() {
	for (const [output, inputs, loader] of [
		['collection.min.css', ['collection.css', 'collection-request.css'], 'css'],
		['collection.min.js', ['collection-request.js', 'collection.js'], 'js'],
	]) {
		const sources = await Promise.all(inputs.map(name => readFile(new URL(name, root), 'utf8')));
		const result = await transform(sources.join(loader === 'js' ? '\n;\n' : '\n'), {
			loader, minify: true, target: 'es2020', charset: 'utf8', legalComments: 'none',
		});
		await writeChanged(output, result.code);
	}
}

export async function minifyCollectionCritical(source) {
	const pattern = /(<style\b[^>]*\bdata-collection-critical[^>]*>)([\s\S]*?)(<\/style>)/g;
	let result = '', offset = 0;
	for (const match of source.matchAll(pattern)) {
		const css = await transform(match[2], { loader: 'css', minify: true, charset: 'utf8', legalComments: 'none' });
		result += source.slice(offset, match.index) + match[1] + css.code.trimEnd() + match[3];
		offset = match.index + match[0].length;
	}
	return result + source.slice(offset);
}

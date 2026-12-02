const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');

// Read the supplied HTML as data; never execute its scripts.
const source = fs.readFileSync(process.argv[2], 'utf8');
const pageUrl = process.argv[3] || 'https://couturebook.ru/fotoknigi';
const decode = value => value.replace(/&(?:nbsp|amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);/gi, entity => {
	const key = entity.slice(1, -1).toLowerCase();
	if (key.startsWith('#x')) return String.fromCodePoint(parseInt(key.slice(2), 16));
	if (key.startsWith('#')) return String.fromCodePoint(Number(key.slice(1)));
	return { nbsp: '\u00a0', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[key];
});
const text = value => decode(decode(value)).replace(/<[^>]*>/g, ' ').replace(/\s+/gu, ' ').trim().replace(/\u0451/g, 'е').replace(/\u0401/g, 'Е');
const blocks = source.split(/<div\s+class="widget-products__item\s+category-block\b[^>]*>/i).slice(1);
assert(blocks.length, 'No product cards found');
const rows = blocks.map((block, index) => {
	const anchor = block.match(/<a\b[^>]*href="([^"]+)"[^>]*class="category-title\b[^>]*>([\s\S]*?)<\/a>/i);
	assert(anchor, `Missing product title in card ${index + 1}`);
	const description = block.match(/<div\b[^>]*class="additional-description\s[^>]*>([\s\S]*?)<\/div>/i);
	const price = block.match(/<span\b[^>]*class="price\s[^>]*>([\s\S]*?)<\/span>/i);
	const images = [...block.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/gi)].map(match => new URL(decode(match[1]), pageUrl).href);
	assert(images.length && price, `Incomplete card ${index + 1}`);
	const details = description ? text(description[1]) : '';
	const signature = text(block.match(/<div\b[^>]*class="product-signature\b[^>]*>([\s\S]*?)<\/div>/i)?.[1] || '');
	const parts = details ? details.split(/\s+[I|]\s+/) : [];
	assert(!details || parts.length === 2, `Unrecognized details: ${details}`);
	const formats = details ? parts[0].replace(/\s*см\s*$/, '').split(/,\s+(?=\d)/).map(size => size.replace(/[хx]/g, '×') + (/см\s*$/.test(parts[0]) ? '\u00a0см' : '')) : [];
	const pages = details ? parts[1].match(/^(?:от\s+(\d+)\s+до\s+(\d+)|(\d+))\s+страниц/) : null;
	assert(!details || pages, `Unrecognized page count: ${parts[1]}`);
	const lowPrice = Number(text(price[1]).replace(/\s/g, '').replace(',', '.'));
	assert(lowPrice > 0, `Invalid price in card ${index + 1}`);
	return {
		name: text(anchor[2]), url: new URL(decode(anchor[1]), pageUrl).href,
		images: [...new Set(images)], details, signature, formats, lowPrice,
		pages: pages ? (pages[3] ? { value: Number(pages[3]) } : { minValue: Number(pages[1]), maxValue: Number(pages[2]) }) : null,
		manufactureLabel: text(block.match(/Изготовим:\s*[^<]+/u)?.[0] || '')
	};
});
assert.equal(new Set(rows.map(row => row.url)).size, rows.length, 'Duplicate product URLs');
const products = rows.map((row, index) => {
	const properties = row.pages ? [{ '@type': 'PropertyValue', name: 'Количество страниц', ...row.pages }] : [];
	if (row.signature) properties.push({ '@type': 'PropertyValue', name: 'Тип фотокниги', value: row.signature });
	if (row.formats.length > 1) properties.unshift({ '@type': 'PropertyValue', name: 'Доступные форматы', value: row.formats });
	const product = {
		'@type': 'Product', '@id': row.url + '#product', url: row.url, name: row.name,
		image: row.images, ...(row.details || row.signature ? { description: [row.signature, row.details].filter(Boolean).join('. ') } : {}), category: 'Фотокниги',
		brand: { '@type': 'Brand', name: 'COUTURE BOOK' },
		...(row.formats.length === 1 ? { size: row.formats[0] } : {}),
		...(properties.length ? { additionalProperty: properties } : {}),
		offers: {
			'@type': 'Offer', url: row.url,
			priceSpecification: { '@type': 'PriceSpecification', priceCurrency: 'RUB', minPrice: row.lowPrice }
		}
	};
	return { '@type': 'ListItem', position: index + 1, item: product };
});
const schema = {
	'@context': 'https://schema.org', '@type': 'CollectionPage',
	'@id': pageUrl + '#webpage', url: pageUrl, name: 'Фотокниги', inLanguage: 'ru-RU',
	mainEntity: {
		'@type': 'ItemList', '@id': pageUrl + '#products', name: 'Каталог фотокниг',
		numberOfItems: products.length, itemListElement: products
	}
};
const serialized = JSON.stringify(schema, null, '\t').replace(/</g, '\\u003c');
fs.writeFileSync(path.join(__dirname, 'fotoknigi-jsonld.html'), '<script type="application/ld+json">\n' + serialized + '\n</script>\n');
const root = path.resolve(__dirname, '../..');
for (const options of [[], ['--dashes'], ['--yo-to-e']]) {
	execFileSync(process.execPath, [path.join(root, 'output/apply-nbsp.cjs'), '--file=output/catalog-schema/fotoknigi-jsonld.html', ...options], { cwd: root, stdio: 'pipe' });
}
const html = fs.readFileSync(path.join(__dirname, 'fotoknigi-jsonld.html'), 'utf8');
const json = html.slice(html.indexOf('>') + 1, html.lastIndexOf('</script>')).trim();
const result = JSON.parse(json);
assert(!/[\u0451\u0401]/.test(json), 'Forbidden characters');
const normalize = value => value.replace(/\s/g, '').replace(/\u2011/g, '-').replace(/\u2060/g, '');
result.mainEntity.itemListElement.forEach((entry, index) => {
	const row = rows[index];
	assert.equal(entry.position, index + 1);
	assert.equal(entry.item.url, row.url);
	assert.equal(normalize(entry.item.name), normalize(row.name));
	assert.deepEqual(entry.item.image, row.images);
	assert.equal(entry.item.offers.priceSpecification.minPrice, row.lowPrice);
	assert.deepEqual(entry.item.additionalProperty?.find(property => property.name === 'Количество страниц'), row.pages ? { '@type': 'PropertyValue', name: 'Количество страниц', ...row.pages } : undefined);
});
fs.writeFileSync(path.join(__dirname, 'fotoknigi.jsonld'), json + '\n');
console.log(JSON.stringify({ count: rows.length, images: rows.reduce((sum, row) => sum + row.images.length, 0), details: [...new Set(rows.map(row => row.details))], prices: [...new Set(rows.map(row => row.lowPrice))] }, null, 2));

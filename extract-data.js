const fs = require('fs');
const content = fs.readFileSync('pages/fotoknigi.html', 'utf8');
const match = content.match(/<script type="application\/json" id="cb-catalog-metadata">([\s\S]*?)<\/script>/);
if (match) {
  const data = JSON.parse(match[1]);
  const products = data.products;
  
  let total = 0;
  let hardcover = [];
  let softcover = [];
  
  for (const [url, info] of Object.entries(products)) {
    total++;
    if (info.binding === 'Твердый') {
      hardcover.push({url, title: info.shortTitle, collection: info.collection});
    } else if (info.binding === 'Мягкий') {
      softcover.push({url, title: info.shortTitle, collection: info.collection});
    }
  }
  
  console.log('Total:', total);
  console.log('Hardcover (Твердый):', hardcover.length);
  console.log('Softcover (Мягкий):', softcover.length);
  console.log('');
  console.log('Hardcover list:');
  hardcover.forEach(h => console.log('  https://couturebook.ru' + h.url + ' - ' + h.title));
  console.log('');
  console.log('Softcover list:');
  softcover.forEach(s => console.log('  https://couturebook.ru' + s.url + ' - ' + s.title));
}
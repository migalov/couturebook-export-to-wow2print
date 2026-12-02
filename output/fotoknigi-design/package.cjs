const fs=require('node:fs');
const source=fs.readFileSync('pages/fotoknigi.html','utf8');
const intro=source.match(/\t<section class="cb-catalog-intro"[\s\S]*?<\/section>/)[0];
const metadata=source.match(/\t<script type="application\/json" id="cb-catalog-metadata">[\s\S]*?<\/script>/)[0];
const promotions=source.match(/\t<aside class="cb-catalog-promotions"[\s\S]*?<\/aside>/)[0];
fs.writeFileSync('output/fotoknigi-design/above-catalog.html','<link rel="stylesheet" href="/files/fotoknigi.css" />\n'+intro.replace(/^\t/gm,'')+'\n'+metadata.replace(/^\t/gm,'')+'\n');
fs.writeFileSync('output/fotoknigi-design/below-catalog.html',promotions.replace(/^\t/gm,'')+'\n<script defer src="/files/fotoknigi.js"></script>\n');
const original=fs.readFileSync('fotoknigi-assets/couturebook.ru/js/catalog-page.js','utf8');
const needle='window.addEventListener("DOMContentLoaded", () => {';
if(!original.includes(needle))throw Error('Legacy adapter changed; review its initialization.');
fs.writeFileSync('output/fotoknigi-design/catalog-page.compat.js',original.replace(needle,needle+"\n    if (location.pathname.replace(/\\/+$/, '') === '/fotoknigi') return;"));
console.log('CMS snippets and guarded legacy adapter prepared.');

fs.copyFileSync('output/fotoknigi-global-exclusion/exclude-catalog-css.html', 'output/fotoknigi-design/exclude-catalog-css.html');

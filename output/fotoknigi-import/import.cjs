const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const prettier = require('C:/Users/m.muniagiseni/AppData/Local/npm-cache/_npx/360157ef5dc9b5fb/node_modules/prettier');
const compact = require('../compact-html-tags.cjs');
(async () => {
 const raw = fs.readFileSync('output/fotoknigi-import/source.html','utf8');
 const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const page = await browser.newPage();
 const data = await page.evaluate(raw => {
  const doc = new DOMParser().parseFromString(raw,'text/html');
  const original = doc.querySelector('.bg-content-site');
  const bg = doc.createElement('div');
  for (let el = original; el;) { const next = el.nextElementSibling; bg.appendChild(el); el = next; }
  bg.querySelectorAll('.content-html-source').forEach(el => el.classList.replace('content-html-source','fotoknigi-editorial'));
  bg.querySelectorAll('a[href^="/"]').forEach(a => a.href = 'https://couturebook.ru'+a.getAttribute('href'));
  return {html:bg.innerHTML, templates:[...doc.querySelectorAll('template')].filter(el=>['catalog-page','part-filter','filter-checkbox','widget-catalog-tab','widget-catalog-tab-content','product-card','product-card-new'].includes(el.id)).map(el=>el.outerHTML).join('\n'),tags:[...bg.querySelectorAll('[data-tag]')].map(el=>el.dataset.tag),title:doc.title,description:doc.querySelector('meta[name=description]').content,cards:bg.querySelectorAll('.category-block').length,scripts:[...bg.querySelectorAll('script[src]')].map(el=>el.src)};
 },raw);
 await browser.close();
 fs.mkdirSync('fotoknigi-assets',{recursive:true});
 const urls = new Set([...data.html.matchAll(/https:\/\/static0\.wow2print\.com\/[^\s"'<>]+/g)].map(m=>m[0]));
 ['/css/catalog-page.css','/js/catalog-page.js','/css/catalog-banner.css'].forEach(p=>urls.add('https://couturebook.ru'+p));
 const manifest=[];
 for(const url of urls) {
  const u=new URL(url); const local='fotoknigi-assets/'+u.hostname+u.pathname;
  fs.mkdirSync(path.dirname(local),{recursive:true});
  if(!fs.existsSync(local)) { const response=await fetch(url); if(!response.ok) throw new Error(url+': '+response.status); fs.writeFileSync(local,Buffer.from(await response.arrayBuffer())); }
  manifest.push({url,local}); data.html=data.html.split(url).join(local);
 }
 data.html=data.html.replace('href="/css/catalog-banner.css"','href="fotoknigi-assets/couturebook.ru/css/catalog-banner.css"');
 const membership={};
 for (const tag of data.tags) {
  const response=await fetch('https://couturebook.ru/fotoknigi?tags='+encodeURIComponent(tag),{headers:{'X-Requested-With':'XMLHttpRequest'}});
  if(!response.ok)throw new Error('Tag '+tag+': '+response.status);
  const html=await response.text();
  membership[tag]=[...new Set([...html.matchAll(/href="(\/produkciya\/[^"?#]+)"/g)].map(m=>m[1]))];
 }
 fs.writeFileSync('fotoknigi-assets/membership.json',JSON.stringify(membership,null,2)+'\n');
 let transport=fs.readFileSync('catalog-assets/catalog-snapshot.js','utf8');
 transport=transport.replace(/const membership = .*?;\r?\n/, 'const membership = '+JSON.stringify(membership)+';\n');
 fs.writeFileSync('fotoknigi-assets/snapshot.js',transport);
 const extra=`<link rel="stylesheet" href="fotoknigi-assets/couturebook.ru/css/catalog-page.css">\n<link rel="stylesheet" href="fotoknigi.css">\n<script src="catalog-assets/code.jquery.com/jquery-3.6.0.min.js"></script>`;
 let html='<div class="content-html-source cb-fotoknigi">\n'+extra+'\n'+data.templates+'\n'+data.html+'\n<script src="fotoknigi-assets/snapshot.js"></script>\n<script defer src="fotoknigi-assets/couturebook.ru/js/catalog-page.js"></script>\n</div>';
 const before=html;
 html=compact(await prettier.format(html,{parser:'html',useTabs:true,tabWidth:2,printWidth:120,htmlWhitespaceSensitivity:'css',embeddedLanguageFormatting:'off',endOfLine:'lf'}));
 fs.writeFileSync('output/fotoknigi-import/before-format.html',before);
 fs.writeFileSync('pages/fotoknigi.html',html);
 const settings=JSON.parse(fs.readFileSync('pages.json','utf8'));
 settings['fotoknigi.html']={title:data.title,heading:'Фотокниги',description:data.description};
 fs.writeFileSync('pages.json',JSON.stringify(settings,null,2)+'\n');
 fs.writeFileSync('output/fotoknigi-import/manifest.json',JSON.stringify({captured:'2026-12-02',source:'https://couturebook.ru/fotoknigi',cards:data.cards,tags:data.tags.length,scripts:data.scripts,assets:manifest,filterCounts:Object.fromEntries(Object.entries(membership).map(([k,v])=>[k,v.length]))},null,2));
 console.log(JSON.stringify({cards:data.cards,tags:data.tags.length,assets:manifest.length,scripts:data.scripts}));
})().catch(e=>{console.error(e);process.exitCode=1});

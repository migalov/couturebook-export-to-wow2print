const fs = require('node:fs');
const { chromium } = require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async () => {
 const source = fs.readFileSync('pages/fotoknigi.html','utf8');
 fs.writeFileSync('output/fotoknigi-design/original-source.html',source);
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const page=await browser.newPage();
 const cards=await page.evaluate(html=>{const d=new DOMParser().parseFromString(html,'text/html');return [...d.querySelectorAll('.category-block')].map(c=>({url:new URL(c.querySelector('.category-title').href).pathname,title:c.querySelector('.category-title').textContent.trim().replace(/\s+/g,' ')}));},source);
 await browser.close();
 const membership=JSON.parse(fs.readFileSync('fotoknigi-assets/membership.json','utf8'));
 const collections=[
 {tag:'legkaya-light',name:'Легкая',english:'Light',description:'Мягкие журналы и зинбуки с фотоокном, 28–64 страницы'},
 {tag:'minimalizm-minimalism',name:'Минимализм',english:'Minimalism',description:'Фотообложка, формат 22,5×30 см, от 40 до 120 страниц'},
 {tag:'klassika-classic',name:'Классика',english:'Classic',description:'Ткань и жемчужный лен с тиснением, сливер или суперобложка'},
 {tag:'premium-premium',name:'Премиум',english:'Premium',description:'Тканевая обложка с фотоокном и шубер, 80 страниц'},
 {tag:'nasledie-heritage',name:'Наследие',english:'Heritage',description:'Составная обложка, страницы с паспарту'},
 {tag:'status-status',name:'Статус',english:'Status',description:'Твердая обложка с тиснением'}
 ];
 const products={};
 for (const card of cards) {
  const collection=collections.find(c=>(membership[c.tag]||[]).includes(card.url));
  const title=card.title.replace(/<br\s*\/?>/gi,' ').replace(/\s+/g,' ').trim();
  const parts=title.match(/^Фотокнига\s+(.+?)\s+((?:в|с)\s+(?:мягкой|твердой|суперобложкой).*)$/i);
  products[card.url]={collection:collection?.tag||'',shortTitle:parts?parts[1]:title.replace(/^Фотокнига\s+/i,''),description:parts?'Фотокнига '+parts[2]:''};
 }
 fs.writeFileSync('fotoknigi-collections.json',JSON.stringify({collections,products},null,'\t')+'\n');
 const top=`<div class="content-html-source cb-fotoknigi">
\t<link rel="stylesheet" href="fotoknigi.css" />
\t<link rel="stylesheet" href="fotoknigi-assets/service-team.css" />
\t<script src="catalog-assets/code.jquery.com/jquery-3.6.0.min.js"></script>
\t<section class="cb-catalog-intro" aria-labelledby="cb-catalog-title" hidden>
\t\t<p class="cb-catalog-eyebrow">Каталог Couture Book</p>
\t\t<h1 id="cb-catalog-title">Фотокниги<br />с вашим дизайном</h1>
\t\t<div class="cb-collection-list" role="group" aria-label="Коллекции фотокниг"></div>
\t\t<div class="cb-catalog-toolbar">
\t\t\t<div class="cb-theme-list" role="group" aria-label="События и темы"></div>
\t\t\t<label class="cb-catalog-sort">Сортировка:
\t\t\t\t<select aria-label="Сортировка книг">
\t\t\t\t\t<option value="recommended">рекомендуемые</option>
\t\t\t\t\t<option value="price-asc">сначала дешевле</option>
\t\t\t\t\t<option value="price-desc">сначала дороже</option>
\t\t\t\t\t<option value="name">по названию</option>
\t\t\t\t</select>
\t\t\t</label>
\t\t</div>
\t\t<div class="cb-catalog-parameters">
\t\t\t<span class="cb-catalog-eyebrow">Параметры</span>
\t\t\t<div class="cb-parameter-list"></div>
\t\t</div>
\t\t<div class="cb-catalog-selection" aria-label="Выбранные параметры"></div>
\t\t<p class="cb-catalog-count" role="status" aria-live="polite" aria-atomic="true"></p>
\t\t<p class="cb-catalog-error" role="alert" hidden>Не удалось обновить каталог. Попробуйте выбрать параметры еще раз.</p>
\t</section>
\t<script type="application/json" id="cb-catalog-metadata">{}</script>
`;
 let next=top+source.slice(source.indexOf('\t<div class="bg-content-site">'));
 next=next.replace(/\s*<script defer src="fotoknigi-assets\/couturebook.ru\/js\/catalog-page.js"><\/script>/,'\n\t<script defer src="fotoknigi.js"></script>');
 fs.writeFileSync('pages/fotoknigi.html',next);
 console.log('Prepared',cards.length,'original cards; metadata',Object.keys(products).length);
})().catch(e=>{console.error(e);process.exitCode=1});

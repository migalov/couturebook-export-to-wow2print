const fs=require('node:fs');let s=fs.readFileSync('pages/fotoknigi.html','utf8');const promo=`\t<aside class="cb-catalog-promotions" aria-label="Дополнительные возможности">
\t\t<article class="cb-catalog-promo cb-catalog-promo--gift" data-catalog-promo="gift">
\t\t\t<p class="cb-catalog-eyebrow">Подарочный сертификат</p>
\t\t\t<h2>Нет времени,<br />но нужен <em>подарок?</em></h2>
\t\t\t<p>Вручите сертификат сейчас — книгу соберете, когда будет удобно.</p>
\t\t\t<a href="https://couturebook.ru/sertificat">Оформить сертификат</a>
\t\t</article>
\t\t<article class="cb-catalog-promo cb-catalog-promo--service" data-catalog-promo="service">
\t\t\t<p class="cb-catalog-eyebrow">Услуга</p>
\t\t\t<h2>Соберем книгу <em>за вас</em></h2>
\t\t\t<p>Пришлите фото — специалисты по сборке макета подготовят книгу.</p>
\t\t\t<a href="https://couturebook.ru/fotokniga-za-vas">Подробнее</a>
\t\t</article>
\t</aside>
`;
if(!s.includes('data-catalog-promo='))s=s.replace('\t<div class="container fotoknigi-editorial">',promo+'\t<div class="container fotoknigi-editorial">');fs.writeFileSync('pages/fotoknigi.html',s);
const file='fotoknigi.js';s=fs.readFileSync(file,'utf8').replace("const collections = metadata.collections || [];", "const promotions = [...root.querySelectorAll('[data-catalog-promo]')];\n\t\tconst collections = metadata.collections || [];");s=s.replace("card.style.order = index);", "card.style.order = index * 2);\n\t\t\tconst items = catalog.querySelector('.widget-products__items');\n\t\t\tpromotions.forEach((promo, index) => {\n\t\t\t\tpromo.hidden = selected().size > 0 || mode !== 'recommended' || cards.length < 14;\n\t\t\t\tpromo.style.order = index === 0 ? 11 : 27;\n\t\t\t\tif (items && promo.parentElement !== items) items.append(promo);\n\t\t\t});");fs.writeFileSync(file,s);
const test='output/fotoknigi-design/verify.cjs';s=fs.readFileSync(test,'utf8').replace("console.log('BACK DEBUG',page.url(),await count(),await page.locator('.cb-selected-filter').count());",'');s=s.replace("await page.goto(url,{waitUntil:'networkidle'});\n const sizes=[];", "await page.goto(url,{waitUntil:'networkidle'});\n await page.locator('[data-cb-cookie] .agree-button').click({timeout:1500}).catch(()=>{});\n const sizes=[];");fs.writeFileSync(test,s);

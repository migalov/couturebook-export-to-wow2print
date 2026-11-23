const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync('index.html', 'utf8');
const block = source.slice(source.indexOf('<!-- С нами комфортно -->'), source.indexOf('<!-- Сертификат и архив -->'));
const items = [...block.matchAll(/<li class="cb-feature"[^>]*>([\s\S]*?)<\/li>/g)].map(m => ({
  image: m[1].match(/data-src="([^"]+)"/)[1],
  title: m[1].match(/<h3[^>]*>(.*?)<\/h3>/)[1],
  text: m[1].match(/<p[^>]*>(.*?)<\/p>/)[1].trim(),
}));
if (items.length !== 5) throw Error('Expected five original cards');
fs.mkdirSync('s-nami-komfortno-assets', {recursive:true});
const names = ['materials', 'personal-service', 'colour-proof', 'privacy', 'online-editor'];
const alts = ['Образцы тканей и материалов для обложек фотокниг', 'Обсуждение свадебной фотокниги с персональным менеджером', 'Печатный портрет рядом с цветовыми шкалами', 'Чёрный фирменный пакет Couture Book', 'Макет фотокниги в онлайн-редакторе на мониторе'];
items.forEach((item,i) => fs.copyFileSync(item.image, `s-nami-komfortno-assets/${names[i]}.webp`));
const css = fs.readFileSync('s-nami-komfortno.css','utf8');
const markup = `<section class="cb-comfort" aria-labelledby="cb-comfort-title">
  <h2 class="cb-comfort__title" id="cb-comfort-title">С нами <em>комфортно</em></h2>
  <ul class="cb-comfort__list" aria-label="Преимущества Couture Book">
${items.map((item,i)=>`    <li class="cb-comfort__card" tabindex="0" aria-labelledby="cb-comfort-heading-${i+1}" aria-describedby="cb-comfort-description-${i+1}">
      <img class="cb-comfort__image" src="https://static0.wow2print.com/${item.image.split('static0.wow2print.com/')[1]}" alt="${alts[i]}" width="500" height="620" loading="lazy" decoding="async">
      <h3 class="cb-comfort__heading" id="cb-comfort-heading-${i+1}">${item.title}</h3>
      <p class="cb-comfort__description" id="cb-comfort-description-${i+1}">${item.text}</p>
    </li>`).join('\n')}
  </ul>
</section>`;
const fragment = `<style>\n${css}</style>\n${markup}\n`;
fs.writeFileSync('s-nami-komfortno-fragment.html',fragment);
let previewFragment = fragment;
items.forEach((item,i)=> { previewFragment = previewFragment.replace(`https://static0.wow2print.com/${item.image.split('static0.wow2print.com/')[1]}`,`s-nami-komfortno-assets/${names[i]}.webp`); });
const template = fs.readFileSync('empty.html','utf8');
const page = template.replace('<title>empty</title>', '<title>С нами комфортно — Couture Book</title>\n  <meta name="description" content="Материалы, персональный подход, цветопередача, конфиденциальность и онлайн-редактор Couture Book.">\n  <meta name="robots" content="noindex, nofollow">')
  .replace('aria-current="page">empty<','aria-current="page">С нами комфортно<')
  .replace('<h1>empty</h1>','<h1>С нами комфортно</h1>')
  .replace('<!-- Вставляйте HTML страницы сюда. -->',previewFragment);
fs.writeFileSync('s-nami-komfortno.html',page);
console.log('Created page, CMS fragment and five local images');

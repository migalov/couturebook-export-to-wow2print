const fs = require('node:fs');
const path = require('node:path');
const id = 'c86a3f140ec84b16ab40732cda97f621';
const dir = `widgets/${id}`;
fs.mkdirSync(`${dir}/fonts`, { recursive: true });
let source = fs.readFileSync('pages/index.html', 'utf8');
const start = source.indexOf('\t\t\t\t<div class="hm-seasonal hm-community-module">');
const end = source.indexOf('\t\t\t\t<section class="hm-blog">', start);
if (start < 0 || end < 0) throw new Error('Community block not found');
let fragment = source.slice(start, end).replace(/^\t{4}/gm, '');
const classes = {
  'hm-seasonal hm-community-module': 'cb-community',
  'ny-community ny-wrap': 'cb-community__grid',
  'ny-community-card--subscribe': 'cb-community__card--subscribe',
  'ny-community-card': 'cb-community__card',
  'ny-subscribe-row': 'cb-community__row',
  'ny-button ny-button--dark': 'cb-community__button',
  'ny-form-status hm-form-status': 'cb-community__status',
  'ny-kicker': 'cb-community__kicker', 'ny-social': 'cb-community__social',
  'ny-email': 'cb-community__email', 'ny-privacy': 'cb-community__privacy',
};
for (const [from, to] of Object.entries(classes)) fragment = fragment.replaceAll(from, to);
fragment = fragment.replace(/ aria-labelledby="ny-social-title"/, ' aria-label="Социальные сети"')
  .replace(/ aria-labelledby="ny-subscribe-title"/, ' aria-label="Подписка на&nbsp;рассылку"')
  .replace(/ id="(?:ny-social-title|ny-subscribe-title|home-subscribe|home-email)"/g, '')
  .replace('data-ny-form="newsletter"', 'data-cb-community-form=""')
  .replace(' data-ny-status=""', '');
fs.writeFileSync(`${dir}/index.html`, `<!doctype html>\n<html lang="ru">\n<head>\n\t<meta charset="utf-8">\n\t<meta name="viewport" content="width=device-width, initial-scale=1">\n\t<title>Сообщество и\u00a0рассылка Couture Book</title>\n\t<link rel="stylesheet" href="./style.css">\n</head>\n<body>\n${fragment.trimEnd().split('\n').map(l => '\t' + l).join('\n')}\n\t<script src="./script.js" defer></script>\n</body>\n</html>\n`);
source = source.slice(0, start) + `\t\t\t\t<div class="widget-container" data-hash="${id}">Сообщество и\u00a0рассылка Couture Book</div>\n` + source.slice(end);
// Dedicated rules have moved with the component; shared seasonal rules remain.
source = source.split(/\r?\n/).filter(line => !line.includes('.hm-community-module') && !line.includes('.ny-community') && !line.includes('.ny-social') && !line.includes('.ny-subscribe-row') && !line.includes('.ny-email') && !line.includes('.ny-privacy') && !line.includes('.ny-form-status')).join('\n');
// The old combined mobile rule also covered the gift grid.
source = source.replace('\t\t.cb-home .hm-seasonal .ny-gift-grid { gap: 20px; }', '\t\t.cb-home .hm-seasonal .ny-gift-grid { grid-template-columns: minmax(0px, 1fr); gap: 20px; }');
const removeHandler = text => text.replace(/^[\t ]*const form = root.querySelector\('#home-subscribe'\);[\s\S]*?(?=^[\t ]*\}\)\(\);)/m, '');
source = removeHandler(source);
fs.writeFileSync('pages/index.html', source);
fs.writeFileSync('home.js', removeHandler(fs.readFileSync('home.js', 'utf8')));
fs.copyFileSync('couturebook-assets/Inter-Regular_6b0d56a1edbdb4.38172899.ttf', `${dir}/fonts/Inter-Regular.ttf`);
fs.copyFileSync('couturebook-assets/TT-Livret-Display-Light.woff2', `${dir}/fonts/Livret-Light.woff2`);
console.log(dir);

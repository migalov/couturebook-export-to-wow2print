const fs = require('node:fs');
const { divs, section, nativeParts } = require('../output/photocards-cms.cjs');
const out = 'output/photocards-import';
const original = fs.readFileSync('pages/collections/photocards.html', 'utf8');
fs.writeFileSync(`${out}/source-before.html`, original);
const live = fs.readFileSync(`${out}/photocards-live.html`, 'utf8');
const native = nativeParts(live);
let head = section(original, 'HEAD');
// The gift manifesto belongs with the postcards, after the four photo products.
head = head.replace(/\s*<section class="cb-collection-manifesto">[\s\S]*?<\/section>/, '');
let oldFoot = section(original, 'FOOT');
const fake = divs(oldFoot, 'bg-content-site')[0];
let intro = oldFoot.slice(0, fake.start).replace('Комплемент', 'Комплимент');
const foot = oldFoot.slice(fake.end);
head += '\n\t<div class="cb-collection-inline-catalog">\n' + '<!-- CB_NATIVE_PHOTO_WIDGET -->' + '\n\t</div>\n' + intro;
head = head.replace('class="cb-collection-page"', 'class="cb-collection-page cb-collection-cms"');
head = head.replace('</style>', '\n.content-html-source:has(.cb-collection-cms){width:100%;max-width:none;padding-inline:0}\n</style>');
// Format only editable fragments with the project typography tool.
fs.writeFileSync(`${out}/editable-head.html`, head);
fs.writeFileSync(`${out}/editable-foot.html`, foot);
fs.writeFileSync(`${out}/native-head-widget.html`, native.widget);

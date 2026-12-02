const fs=require('node:fs');const file='fotoknigi.css';let s=fs.readFileSync(file,'utf8');s=s.replace('.product-min-price-container .text-3 { font: 400 16px/1.5 Inter, sans-serif;', '.product-min-price-container .text-3 { font: 400 16px/1.5 var(--font-unique);');s+=`\n/* Livret is the display family for catalog headings and prices. */
.cb-fotoknigi :is(h1, h2, h3),
.cb-fotoknigi .cb-collection__title,
.cb-fotoknigi .cb-collection__price,
.cb-fotoknigi .widget-products .category-title,
.cb-fotoknigi .widget-products .product-min-price-container .text-3 {
\tfont-family: var(--font-unique) !important;
}
`;fs.writeFileSync(file,s);

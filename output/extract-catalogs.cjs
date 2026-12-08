const fs = require('fs');
const path = require('path');
const srcDir = path.join(__dirname, '..', 'pages', 'collections');
const outDir = path.join(__dirname, 'collections-download');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

const css1 = fs.existsSync(path.join(srcDir,'collection.min.css')) ? fs.readFileSync(path.join(srcDir,'collection.min.css'),'utf8') : '';
const css2 = fs.existsSync(path.join(srcDir,'collection-pages.css')) ? fs.readFileSync(path.join(srcDir,'collection-pages.css'),'utf8') : '';

const files = fs.readdirSync(srcDir).filter(f => f.endsWith('.html'));
for (const file of files) {
  const content = fs.readFileSync(path.join(srcDir, file), 'utf8');
  const styleMatch = content.match(/<style data-collection-critical>([\s\S]*?)<\/style>/);
  const style = styleMatch ? styleMatch[0] : '';
  const blocks = [];
  let idx = 0;
  while (true) {
    const start = content.indexOf('<div class="bg-content-site">', idx);
    if (start === -1) break;
    let end = content.length;
    const markers = ['<div class="cb-collection-page"', '<!-- BEGIN FOOT', '<script defer'];
    for (const m of markers) {
      const i = content.indexOf(m, start);
      if (i !== -1 && i < end) end = i;
    }
    const block = content.slice(start, end).trim();
    blocks.push(block);
    idx = end;
  }
  const html = `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${file.replace('.html','')} — каталог</title>
${style}
<style>${css1}\n${css2}</style>
</head>
<body>
${blocks.join('\n')}
</body>
</html>`;
  fs.writeFileSync(path.join(outDir, file.replace('.html','-catalog.html')), html);
  console.log('done', file);
}

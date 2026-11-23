const fs = require('node:fs');
const pages = ['empty.html', 'new-year.html', 's-nami-komfortno.html', 'soberem-za-vas.html', 'story-banner-page.html'];
for (const file of pages) {
  let html = fs.readFileSync(file, 'utf8');
  html = html.replace(/<p class="cb-preheader-notification">[\s\S]*?<\/p>\s*/g, '');
  html = html.replace(/(<ul class="cb-main-menu-level-one cb-scrollbar">)(?!\s*<li><a href="https:\/\/couturebook.ru\/happy-new-year")/, '$1\n<li><a href="https://couturebook.ru/happy-new-year" style="color: var(--color-mauve-wine)">Новый год</a></li>');
  html = html.replace(/(<strong>Идеи фотокниг<\/strong>\s*<ul>)(?!\s*<li><a href="https:\/\/couturebook.ru\/happy-new-year")/, '$1\n<li><a href="https://couturebook.ru/happy-new-year">Новый год</a></li>');
  html = html.replace(/<footer\b[\s\S]*?<\/footer>/, footer => footer.replaceAll('https://couturebook.ru/new-year', 'https://couturebook.ru/happy-new-year'));
  fs.writeFileSync(file, html);
  console.log('Updated ' + file);
}

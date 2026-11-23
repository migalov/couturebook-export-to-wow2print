const fs = require('node:fs');
const pages = ['empty.html', 'new-year.html', 's-nami-komfortno.html', 'soberem-za-vas.html', 'story-banner-page.html'];
const markup = `<!-- BEGIN COUTUREBOOK SHARED UI -->
  <aside class="cookie-container cb-cookie" data-cb-cookie aria-label="Использование cookie" hidden>
    <div class="cb-cookie__inner">
      <p class="cb-cookie__text">Мы используем файлы cookies для улучшений и корректной работы сайта, анализа трафика и персонализации. Используя сайт или кликая на «Я согласен», вы соглашаетесь с нашей политикой использования cookies. <a href="https://couturebook.ru/cookie" target="_blank" rel="noopener">Подробнее</a></p>
      <button class="agree-button" type="button">Я согласен</button>
    </div>
  </aside>
  <script src="couturebook-shell.js" defer></script>
  <!-- END COUTUREBOOK SHARED UI -->`;
for (const file of pages) {
  let html = fs.readFileSync(file, 'utf8');
  // The old mobile rule moved to the shared stylesheet.
  html = html.replace(/  @media \(max-width: 767\.99px\) \{\s*\.cookie-container \{\s*bottom: 60px !important;\s*\}\s*\}\s*/g, '');
  if (!html.includes('href="couturebook-shell.css"')) html = html.replace('</head>', '  <link rel="stylesheet" href="couturebook-shell.css">\n</head>');
  if (!html.includes('<!-- BEGIN COUTUREBOOK SHARED UI -->')) html = html.replace('</body>', '  ' + markup + '\n</body>');
  fs.writeFileSync(file, html);
  console.log(file);
}

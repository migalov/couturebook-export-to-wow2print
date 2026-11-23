const fs = require('node:fs');
const { chromium } = require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

(async () => {
  const local = fs.readFileSync('empty.html', 'utf8');
  const live = fs.readFileSync('output/empty-template-audit/live-empty-current.html', 'utf8');
  fs.mkdirSync('output/empty-template-audit/before-sync', { recursive: true });
  for (const name of ['empty.html', 'couturebook-shell.css', ...Object.keys(JSON.parse(fs.readFileSync('pages.json', 'utf8')))]) {
    fs.copyFileSync(name, 'output/empty-template-audit/before-sync/' + name);
  }
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  let html;
  try {
    const page = await browser.newPage();
    html = await page.evaluate(({ local, live }) => {
      const doc = new DOMParser().parseFromString(local, 'text/html');
      const reference = new DOMParser().parseFromString(live, 'text/html');
      function clone(selector) {
        const el = reference.querySelector(selector).cloneNode(true);
        for (const node of [el, ...el.querySelectorAll('*')]) {
          for (const attr of ['href', 'src', 'action']) {
            const value = node.getAttribute(attr);
            if (value && value.startsWith('/')) node.setAttribute(attr, new URL(value, 'https://couturebook.ru').href);
          }
        }
        return el;
      }
      // Use the actual shared components, preserving the editable content slot.
      const header = clone('.cb-header');
      // Layout is initialized once by the template's existing resize handler.
      header.querySelectorAll('script').forEach(el => el.remove());
      doc.querySelector('.cb-header').replaceWith(header);
      doc.querySelector('.cb-footer').replaceWith(clone('.cb-footer'));
      const main = doc.querySelector('.main');
      for (const selector of ['.container-breadcrumb', '.heading-line', '.page-full-container']) {
        main.append(doc.querySelector(selector));
      }
      // The empty reference page contains a visible test value; build.mjs replaces
      // the whole slot when rendering an actual page.
      doc.querySelector('.content-html-source').textContent = '123';
      const cookie = clone('.cookie-container');
      cookie.setAttribute('data-cb-cookie', '');
      cookie.setAttribute('aria-label', 'Использование cookie');
      cookie.hidden = true;
      cookie.querySelector('a[target="_blank"]').setAttribute('rel', 'noopener');
      doc.querySelector('[data-cb-cookie]').replaceWith(cookie);
      doc.querySelector('.cb-footer').after(clone('.footer-developed-by-link'));
      // Keep the page builder's accessible current breadcrumb marker.
      doc.querySelector('.breadcrumb .active').setAttribute('aria-current', 'page');
      return '<!doctype html>\n' + doc.documentElement.outerHTML;
    }, { local, live });
  } finally {
    await browser.close();
  }
  const cookieCSS = fs.readFileSync('output/empty-template-audit/couturebook-cookie.css', 'utf8');
  const chatCSS = fs.readFileSync('output/empty-template-audit/couturebook-mobile-chat.css', 'utf8');
  fs.writeFileSync('couturebook-shell.css', cookieCSS + '\n' + chatCSS);
  // Keep downloaded font resources available in local HTTP/file previews.
  const response = await fetch('https://couturebook.ru/fonts/Liter-Regular.ttf');
  if (!response.ok) throw new Error('Liter font: ' + response.status);
  fs.writeFileSync('couturebook-assets/Liter-Regular.ttf', Buffer.from(await response.arrayBuffer()));
  html = html.replace('</head>', '<style>@font-face { font-family: Liter; src: url("couturebook-assets/Liter-Regular.ttf") format("truetype"); font-weight: 400; font-style: normal; }</style>\n</head>');
  const prettier = await import('./prettier-standalone.mjs');
  const plugins = await Promise.all(['html', 'postcss', 'babel', 'estree'].map(name => import('./prettier-' + name + '.mjs')));
  const options = { plugins, useTabs: true, tabWidth: 2, printWidth: 100, htmlWhitespaceSensitivity: 'css', endOfLine: 'lf' };
  // Formatting preserves whitespace inside text and raw script/style elements.
  fs.writeFileSync('empty.html', await prettier.format(html, { ...options, parser: 'html' }));
  fs.writeFileSync('couturebook-shell.css', await prettier.format(fs.readFileSync('couturebook-shell.css', 'utf8'), { ...options, parser: 'css' }));
})().catch(error => { console.error(error); process.exitCode = 1; });

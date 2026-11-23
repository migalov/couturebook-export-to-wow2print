const { chromium } = require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');

(async () => {
  const { contentRange, render } = await import('../../build.mjs');
  const template = await fs.readFile('empty.html', 'utf8');
  const settings = JSON.parse(await fs.readFile('pages.json', 'utf8'));
  const backup = await fs.readFile('output/template-build/backup-location.txt', 'utf8');
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const report = [];
  try {
    const inspector = await browser.newPage();
    for (const [name, config] of Object.entries(settings)) {
      const html = await fs.readFile(name, 'utf8');
      const old = await fs.readFile(path.join(backup, name), 'utf8');
      const source = await fs.readFile(path.join('pages', name), 'utf8');
      const previous = contentRange(old), current = contentRange(html);
      assert.equal(html.slice(current.start, current.end), old.slice(previous.start, previous.end));
      assert.equal(render(template, source, config), html);
      const shell = await inspector.evaluate(({ old, html }) => {
        function describe(text) {
          const doc = new DOMParser().parseFromString(text, 'text/html');
          doc.querySelector('.content-html-source').remove();
          return {
            title: doc.title,
            heading: doc.querySelector('.heading-line')?.textContent.trim() ?? null,
            meta: [...doc.querySelectorAll('meta')].map(el => [...el.attributes].map(a => [a.name, a.value]).sort()).sort(),
            links: [...doc.querySelectorAll('a')].map(el => [el.getAttribute('href'), el.textContent.replace(/\s+/g, ' ').trim()]),
            resources: [...doc.querySelectorAll('link[href],script[src],img[src]')].map(el => [el.tagName, el.getAttribute('href') ?? el.getAttribute('src')]),
            styles: [...doc.querySelectorAll('style')].map(el => {
              const style = document.createElement('style');
              style.textContent = el.textContent;
              document.head.append(style);
              const css = [...style.sheet.cssRules].map(rule => rule.cssText).join('\n');
              style.remove();
              return css.replace(/#[0-9a-f]{3,8}\b/gi, hex => hex.toLowerCase());
            }),
          };
        }
        return { before: describe(old), after: describe(html) };
      }, { old, html });
      assert.deepEqual(shell.after, shell.before, `${name}: shell changed`);
      for (const width of [390, 1440]) {
        const page = await browser.newPage({ viewport: { width, height: 960 } });
        await page.goto(pathToFileURL(path.resolve(name)).href, { waitUntil: 'load', timeout: 60000 });
        await page.waitForTimeout(1200);
        const metrics = await page.evaluate(() => ({
          blocks: document.querySelectorAll('.content-html-source').length,
          header: !!document.querySelector('.cb-header'),
          footer: !!document.querySelector('.cb-footer'),
          contentWidth: document.querySelector('.content-html-source').getBoundingClientRect().width,
          overflow: document.documentElement.scrollWidth - innerWidth,
          shellScript: !!document.querySelector('script[src="couturebook-shell.js"]'),
        }));
        assert.equal(metrics.blocks, 1);
        assert(metrics.header && metrics.footer && metrics.shellScript && metrics.contentWidth > 0);
        await page.screenshot({ path: `output/template-build/${name}-${width}.png` });
        report.push({ name, width, ...metrics, contentPreserved: true, shellPreserved: true });
        await page.close();
      }
    }
    assert.throws(() => render(template, '<div class="content-html-source">', { title: 'Bad' }));
    assert.throws(() => render(template, '<p>Outside</p><div class="content-html-source"></div>', { title: 'Bad' }));
    const tricky = '<div class="content-html-source"><!-- <div> --><div></div><script>const value = "<div>$&</div>";</script></div>';
    const rendered = render(template, tricky, { title: '<Title & "quoted">', showHeading: false });
    assert(rendered.includes(tricky));
    assert(rendered.includes('<title>&lt;Title &amp; &quot;quoted&quot;&gt;</title>'));
    assert(!rendered.includes('<h1>empty</h1>'));
    await fs.writeFile('output/template-build/verification.json', JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

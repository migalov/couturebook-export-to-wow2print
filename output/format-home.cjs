const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const assert = require('node:assert/strict');
const compactTags = require('./compact-html-tags.cjs');
const prettier = require('C:/Users/m.muniagiseni/AppData/Local/npm-cache/_npx/360157ef5dc9b5fb/node_modules/prettier');
const { chromium } = require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');

(async () => {
  const file = 'pages/index.html';
  const before = fs.readFileSync(file, 'utf8');
  let after = await prettier.format(before, {
    parser: 'html', useTabs: true, tabWidth: 2, printWidth: 120,
    htmlWhitespaceSensitivity: 'css', endOfLine: 'lf',
    embeddedLanguageFormatting: 'off',
  });
  // Attribute formatting must not rewrite inline CSS or responsive image data.
  const attrs = [...before.matchAll(/\b(?:style|srcset)="[^"]*"/g)].map(m => m[0]);
  let index = 0;
  after = after.replace(/\b(?:style|srcset)="[^"]*"/g, () => attrs[index++]);
  assert.equal(index, attrs.length);
  after = compactTags(after);
  const templateBefore = fs.readFileSync('empty.html', 'utf8');
  const templateAfter = compactTags(templateBefore);
  const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  try {
    const page = await browser.newPage();
    const result = await page.evaluate(({ before, after, templateBefore, templateAfter }) => {
      const inspect = html => {
        const doc = new DOMParser().parseFromString(html, 'text/html');
        return [...doc.querySelectorAll('*')].map(el => ({
          tag: el.tagName,
          attrs: [...el.attributes].map(a => [a.name, a.value]),
          text: el.tagName === 'SCRIPT'
            ? (el.type === 'application/json' ? JSON.parse(el.textContent) : el.textContent)
            : [...el.childNodes].filter(n => n.nodeType === 3)
              .map(n => n.textContent.replace(/[ \t\r\n]+/g, ' ').replace(/^ | $/g, ''))
              .filter(Boolean).join(' '),
        }));
      };
      const a = inspect(before), b = inspect(after);
      return { same: JSON.stringify(a) === JSON.stringify(b), templateSame: JSON.stringify(inspect(templateBefore)) === JSON.stringify(inspect(templateAfter)), elements: a.length,
        differences: a.flatMap((el, i) => JSON.stringify(el) !== JSON.stringify(b[i]) ? [{ before: el, after: b[i] }] : []).slice(0, 3) };
    }, { before, after, templateBefore, templateAfter });
    assert(result.same, JSON.stringify(result.differences));
    assert(result.templateSame, 'Shared template DOM changed');
    fs.writeFileSync(file, after, 'utf8');
    if (templateBefore !== templateAfter) fs.writeFileSync('empty.html', templateAfter, 'utf8');
    // Let an already running editor watcher finish reacting to the source save.
    await new Promise(resolve => setTimeout(resolve, 700));
    execFileSync(process.execPath, ['build.mjs'], { stdio: 'inherit' });
    const generated = fs.readFileSync('index.html', 'utf8');
    assert(!/^[ ]+\S/m.test(after), 'Space indentation remains in source');
    const markup = generated.replace(/<(script|style|pre)\b[^>]*>[\s\S]*?<\/\1\s*>|<!--[\s\S]*?-->/gi, '');
    assert(!/^[\t]* +\S/m.test(markup), 'Space indentation remains in generated markup');
    assert.equal(compactTags(generated), generated, 'Multiline tags remain in generated page');
    execFileSync(process.execPath, ['build.mjs'], { stdio: 'inherit' });
    assert.equal(fs.readFileSync('index.html', 'utf8'), generated, 'Build changed formatted output');
    console.log(JSON.stringify({ domPreserved: true, templateDomPreserved: true, elements: result.elements, tabIndentation: true, compactTags: true, repeatBuildStable: true }));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

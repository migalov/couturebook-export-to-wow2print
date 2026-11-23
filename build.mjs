import { readFile, writeFile, readdir } from 'node:fs/promises';
import { watch } from 'node:fs';
import { dirname, basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));

// Skip comments and raw-text elements: their strings can contain literal <div>.
export function contentRange(html) {
  const tokens = /<!--[\s\S]*?-->|<(script|style|textarea|title)\b[^>]*>[\s\S]*?<\/\1\s*>|<\/?div\b(?:"[^"]*"|'[^']*'|[^'">])*>/gi;
  let start, depth = 0, end;
  for (const token of html.matchAll(tokens)) {
    const tag = token[0];
    if (!/^<\/?div\b/i.test(tag)) continue;
    const closing = /^<\//.test(tag);
    const classes = tag.match(/\bclass\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    const isContent = !closing && classes && (classes[1] ?? classes[2]).split(/\s+/).includes('content-html-source');
    if (isContent) {
      if (start !== undefined) throw new Error('Нужен ровно один блок content-html-source.');
      start = token.index;
      depth = 1;
    } else if (start !== undefined && end === undefined) {
      depth += closing ? -1 : 1;
      if (depth === 0) end = token.index + tag.length;
    }
  }
  if (start === undefined || end === undefined) throw new Error('Не найден закрытый блок content-html-source.');
  return { start, end };
}

const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function render(template, source, settings) {
  if (typeof settings.title !== 'string' || !settings.title.trim()) throw new Error('Укажите title в pages.json.');
  const sourceRange = contentRange(source);
  if ((source.slice(0, sourceRange.start) + source.slice(sourceRange.end)).trim()) {
    throw new Error('В файле страницы разрешён только блок content-html-source.');
  }
  const range = contentRange(template);
  let shell = template.slice(0, range.start) + '<!-- CB_PAGE_CONTENT -->' + template.slice(range.end);
  shell = shell.replace(/<title>empty<\/title>/, () => `<title>${escapeHtml(settings.title)}</title>`);
  shell = shell.replace(/(<li\b[^>]*aria-current="page"[^>]*>)empty(<\/li>)/, (_, a, b) => a + escapeHtml(settings.breadcrumb ?? settings.heading ?? settings.title) + b);
  const heading = /[ \t]*<div class="heading-line">\s*<div class="container text-center">\s*<h1>empty<\/h1>\s*<\/div>\s*<\/div>/;
  shell = settings.showHeading === false
    ? shell.replace(heading, '')
    : shell.replace('<h1>empty</h1>', () => `<h1>${escapeHtml(settings.heading ?? settings.title)}</h1>`);
  const meta = ['description', 'robots'].filter(key => settings[key] !== undefined).map(key => `  <meta name="${key}" content="${escapeHtml(settings[key])}">`).join('\n');
  if (meta) shell = shell.replace('</head>', () => meta + '\n</head>');
  // Function replacement preserves literal $&, $`, etc. in page scripts.
  return shell.replace('<!-- CB_PAGE_CONTENT -->', () => source.slice(sourceRange.start, sourceRange.end));
}

export async function build(selected = []) {
  const template = await readFile(join(root, 'empty.html'), 'utf8');
  const settings = JSON.parse(await readFile(join(root, 'pages.json'), 'utf8'));
  const sources = (await readdir(join(root, 'pages'))).filter(name => name.endsWith('.html')).sort();
  const names = selected.length ? selected.map(name => basename(name)) : sources;
  if (!names.length) throw new Error('В pages/ нет HTML-страниц.');
  // Validate every selected page before replacing any generated files.
  const results = [];
  for (const name of names) {
    if (!sources.includes(name) || !settings[name]) throw new Error(`Нет исходника или настроек для ${name}.`);
    if (name === 'empty.html') throw new Error('Имя empty.html зарезервировано для шаблона.');
    const source = await readFile(join(root, 'pages', name), 'utf8');
    results.push([name, render(template, source, settings[name])]);
  }
  for (const [name, html] of results) {
    const path = join(root, name);
    // Keep timestamps stable on repeated builds.
    const previous = await readFile(path, 'utf8').catch(error => { if (error.code !== 'ENOENT') throw error; return null; });
    if (previous !== html) await writeFile(path, html, 'utf8');
    console.log(`${previous === html ? 'Без изменений' : 'Собрано'}: ${name}`);
  }
}

export async function watchPages(selected = []) {
  let timer;
  let queue = Promise.resolve();
  let closed = false;
  const rebuild = () => {
    queue = queue.then(() => build(selected)).catch(error => {
      // A half-written file or invalid edit must not stop watching.
      console.error(`Ошибка сборки: ${error.message}`);
    });
    return queue;
  };
  const schedule = () => {
    if (closed) return;
    clearTimeout(timer);
    timer = setTimeout(rebuild, 200);
  };
  // Watch directories so editor saves that replace a file keep being detected.
  const watchers = [];
  try {
    watchers.push(watch(root, (_, filename) => {
      if (!filename || ['empty.html', 'pages.json'].includes(String(filename))) schedule();
    }));
    watchers.push(watch(join(root, 'pages'), (_, filename) => {
      if (!filename || String(filename).endsWith('.html')) schedule();
    }));
  } catch (error) {
    watchers.forEach(watcher => watcher.close());
    throw error;
  }
  watchers.forEach(watcher => watcher.on('error', error => {
    console.error(`Ошибка наблюдения: ${error.message}`);
  }));
  await rebuild();
  console.log('Автосборка включена: pages/*.html, pages.json, empty.html. Остановка: Ctrl+C.');
  return {
    async close() {
      closed = true;
      clearTimeout(timer);
      watchers.forEach(watcher => watcher.close());
      await queue;
    },
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2);
    const selected = args.filter(arg => arg !== '--watch');
    if (selected.some(arg => arg.startsWith('-'))) throw new Error('Использование: node build.mjs [--watch] [имя.html]');
    if (args.includes('--watch')) {
      const watcher = await watchPages(selected);
      const stop = async () => {
        await watcher.close();
      };
      process.once('SIGINT', stop);
      process.once('SIGTERM', stop);
    } else await build(selected);
  }
  catch (error) { console.error(`Ошибка сборки: ${error.message}`); process.exitCode = 1; }
}

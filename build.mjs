import { readFile, writeFile, readdir } from 'node:fs/promises';
import { watch } from 'node:fs';
import { dirname, basename, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readWidget } from './widget-admin/store.mjs';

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
      // Imported CMS pages contain nested HEAD/FOOT content containers.
      // Keep those intact inside the single outer page source.
      if (start !== undefined && end === undefined) {
        depth += 1;
        continue;
      }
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
  // CMS expands these tokens on the server. Static previews use neutral
  // fallbacks and the existing local city dialog, without hardcoded user data.
  template = template.replace(/^([\t ]*)\{CityLocationWidget\}/gm, (_, indent) => [
    '<div class="change-city-location cb-city-trigger" role="button" tabindex="0" aria-label="Выбрать город" aria-haspopup="dialog" aria-controls="cb-city-dialog">',
    '\t<i class="w2p-icon-pin2 w2p-size-20" aria-hidden="true"></i>',
    '\t<span class="city-location-name" title="">Выбрать город</span>',
    '</div>',
  ].map(line => indent + line).join('\n'))
    .replaceAll('{CartCount}', '<span class="count-shopping-cart-icon" data-cb-cart-count="" style="display: none;" aria-live="polite" aria-atomic="true"></span>');
  if (typeof settings.title !== 'string' || !settings.title.trim()) throw new Error('Укажите title в pages.json.');
  const sourceRange = contentRange(source);
  if ((source.slice(0, sourceRange.start) + source.slice(sourceRange.end)).trim()) {
    throw new Error('В файле страницы разрешен только блок content-html-source.');
  }
  const range = contentRange(template);
  let shell = template.slice(0, range.start) + '<!-- CB_PAGE_CONTENT -->' + template.slice(range.end);
  shell = shell.replace(/<title>empty<\/title>/, () => `<title>${escapeHtml(settings.title)}</title>`);
  shell = shell.replace(/(<li\b[^>]*aria-current="page"[^>]*>)empty(<\/li>)/, (_, a, b) => a + escapeHtml(settings.breadcrumb ?? settings.heading ?? settings.title) + b);
  const heading = /[ \t]*<div class="heading-line">\s*<div class="container text-center">\s*<h1>empty<\/h1>\s*<\/div>\s*<\/div>/;
  shell = settings.showHeading === false
    ? shell.replace(heading, '')
    : shell.replace('<h1>empty</h1>', () => `<h1>${escapeHtml(settings.heading ?? settings.title)}</h1>`);
  const meta = ['description', 'robots'].filter(key => settings[key] !== undefined).map(key => `\t\t<meta name="${key}" content="${escapeHtml(settings[key])}">`).join('\n');
  if (meta) shell = shell.replace(/^[\t ]*<\/head>/m, () => meta + '\n\t</head>');
  const contentIndent = template.slice(0, range.start).match(/(?:^|\n)([\t ]*)$/)?.[1] ?? '';
  const content = source.slice(sourceRange.start, sourceRange.end).replace(/\r?\n/g, '\n' + contentIndent);
  // Function replacement preserves literal $&, $`, etc. in page scripts.
  return shell.replace('<!-- CB_PAGE_CONTENT -->', () => content);
}

// CMS sources keep their installation code. Resolve locally available widgets for preview.
async function expandWidgets(source) {
  const marker = /^([\t ]*)<div class="widget-container" data-hash="([a-f0-9]{32})">[^<]*<\/div>[\t ]*(?=\r?$)/gm;
  const styles = new Set(), scripts = new Set();
  let html = '', offset = 0;
  for (const match of source.matchAll(marker)) {
    const [, indent, hash] = match;
    const dir = 'widgets/' + hash;
    const files = await readdir(join(root, dir)).catch(error => {
      if (error.code === 'ENOENT') return [];
      throw error;
    });
    if (!files.includes('index.html') && !files.includes('manifest.json')) continue;
    const saved = files.includes('manifest.json') ? await readWidget(root, hash) : null;
    const cssPath = saved ? saved.assets.css : dir + '/style.css';
    const jsPath = saved ? saved.assets.js : dir + '/script.js';
    html += source.slice(offset, match.index);
    if ((saved || files.includes('style.css')) && !styles.has(hash)) {
      html += indent + '<link rel="stylesheet" href="' + cssPath + '">\n';
      styles.add(hash);
    }
    let fragment = saved ? saved.html : await readFile(join(root, dir, 'index.html'), 'utf8');
    // Standalone widgets can also open directly. Embed their body and resolve
    // widget-local image filenames against the generated page.
    if (/^<!doctype html>/i.test(fragment)) {
      const body = fragment.match(/<body>\s*\n([\s\S]*?)\n<\/body>/i) || fragment.match(/<body\b[^>]*>([\s\S]*?)<\/body\s*>/i);
      if (!body) throw new Error('Missing widget body: ' + dir);
      fragment = body[1].replace(/^\t/gm, '').replace(
        /\b(src|srcset)="\.\/([^"\s/,]+)"/g,
        (_, attribute, filename) => attribute + '="' + dir + '/' + filename + '"'
      );
    }
    html += fragment.trimEnd().split(/\r?\n/).map(line => indent + line).join('\n');
    if ((saved || files.includes('script.js')) && !scripts.has(hash)) {
      html += '\n' + indent + '<script defer src="' + jsPath + '"></script>';
      scripts.add(hash);
    }
    offset = match.index + match[0].length;
  }
  return html + source.slice(offset);
}

export async function build(selected = []) {
  const template = await readFile(join(root, 'empty.html'), 'utf8');
  const settings = JSON.parse(await readFile(join(root, 'pages.json'), 'utf8'));
  const sourcePaths = new Map();
  for (const dir of ['pages', 'pages/collections']) {
    const files = await readdir(join(root, dir)).catch(error => {
      if (error.code === 'ENOENT' && dir === 'pages/collections') return [];
      throw error;
    });
    for (const name of files.filter(name => name.endsWith('.html')).sort()) {
      if (sourcePaths.has(name)) throw new Error(`Повтор имени исходника: ${name}`);
      sourcePaths.set(name, join(root, dir, name));
    }
  }
  const sources = [...sourcePaths.keys()].sort();
  const names = selected.length ? selected.map(name => basename(name)) : sources;
  if (!names.length) throw new Error('В pages/ нет HTML-страниц.');
  // Validate every selected page before replacing any generated files.
  const results = [];
  const collectionNames = names.filter(name => sourcePaths.get(name)?.includes(join('pages', 'collections')));
  const collectionAssets = collectionNames.length ? await import(`./build-collection-assets.mjs?reload=${Date.now()}`) : null;
  if (collectionAssets) await collectionAssets.buildCollectionAssets();
  for (const name of names) {
    if (!sources.includes(name) || !settings[name]) throw new Error(`Нет исходника или настроек для ${name}.`);
    if (name === 'empty.html') throw new Error('Имя empty.html зарезервировано для шаблона.');
    let source = await readFile(sourcePaths.get(name), 'utf8');
    if (collectionNames.includes(name)) source = await collectionAssets.minifyCollectionCritical(source);
    results.push([name, render(template, await expandWidgets(source), settings[name])]);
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
  let buildImplementation = build;
  let reloadBuilder = false;
  const rebuild = () => {
    queue = queue.then(async () => {
      if (reloadBuilder) {
        buildImplementation = (await import(`${import.meta.url}?reload=${Date.now()}`)).build;
        reloadBuilder = false;
      }
      await buildImplementation(selected);
    }).catch(error => {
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
    if ((await readdir(root)).includes('widgets')) {
      watchers.push(watch(join(root, 'widgets'), { recursive: true }, schedule));
    }
    watchers.push(watch(root, (_, filename) => {
      if (String(filename) === 'build.mjs') {
        reloadBuilder = true;
        schedule();
        return;
      }
      if (!filename || ['empty.html', 'pages.json', 'collection.css', 'collection-request.css', 'collection.js', 'collection-request.js', 'build-collection-assets.mjs'].includes(String(filename))) schedule();
    }));
    watchers.push(watch(join(root, 'pages'), { recursive: true }, (_, filename) => {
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
  console.log('Автосборка включена: pages/*.html, pages/collections/*.html, pages.json, empty.html, build.mjs. Остановка: Ctrl+C.');
  return {
    async close() {
      closed = true;
      clearTimeout(timer);
      watchers.forEach(watcher => watcher.close());
      await queue;
    },
  };
}

if (!new URL(import.meta.url).search && process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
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

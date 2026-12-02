const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
// Use Node's bundled JavaScript tokenizer so regexes and template expressions
// cannot be mistaken for display strings.
const acornExports = {};
vm.runInNewContext(process.binding('natives')['internal/deps/acorn/acorn/dist/acorn'], { exports: acornExports, module: { exports: acornExports } });
const root = path.resolve(__dirname, '..');
const check = process.argv.includes('--check');
const dashes = process.argv.includes('--dashes');
const yoToE = process.argv.includes('--yo-to-e');
const selectedFiles = process.argv.filter(arg => arg.startsWith('--file=')).map(arg => arg.slice(7));
const selectedPage = process.argv.find(arg => arg.startsWith('--page='))?.slice(7);
const words = 'а и но да или либо ни не что чтобы чтоб как если то хотя пока когда поскольку ибо прич\u0451м причем зато нежели также тоже будто словно ежели коли кабы в во на к ко с со у о об обо от ото до по из изо за для без безо над надо под подо перед передо пред при про через сквозь между меж ради около возле после кроме вместо вокруг вдоль попер\u0451к поперек напротив внутри вне среди посреди посредством благодаря согласно вопреки вследствие ввиду насч\u0451т насчет'.split(' ');
const pattern = new RegExp('(?<![\\p{L}\\p{N}_])(' + words.join('|') + ')([ \\t\\r\\n]+)(?=[\\p{L}\\p{N}«„“"\'(+$<]|$)', 'giu');
const bindDashes = text => text.split(/((?:https?:\/\/|mailto:|tel:)[^\s<>]+|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,})/g).map((part, i) => i % 2 ? part : part
  .replace(/(?<=[\p{L}\p{N}])[-‐](?=[\p{L}\p{N}])/gu, '\u2011')
  .replace(/[ \t\r\n]+(?=[—–])/g, '\u00a0')
  .replace(/[ \t\r\n]+-(?=[ \t\r\n])/g, '\u00a0\u2011')
  .replace(/(?<=[\p{L}\p{N}])[–—](?=[\p{L}\p{N}])/gu, '\u2060$&\u2060')).join('');
const replaceYo = text => text.split(/((?:https?:\/\/|mailto:|tel:)[^\s<>"']+)/g).map((part, i) => i % 2 ? part : part.replace(/\u0451/g, 'е').replace(/\u0401/g, 'Е')).join('');
const bind = text => yoToE ? replaceYo(text) : dashes ? bindDashes(text) : text.replace(pattern, '$1\u00a0');
// These strings identify fields returned by Bitrix; they are lookup keys too.
const fieldKeys = new Set(['E-mail', 'Ник в Telegram', 'Ссылка на фото — можно позже', 'Что собираем', 'Ссылка на архив с фотографиями', 'Контакт для связи', 'Коллекция или тип фотокниг']);
const tag = /<\/?[A-Za-z][^>]*>/;
const token = /<!--[\s\S]*?-->|<(script|style|pre|code)\b(?:"[^"]*"|'[^']*'|[^'">])*?>[\s\S]*?<\/\1\s*>|<(?:"[^"]*"|'[^']*'|[^'">])*>|[^<]+|</gi;
function bindAcrossInlineTags(html) {
  const chars = [], positions = [];
  const block = /^<\/?(?:address|article|aside|blockquote|br|dd|div|dl|dt|fieldset|figcaption|figure|footer|form|h[1-6]|header|hr|li|main|nav|ol|p|section|table|td|th|tr|ul)\b/i;
  for (const match of html.matchAll(token)) {
    const part = match[0];
    if (part.startsWith('<')) {
      if (block.test(part) || /^<(?:script|style|pre|code)\b/i.test(part)) { chars.push('\0'); positions.push(-1); }
      continue;
    }
    for (let i = 0; i < part.length; i++) {
      const entity = part.slice(i).match(/^(?:&nbsp;|&#160;|&#x0*a0;)/i);
      if (entity) { chars.push('\u00a0'); positions.push(-1); i += entity[0].length - 1; }
      else { chars.push(part[i]); positions.push(match.index + i); }
    }
  }
  const visible = chars.join('');
  const prose = new RegExp('(?<![\\p{L}\\p{N}_])(' + words.join('|') + ')([ \\t\\r\\n]+)(?=[\\p{L}\\p{N}«„“"\'(+])', 'giu');
  const edits = new Map();
  for (const match of dashes ? [] : visible.matchAll(prose)) {
    const start = match.index + match[1].length;
    for (let i = 0; i < match[2].length; i++) edits.set(positions[start + i], i ? '' : '\u00a0');
  }
  if (dashes) {
    for (const match of visible.matchAll(/[ \t\r\n]+(?=[—–])/g)) {
      for (let i = 0; i < match[0].length; i++) edits.set(positions[match.index + i], i ? '' : '\u00a0');
    }
  }
  let result = '', cursor = 0;
  for (const [at, replacement] of [...edits].sort((a, b) => a[0] - b[0])) {
    result += html.slice(cursor, at) + replacement;
    cursor = at + 1;
  }
  return result + html.slice(cursor);
}
function transform(html) {
  const transformed = html.replace(token, part => {
    if (/^<!--|^<(?:style|pre|code)\b/i.test(part)) return part;
    if (/^<script\b/i.test(part)) {
      const open = part.slice(0, part.indexOf('>') + 1);
      const end = part.lastIndexOf('</');
      const code = part.slice(open.length, end);
      // Touch only Cyrillic prose inside string literals; field lookup keys stay exact.
      const edits = [];
      const strings = /\btype\s*=\s*["']application\/(?:ld\+)?json/i.test(open)
        ? [...code.matchAll(/"(?:\\.|[^"\\])*"/g)].map(m => ({ start: m.index, end: m.index + m[0].length, type: { label: 'string' } }))
        : [...acornExports.tokenizer(code, { ecmaVersion: 'latest' })].filter(t => ['string', 'template'].includes(t.type.label));
      for (const token of strings) {
        const offset = token.type.label === 'string' ? 1 : 0;
        const start = token.start + offset, end = token.end - offset;
        const text = code.slice(start, end);
        if (!/[А-Яа-я\u0401\u0451]/.test(text) || fieldKeys.has(text)) continue;
        const replacement = text.split(/(<[^>]*>)/g).map(p => tag.test(p) ? p : bind(p)).join('');
        if (replacement !== text) edits.push({ start, end, replacement });
      }
      let next = code;
      for (const edit of edits.reverse()) next = next.slice(0, edit.start) + edit.replacement + next.slice(edit.end);
      if (next !== code && !/\btype\s*=\s*["']application\/(?:ld\+)?json/i.test(open)) {
        // Do not introduce syntax errors into an existing valid inline script.
        let valid = true;
        try { new vm.Script(code); } catch { valid = false; }
        if (valid) new vm.Script(next);
      }
      return open + next + part.slice(end);
    }
    if (part.startsWith('<')) {
      return part.replace(/\b(alt|title|placeholder|aria-label|content)\s*=\s*(["'])([\s\S]*?)\2/gi,
        (whole, attr, quote, value) => attr.toLowerCase() === 'content' && !/[А-Яа-я\u0401\u0451]/.test(value)
          ? whole : `${attr}=${quote}${bind(value)}${quote}`);
    }
    return bind(part);
  });
  return yoToE ? transformed : bindAcrossInlineTags(transformed);
}
const files = selectedFiles.length ? selectedFiles.filter(f => f !== 'pages.json') : fs.readdirSync(root).filter(f => f.endsWith('.html'))
  .concat(fs.readdirSync(path.join(root, 'pages')).filter(f => f.endsWith('.html')).map(f => 'pages/' + f))
  .concat(['catalog-assets/catalog-snapshot.js', 'soberem-za-vas-assets/bitrix-form.js', 'fotokniga-za-vas-assets/bitrix-form.js']);
let changed = 0;
for (const file of files) {
  const filename = path.join(root, file);
  const before = fs.readFileSync(filename, 'utf8');
  const jsonOpen = '<script type="application/json">';
  const after = file.endsWith('.json') ? transform(jsonOpen + before + '</script>').slice(jsonOpen.length, -9)
    : file.endsWith('.js') ? transform('<script>' + before + '</script>').slice(8, -9) : transform(before);
  if (after === before) continue;
  const comparable = value => (yoToE ? value.replace(/\u0451/g, 'е').replace(/\u0401/g, 'Е') : value).replace(/[\s\u2060]/g, '').replace(/\u2011/g, '-');
  if (comparable(before) !== comparable(after)) throw new Error('Unexpected text edit: ' + file);
  changed++;
  if (!check) fs.writeFileSync(filename, after, 'utf8');
  console.log((check ? 'Needs spacing: ' : 'Updated: ') + file);
}
const settingsPath = path.join(root, 'pages.json');
const settingsBefore = fs.readFileSync(settingsPath, 'utf8');
const formatSettings = text => text.replace(/"((?:\\.|[^"\\])*)"/g, (whole, value) => /[А-Яа-я\u0401\u0451]/.test(value) ? '"' + bind(value) + '"' : whole);
const settingsAfter = selectedFiles.length && !selectedFiles.includes('pages.json') ? settingsBefore
  : selectedPage ? settingsBefore.replace(/"([^"\n]+\.html)"\s*:\s*\{[^}]*\}/g, (whole, name) => name === selectedPage ? formatSettings(whole) : whole)
  : formatSettings(settingsBefore);
JSON.parse(settingsAfter);
if (settingsBefore !== settingsAfter) {
  changed++;
  if (!check) fs.writeFileSync(settingsPath, settingsAfter, 'utf8');
  console.log((check ? 'Needs spacing: ' : 'Updated: ') + 'pages.json');
}
console.log('Files ' + (check ? 'needing changes' : 'updated') + ': ' + changed);
if (check && changed) process.exitCode = 1;

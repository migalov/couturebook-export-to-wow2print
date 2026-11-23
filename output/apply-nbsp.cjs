const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const check = process.argv.includes('--check');
const dashes = process.argv.includes('--dashes');
const words = 'а и но да или либо ни не что чтобы чтоб как если то хотя пока когда поскольку ибо причём причем зато нежели также тоже будто словно ежели коли кабы в во на к ко с со у о об обо от ото до по из изо за для без безо над надо под подо перед передо пред при про через сквозь между меж ради около возле после кроме вместо вокруг вдоль поперёк поперек напротив внутри вне среди посреди посредством благодаря согласно вопреки вследствие ввиду насчёт насчет'.split(' ');
const pattern = new RegExp('(?<![\\p{L}\\p{N}_])(' + words.join('|') + ')([ \\t\\r\\n]+)(?=[\\p{L}\\p{N}«„“"\'(+$<]|$)', 'giu');
const bindDashes = text => text.split(/((?:https?:\/\/|mailto:|tel:)[^\s<>]+|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,})/g).map((part, i) => i % 2 ? part : part
  .replace(/(?<=[\p{L}\p{N}])[-‐](?=[\p{L}\p{N}])/gu, '\u2011')
  .replace(/[ \t\r\n]+(?=[—–])/g, '\u00a0')
  .replace(/[ \t\r\n]+-(?=[ \t\r\n])/g, '\u00a0\u2011')
  .replace(/(?<=[\p{L}\p{N}])[–—](?=[\p{L}\p{N}])/gu, '\u2060$&\u2060')).join('');
const bind = text => dashes ? bindDashes(text) : text.replace(pattern, '$1\u00a0');
// These strings identify fields returned by Bitrix; they are lookup keys too.
const fieldKeys = new Set(['E-mail', 'Ник в Telegram', 'Ссылка на фото — можно позже', 'Что собираем', 'Ссылка на архив с фотографиями', 'Контакт для связи']);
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
      const next = code.replace(/\/\/[^\r\n]*|\/\*[\s\S]*?\*\/|(['"`])((?:\\[\s\S]|(?!\1)[^\\])*?)\1/g, (whole, quote, text) => {
        if (!quote || !/[А-Яа-яЁё]/.test(text) || fieldKeys.has(text)) return whole;
        return quote + text.split(/(<[^>]*>)/g).map(p => tag.test(p) ? p : bind(p)).join('') + quote;
      });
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
        (_, attr, quote, value) => `${attr}=${quote}${bind(value)}${quote}`);
    }
    return bind(part);
  });
  return bindAcrossInlineTags(transformed);
}
const files = fs.readdirSync(root).filter(f => f.endsWith('.html'))
  .concat(fs.readdirSync(path.join(root, 'pages')).filter(f => f.endsWith('.html')).map(f => 'pages/' + f))
  .concat(['catalog-assets/catalog-snapshot.js', 'soberem-za-vas-assets/bitrix-form.js', 'fotokniga-za-vas-assets/bitrix-form.js']);
let changed = 0;
for (const file of files) {
  const filename = path.join(root, file);
  const before = fs.readFileSync(filename, 'utf8');
  const after = file.endsWith('.js') ? transform('<script>' + before + '</script>').slice(8, -9) : transform(before);
  if (after === before) continue;
  const comparable = value => value.replace(/[\s\u2060]/g, '').replace(/\u2011/g, '-');
  if (comparable(before) !== comparable(after)) throw new Error('Unexpected text edit: ' + file);
  changed++;
  if (!check) fs.writeFileSync(filename, after, 'utf8');
  console.log((check ? 'Needs spacing: ' : 'Updated: ') + file);
}
const settingsPath = path.join(root, 'pages.json');
const settingsBefore = fs.readFileSync(settingsPath, 'utf8');
const settingsAfter = settingsBefore.replace(/"((?:\\.|[^"\\])*)"/g, (whole, value) => /[А-Яа-яЁё]/.test(value) ? '"' + bind(value) + '"' : whole);
JSON.parse(settingsAfter);
if (settingsBefore !== settingsAfter) {
  changed++;
  if (!check) fs.writeFileSync(settingsPath, settingsAfter, 'utf8');
  console.log((check ? 'Needs spacing: ' : 'Updated: ') + 'pages.json');
}
console.log('Files ' + (check ? 'needing changes' : 'updated') + ': ' + changed);
if (check && changed) process.exitCode = 1;

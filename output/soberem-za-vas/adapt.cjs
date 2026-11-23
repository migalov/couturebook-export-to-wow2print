const fs = require('node:fs');
const path = require('node:path');
const postcss = require('C:/Projects/!cb-landings/node_modules/postcss');
const root = process.cwd();
const sourceDir = 'C:/Users/m.muniagiseni/Downloads/CB-fotokniga-za-vas-figma/CB-fotokniga-za-vas';
const source = fs.readFileSync(path.join(sourceDir, 'index.html'), 'utf8');
const template = fs.readFileSync('empty.html', 'utf8');
const assets = 'soberem-za-vas-assets';
fs.mkdirSync(assets, { recursive: true });
fs.cpSync(path.join(sourceDir, 'img'), assets, { recursive: true });
let css = source.match(/<style>([\s\S]*?)<\/style>/)[1];
let fontIndex = 0;
css = css.replace(/url\(data:font\/woff;base64,([^)]*)\)/g, (_, data) => {
  const name = `livret-display-${fontIndex++ ? 'italic' : 'light'}.woff`;
  fs.writeFileSync(path.join(assets, name), Buffer.from(data, 'base64'));
  return `url("${assets}/${name}")`;
}).replaceAll('TT Livret Display', 'CB SZV Livret');
const ast = postcss.parse(css);
ast.walkRules(rule => {
  if (rule.parent.type === 'atrule' && /keyframes$/.test(rule.parent.name)) return;
  rule.selectors = rule.selectors.map(selector => {
    selector = selector.trim();
    if (selector === ':root' || selector === 'body' || selector === 'html') return '.cb-szv';
    return '.cb-szv ' + selector.replace(/\bh1\b/g, '.hero-title');
  });
});
css = ast.toString();
css += `
/* Integration with the empty template: all overrides stay inside this page. */
.cb-szv { isolation:isolate; font-family:var(--f-text); color:var(--ink); line-height:1.6; padding-bottom:24px; }
.cb-szv :is(h2,h3) { font-family:var(--f-display) !important; }
.cb-szv :is(h2,h3) em { font-family:var(--f-display) !important; font-style:italic; }
.cb-szv .step h3 { font-family:var(--f-text) !important; }
.cb-szv :is(p,figure,blockquote) { margin-inline:0; }
.cb-szv button { text-transform:none; letter-spacing:normal; border-radius:0; }
.cb-szv .btn { text-transform:uppercase; letter-spacing:.06em; }
.cb-szv [hidden] { display:none !important; }
.cb-szv :is(input,textarea,select) { box-sizing:border-box; }
.cb-szv .hero-title { font-family:var(--f-display) !important; font-size:clamp(28px,6.4vw,40px); line-height:1.2; }
.cb-szv .hero-title em { font-family:var(--f-display) !important; }
.cb-szv .form-feedback { margin:16px 0 0; color:#B3261E; font-size:14px; }
.cb-szv .form-feedback a { text-decoration:underline; }
.cb-szv .dock { z-index:50; }
@media(min-width:900px) {
  .cb-szv .hero-txt,.cb-szv .team>div { padding:48px 40px; }
  .cb-szv .form-intro { top:calc(var(--header-height,176px) + 24px); }
}
@media(max-width:899px) { .cb-szv { padding-bottom:90px; } }
@media(max-width:767.99px) { .cb-szv .dock { bottom:var(--preheader-menu,60px); } }
@media(prefers-reduced-motion:reduce) { .cb-szv * { scroll-behavior:auto !important; animation:none !important; transition:none !important; } }
`;
let content = source.match(/<main>([\s\S]*?)<\/main>/)[1];
content = content.replace('<h1>', '<h2 class="hero-title">').replace('</h1>', '</h2>');
content = content.replace('href="https://couturebook.ru/about"', 'href="https://couturebook.ru/agreement"');
content = content.replace('id="f-agree" checked', 'id="f-agree" required');
content = content.replace(/\s*<div class="sent"[\s\S]*?<\/div>\s*(?=<\/div>)/, '\n    <p class="form-feedback" id="form-feedback" role="status" hidden></p>\n  ');
const dock = source.match(/<div class="dock"[\s\S]*?(?=<script>)/)[0];
let script = source.match(/<script>([\s\S]*?)<\/script>/)[1];
script = script.replace('var $ = function (id) { return document.getElementById(id); };', 'var root = document.querySelector(".cb-szv");\n  var $ = function (id) { return root.querySelector("#" + id); };');
script = script.replaceAll('document.querySelector(', 'root.querySelector(').replace('var root = root.querySelector(".cb-szv");', 'var root = document.querySelector(".cb-szv");');
script = script.replace(/    \$\("sent-text"\)[\s\S]*?\$\("form-card"\)\.classList\.add\("done"\);/, `    var feedback = $("form-feedback");
    feedback.hidden = false;
    feedback.innerHTML = 'Не удалось отправить заявку. Свяжитесь с нами по телефону <a href="tel:+74952150418">+7 495 215-04-18</a> или напишите на <a href="mailto:support@couturebook.ru">support@couturebook.ru</a>.';`);
script = script.replace(/  \$\("again"\)\.onclick = [^\n]+\n/, '');
script = script.replace('b.setAttribute("role", "tab");', 'b.setAttribute("role", "tab"); b.setAttribute("aria-controls", "card");');
script = script.replace('var c = C[cur], o = c.opts[opt];', 'var c = C[cur], o = c.opts[opt];\n    $("card").setAttribute("aria-labelledby", "t-" + c.id);');
const fragment = ('<div class="cb-szv">\n<style>\n' + css + '\n</style>\n' + content + dock + '<script>\n' + script + '\n</script>\n</div>\n').replaceAll('img/', assets + '/');
fs.writeFileSync('soberem-za-vas-fragment.html', fragment);
const page = template.replace('<title>empty</title>', '<title>Соберем за вас — Couture Book</title>\n  <meta name="description" content="Соберем фотокнигу из ваших фотографий: выберите коллекцию, рассчитайте стоимость сборки макета и оставьте заявку.">')
  .replace('aria-current="page">empty', 'aria-current="page">Соберем за вас')
  .replace('<h1>empty</h1>', '<h1>Соберем за вас</h1>')
  .replace('<!-- Вставляйте HTML страницы сюда. -->', fragment);
fs.writeFileSync('soberem-za-vas.html', page);
console.log(JSON.stringify({page:'soberem-za-vas.html', fragment:'soberem-za-vas-fragment.html', images:fs.readdirSync(assets).length, bytes:Buffer.byteLength(page)}));

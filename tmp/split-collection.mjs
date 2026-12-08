import fs from 'node:fs/promises';
import postcss from 'postcss';
const css = postcss.parse(await fs.readFile('tmp/status/original-collection.css', 'utf8'));
const critical = postcss.root(), rest = postcss.root();
function isCritical(rule) {
 const s = rule.selector;
 return s.includes('.cb-collection-hero') && !s.includes('body:has(.cb-collection-hero)')
  || new Set(['.cb-collection-page', '.cb-collection-page *, .cb-collection-page *::before,.cb-collection-page *::after', '.cb-collection-page :is(h1,h2,h3)', '.cb-collection-page h1,.cb-collection-page h2', '.cb-collection-page em', '.cb-collection-page p', '.cb-collection-page a', '.cb-collection-page a:hover', '.cb-collection-page :is(a,button,input,summary):focus-visible', '.cb-collection-page img', '.cb-collection-page .cb-collection-kicker']).has(s)
  || s.includes('.cb-collection-mobile-copy') || s.includes('.cb-collection-desktop-copy')
  || s.includes('container-breadcrumb') || s.includes('.container.content-html-source')
  || s.startsWith('.content-html-source >');
}
function split(nodes, a, b) {
 for (const node of nodes) {
  if (node.type === 'comment') continue;
  if (node.type === 'atrule' && node.nodes) {
   const ca = node.clone({nodes: []}), cb = node.clone({nodes: []});
   split(node.nodes, ca, cb);
   if (ca.nodes.length) a.append(ca);
   if (cb.nodes.length) b.append(cb);
  } else (node.type === 'rule' && isCritical(node) ? a : b).append(node.clone());
 }
}
split(css.nodes, critical, rest);
await fs.writeFile('collection.css', rest.toString().trim() + '\n');
let html = await fs.readFile('pages/collections/status.html', 'utf8');
html = html.replace(/<style data-collection-critical>[\s\S]*?<\/style>\s*<link rel="stylesheet" href="collection.min.css">/, '<style data-collection-critical>\n' + critical.toString().trim() + '\n\t\t\t</style>\n\t\t\t<link rel="stylesheet" href="collection.min.css">');
await fs.writeFile('pages/collections/status.html', html);

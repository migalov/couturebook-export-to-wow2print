const fs=require('node:fs');const file='fotoknigi.js';let s=fs.readFileSync(file,'utf8');const start=s.indexOf('\t\t// Native server rendering');const end=s.indexOf('\n\t}',start);if(start<0||end<0)throw Error('Missing history section');s=s.slice(0,start)+`\t\tfunction restoreQuery() {
\t\t\tif (!window.jQuery) return;
\t\t\tconst tags = new URLSearchParams(location.search).get('tags') || '';
\t\t\tconst active = new Set(tags.split(';').filter(Boolean));
\t\t\tinputs.forEach(input => { const on = active.has(input.dataset.tag); input.checked = on; input.classList.toggle('active', on); });
\t\t\tsync();
\t\t\tjQuery.ajax({url: location.href, data: {tags}, success: html => jQuery(catalog).html(html)});
\t\t}
\t\tif (location.protocol === 'file:' && new URLSearchParams(location.search).has('tags')) restoreQuery();
\t\twindow.addEventListener('popstate', restoreQuery);`+s.slice(end);fs.writeFileSync(file,s);

const fs = require('node:fs');
const path = require('node:path');
(async () => {
 const {contentRange} = await import('../../build.mjs');
 const raw=fs.readFileSync('output/test-widget-import/original.html','utf8');
 const range=contentRange(raw);
 let html=raw.slice(range.start,range.end);
 const urls=[...new Set([...html.matchAll(/https:\/\/static0\.wow2print\.com\/[^\s"'<>]+/g)].map(m=>m[0]))];
 urls.push('https://static0.wow2print.com/storage/1619/widget/assets/widget-css-17749a550dbaa701a29b4bcd691c8d5c.css');
 const assets=[];
 for(const url of urls) {
  const local='test-widget-assets/'+path.basename(new URL(url).pathname);
  if(!fs.existsSync(local)) {
   const response=await fetch(url); if(!response.ok)throw Error(url+': '+response.status);
   fs.writeFileSync(local,Buffer.from(await response.arrayBuffer()));
  }
  html=html.split(url).join(local); assets.push({url,local});
 }
 html=html.replace(/href="\/(?!\/)([^"]*)"/g,'href="https://couturebook.ru/$1"');
 html=html.replace(/(<div class="content-html-source">)/,'$1\n<link rel="stylesheet" href="test-widget-assets/widget-css-17749a550dbaa701a29b4bcd691c8d5c.css">\n');
 fs.writeFileSync('output/test-widget-import/before-format.html',html);
 // Indent block markup while preserving inline runs, attribute values and raw CSS/JS.
 const compact=require('../compact-html-tags.cjs');
 html=compact(html).replace(/<\/img\s*>/gi,'');
 const tokens=html.match(/<!--[\s\S]*?-->|<(script|style|pre|textarea)\b(?:"[^"]*"|'[^']*'|[^'">])*>[\s\S]*?<\/\1\s*>|<(?:"[^"]*"|'[^']*'|[^'">])*>|[^<]+/gi);
 const blocks=new Set('div section header footer main nav ul ol li h1 h2 h3 h4 p style script link'.split(' '));
 const voids=new Set('img br hr input meta link source wbr area base embed param track col'.split(' '));
 let depth=0, lines=[],line='';
 const flush=()=>{if(line.trim())lines.push('\t'.repeat(Math.max(0,depth))+line.trim());line='';};
 for(const token of tokens){
  const match=token.match(/^<(\/)?([a-z][\w-]*)\b/i);
  if(!match){line+=token.replace(/[\t\r\n ]+/g,' ');continue;}
  const [,closing,nameRaw]=match,name=nameRaw.toLowerCase();
  if(blocks.has(name)){
   flush(); if(closing)depth--;
   if(['style','script','pre','textarea'].includes(name)&&token.includes('</')) {
    const normalized=token.split(/\r?\n/).map((s,i)=>i?'\t'.repeat(Math.max(0,depth))+s.trimStart():s).join('\n');
    lines.push('\t'.repeat(Math.max(0,depth))+normalized);
   }else{lines.push('\t'.repeat(Math.max(0,depth))+token);if(!closing&&!voids.has(name))depth++;}
  }else line+=token;
 }
 flush();html=lines.join('\n')+'\n';
 html=html.replace(/<img\b[^>]*\bdata-src="([^"]*)"[^>]*>/g,(tag,src)=>/\ssrc=/.test(tag)?tag:tag.replace(/>$/,' src="'+src+'">'));
 html=html.replace(/\n<\/div>\s*$/,'\n\t<script defer src="test-widget.js"></script>\n</div>\n');
 fs.writeFileSync('pages/test-widget.html',html);
 const {execFileSync}=require('node:child_process');
 for(const extra of ['--yo-to-e','','--dashes'])execFileSync(process.execPath,['output/apply-nbsp.cjs','--file=pages/test-widget.html','--page=test-widget.html',...extra?[extra]:[]],{stdio:'inherit'});
 const settings=JSON.parse(fs.readFileSync('pages.json','utf8'));
 settings['test-widget.html']={title:'test‑widget',heading:'test‑widget'};
 fs.writeFileSync('pages.json',JSON.stringify(settings,null,2)+'\n');
 fs.writeFileSync('output/test-widget-import/manifest.json',JSON.stringify({source:'https://couturebook.ru/test-widget',captured:'2026-12-04',assets},null,2)+'\n');
 console.log(JSON.stringify({assets:assets.length,bytes:html.length}));
})().catch(e=>{console.error(e);process.exitCode=1;});

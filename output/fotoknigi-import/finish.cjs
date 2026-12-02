const fs=require('node:fs');
(async()=>{
const prettier=require('C:/Users/m.muniagiseni/AppData/Local/npm-cache/_npx/360157ef5dc9b5fb/node_modules/prettier');
let widget=fs.readFileSync('output/fotoknigi-import/widget.css','utf8').replace(/font-family:"TT Livret Display",Georgia,serif !important/,'font-family:var(--font-unique) !important').replace('.container.content-html-source .cb-service-team','.container.fotoknigi-editorial .cb-service-team');
fs.writeFileSync('fotoknigi-assets/service-team.css',await prettier.format(widget,{parser:'css',useTabs:true}));
const p='fotoknigi-assets/couturebook.ru/css/catalog-banner.css';fs.writeFileSync(p,fs.readFileSync(p,'utf8').replace(/font-family: Inter, sans-serif;(?=\s*font-size:[^}]*font-weight: 300)/,'font-family: var(--font-unique);'));
const cssPath='fotoknigi-assets/couturebook.ru/css/catalog-page.css';let css=fs.readFileSync(cssPath,'utf8');for(const m of css.matchAll(/url\("(https:[^"]+)"\)/g)){const u=new URL(m[1]);const target='fotoknigi-assets/'+u.hostname+u.pathname;fs.mkdirSync(require('node:path').dirname(target),{recursive:true});const r=await fetch(u);if(!r.ok)throw Error('Asset fetch failed');fs.writeFileSync(target,Buffer.from(await r.arrayBuffer()));css=css.replace(m[1],'../../'+u.hostname+u.pathname);}fs.writeFileSync(cssPath,css);
const source='pages/fotoknigi.html';fs.writeFileSync(source,fs.readFileSync(source,'utf8').replace('\t<link rel="stylesheet" href="fotoknigi.css">','\t<link rel="stylesheet" href="fotoknigi.css">\n\t<link rel="stylesheet" href="fotoknigi-assets/service-team.css">'));
})().catch(e=>{console.error(e);process.exitCode=1});

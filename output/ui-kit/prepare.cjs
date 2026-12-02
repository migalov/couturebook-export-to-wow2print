const fs = require('node:fs');
const {execFileSync} = require('node:child_process');
const assert = require('node:assert/strict');
const prettier = require('C:/Users/m.muniagiseni/AppData/Local/npm-cache/_npx/360157ef5dc9b5fb/node_modules/prettier');
const compact = require('../compact-html-tags.cjs');
const {chromium} = require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 execFileSync(process.execPath,['output/ui-kit/build.cjs'],{stdio:'inherit'});
 const source='pages/ui-kit.html';
 const before=fs.readFileSync(source,'utf8');
 const after=compact(await prettier.format(before,{parser:'html',useTabs:true,tabWidth:2,printWidth:120,htmlWhitespaceSensitivity:'css',embeddedLanguageFormatting:'off'}));
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try {
  const page=await browser.newPage();
  // Separate attribute/text check below tolerates only indentation whitespace.
  const validation=await page.evaluate(({before,after})=>{
   const parse=s=>new DOMParser().parseFromString(s,'text/html'); const a=parse(before),b=parse(after);
   const norm=s=>s.replace(/[ \t\r\n]+/g,' ').trim();
   const inspect=d=>[...d.querySelectorAll('*')].map(el=>({tag:el.tagName,attrs:[...el.attributes].map(x=>[x.name,x.value]).sort(),text:el.tagName==='PRE'?el.textContent:norm([...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join(''))}));
   const aa=inspect(a),bb=inspect(b);return {same:JSON.stringify(aa)===JSON.stringify(bb),differences:aa.flatMap((x,i)=>JSON.stringify(x)!==JSON.stringify(bb[i])?[{a:x,b:bb[i]}]:[]).slice(0,2)};
  },{before,after});
  assert(validation.same,JSON.stringify(validation.differences));
  fs.writeFileSync(source,after);
 } finally {await browser.close();}
 for(const mode of [[],['--dashes'],['--yo-to-e']]) execFileSync(process.execPath,['output/apply-nbsp.cjs',...mode,'--file=pages/ui-kit.html','--file=ui-kit.js','--file=pages.json','--page=ui-kit.html'],{stdio:'inherit'});
 execFileSync(process.execPath,['build.mjs','ui-kit.html'],{stdio:'inherit'});
 for(const mode of [[],['--dashes'],['--yo-to-e']]) execFileSync(process.execPath,['output/apply-nbsp.cjs','--check',...mode,'--file=ui-kit.html'],{stdio:'inherit'});
 // The generated shell is checked but must remain identical to builder output.
 execFileSync(process.execPath,['build.mjs','ui-kit.html'],{stdio:'inherit'});
 console.log('Formatted source: DOM/attributes/content preserved.');
})().catch(e=>{console.error(e);process.exitCode=1;});

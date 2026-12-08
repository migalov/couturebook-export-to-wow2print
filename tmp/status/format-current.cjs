const fs=require('node:fs');const assert=require('node:assert/strict');const{execFileSync}=require('node:child_process');
const prettier=require('./format-tools/node_modules/prettier');const compact=require('../../output/compact-html-tags.cjs');const{chromium}=require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const file='pages/status.html';const before=fs.readFileSync(file,'utf8');const start='<!-- END HEAD SECTION -->',end='<!-- BEGIN FOOT SECTION -->';const middle=before.split(start)[1].split(end)[0];
 const placeholder='\n</div>\n</div>\n<!-- STATUS_NATIVE_MIDDLE -->\n<div class="container content-html-source">\n<div style="margin-top: 15px">\n';
 const editable=before.slice(0,before.indexOf(start)+start.length)+placeholder+before.slice(before.indexOf(end));
 let after=await prettier.format(editable,{parser:'html',useTabs:true,tabWidth:2,printWidth:120,htmlWhitespaceSensitivity:'css',endOfLine:'lf',embeddedLanguageFormatting:'off'});
 // Raw CSS and JavaScript are not HTML indentation. Preserve their exact contents.
 const raw=[...before.matchAll(/<(script|style)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map(m=>m[2]);
 const nativeRaw=[...middle.matchAll(/<(script|style)\b[^>]*>([\s\S]*?)<\/\1>/gi)].length;
 const headCount=[...before.slice(0,before.indexOf(start)).matchAll(/<(script|style)\b[^>]*>([\s\S]*?)<\/\1>/gi)].length;
 const editableRaw=raw.slice(0,headCount).concat(raw.slice(headCount+nativeRaw));let i=0;
 after=after.replace(/(<(script|style)\b[^>]*>)([\s\S]*?)(<\/\2>)/gi,(_,open,tag,body,close)=>open+editableRaw[i++]+close);assert.equal(i,editableRaw.length);
 after=compact(after);
 after=after.slice(0,after.indexOf(start)+start.length)+middle+after.slice(after.indexOf(end));
 fs.writeFileSync('tmp/status/before-final-format.html',before);fs.writeFileSync('tmp/status/after-final-format.html',after);
 const browser=await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});try{
 const page=await browser.newPage();const report=await page.evaluate(({before,after})=>{const inspect=s=>[...new DOMParser().parseFromString(s,'text/html').querySelectorAll('*')].map(e=>({tag:e.tagName,attrs:[...e.attributes].map(a=>[a.name,a.value]),text:e.matches('script,style')?e.textContent:[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.replace(/[ \t\r\n]+/g,' ').trim()).filter(Boolean).join(' ')}));const a=inspect(before),b=inspect(after);return{same:JSON.stringify(a)===JSON.stringify(b),elements:a.length,differences:a.flatMap((x,i)=>JSON.stringify(x)!==JSON.stringify(b[i])?[{before:x,after:b[i]}]:[]).slice(0,3)}} ,{before,after});assert(report.same,JSON.stringify(report.differences));
 assert.equal(after.split(start)[1].split(end)[0],middle);fs.writeFileSync(file,after);fs.writeFileSync('output/status-import/format-verification.json',JSON.stringify({DOMUnchanged:true,attributesAndTextUnchanged:true,immutableMiddleUnchanged:true,elements:report.elements},null,2));console.log('DOM, attributes, text, raw CSS/JS and immutable middle preserved.');
 }finally{await browser.close()}
})();

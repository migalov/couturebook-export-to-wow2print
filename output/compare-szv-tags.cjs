const fs=require('node:fs');
const assert=require('node:assert/strict');
const {chromium}=require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const after=fs.readFileSync('soberem-za-vas.html','utf8');
 let before=after.replace(/          \/\* Named site faces preserve emphasis without browser bold defaults\. \*\/\r?\n          \.cb-szv \.text-accent \{[\s\S]*?          \}\r?\n/,'');
 before=before.replace(/<style\b[^>]*>[\s\S]*?<\/style>/g,s=>s.replaceAll('span:where(:not(.text-accent))','span').replaceAll('.text-accent','b'));
 before=before.replace(/<span class="text-accent(?: ([^"]+))?"([^>]*)>/g,(_,classes,attrs)=>'<b'+(classes?' class="'+classes+'"':'')+attrs+'>');
 // Replace closing tags using an HTML stack, keeping existing spans intact, including script strings.
 before=before.replace(/b.innerHTML = "<span class='text-accent'>"([^\n]+)/g,(_,rest)=>'b.innerHTML = "<b>"'+rest.replace('"</span><small>"','"</b><small>"'));
 // Recover the closing tags for each converted opening tag without touching scripts/styles.
 before=before.replace(/(<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>)|(<\/?(?:span|b)\b[^>]*>)/g,(()=>{const stack=[];return (all,raw,tag)=>{if(raw)return raw; if(/^<(span|b)\b/.test(tag)){stack.push(tag.startsWith('<b')?'b':'span');return tag;} const name=stack.pop();return name==='b'?tag.replace(/span/,'b'):tag;};})());
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try {
  for(const width of [1920,768,390,320]) {
   const values=[];
   for(const html of [before,after]) {
    const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
    await page.route(/^https?:/,r=>r.abort());
    await page.route('**/soberem-za-vas.html',r=>r.fulfill({contentType:'text/html',body:html}));
    await page.goto('file:///C:/Projects/refactoring/couturebook/soberem-za-vas.html');
    await page.evaluate(async()=>{await document.fonts.ready; document.querySelectorAll('.cb-szv details').forEach(n=>n.open=true);});
    await page.waitForTimeout(350);
    values.push(await page.evaluate(()=>[...document.querySelectorAll('.cb-szv b, .cb-szv .text-accent')].map(n=>{const s=getComputedStyle(n),r=n.getBoundingClientRect();return {text:n.textContent,font:s.fontFamily,size:s.fontSize,line:s.lineHeight,color:s.color,display:s.display,margin:s.margin,x:r.x,y:r.y,width:r.width,height:r.height};})));
    await page.close();
   }
   assert.deepEqual(values[1],values[0], 'Visual geometry and typography '+width);
   console.log(width+': all '+values[0].length+' elements retain geometry, site font, size, line height, color and margins');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

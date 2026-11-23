const fs = require('fs');
const http = require('http');
const { chromium } = require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async () => {
 const server = http.createServer((req,res) => res.end(`<html><body><div id="host"><script>window.addEventListener('b24:form:init',e=>window.testForm=e.detail.object);</script><script data-b24-form="inline/51/cb60ko">(function(w,d,u){var s=d.createElement('script');s.async=true;s.src=u;d.head.appendChild(s)})(window,document,'https://cdn-ru.bitrix24.ru/b35515002/crm/form/loader_51.js');</script></div></body></html>`)).listen(18767,'127.0.0.1');
 const browser = await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--ignore-certificate-errors']});
 try {
  const page = await browser.newPage({ignoreHTTPSErrors:true});
  page.on('pageerror',e=>console.log(e.message));
  page.on('requestfailed',r=>console.log('FAILED',r.url(),r.failure()));
  await page.goto('http://127.0.0.1:18767');
  await page.waitForSelector('.b24-form-field',{timeout:15000,state:'attached'}).catch(e=>console.log(e.message));
  fs.writeFileSync('output/soberem-za-vas/b24-dom.html',await page.content());
  console.dir(await page.evaluate(()=>({fields:window.testForm?.getFields().map(f=>({id:f.id,keys:Object.keys(f),proto:Object.getOwnPropertyNames(Object.getPrototypeOf(f))})),setValues:String(window.testForm.setValues),getFields:String(window.testForm.getFields),identification:window.testForm.identification, id:window.testForm.getId(), formKeys:Object.keys(window.testForm||{}),formProto:Object.getOwnPropertyNames(Object.getPrototypeOf(window.testForm||{}))})),{depth:6});
 } finally {await browser.close();server.close();}
})();





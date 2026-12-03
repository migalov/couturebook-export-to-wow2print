const fs = require('node:fs');
const assert = require('node:assert/strict');
const {chromium,devices} = require('C:/Users/user/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fix = fs.readFileSync('output/cookie-consent/head-cookie-consent.html','utf8');
(async () => {
	const browser = await chromium.launch({executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',headless:true});
	const report=[];
	try {
		for(const test of [
			{name:'baseline-mobile',mobile:true,accepted:true,fixed:false},
			{name:'accepted-mobile',mobile:true,accepted:true,fixed:true},
			{name:'accepted-desktop',mobile:false,accepted:true,fixed:true},
			{name:'fresh-mobile',mobile:true,accepted:false,fixed:true},
			{name:'blocked-cookies',mobile:true,accepted:false,fixed:true,blocked:true}
		]){
			const context=await browser.newContext(test.mobile?{...devices['iPhone 13']}:{viewport:{width:1440,height:1000}});
			if(test.accepted) await context.addCookies([{name:'agreeCookie',value:'1',domain:'couturebook.ru',path:'/',secure:true,expires:Date.now()/1000+1296000}]);
			await context.addInitScript(({blocked})=>{
				if(blocked)Object.defineProperty(document,'cookie',{get(){throw new Error('Blocked');},set(){throw new Error('Blocked');}});
				window.cookieFrames=[];
				function sample(){
					const banner=document.querySelector('.cookie-container');
					if(banner){const style=getComputedStyle(banner);window.cookieFrames.push({display:style.display,visibility:style.visibility,hidden:banner.hidden});}
					requestAnimationFrame(sample);
				}requestAnimationFrame(sample);
			},{blocked:!!test.blocked});
			const page=await context.newPage();page.setDefaultTimeout(15000);
			await page.route('**/*',async route=>{
				const request=route.request(),url=new URL(request.url());
				if(url.pathname==='/cb-cookie-test-delay.js'){
					await new Promise(resolve=>setTimeout(resolve,700));
					return route.fulfill({contentType:'text/javascript',body:'window.cookieDelayComplete=true;'});
				}
				if(request.isNavigationRequest()&&url.hostname==='couturebook.ru'){
					const response=await route.fetch();let html=await response.text();
					if(test.fixed)html=html.replace(/<head\b[^>]*>/i,open=>open+'\n'+fix);
					html=html.replace(/<\/body>/i,'<script src="/cb-cookie-test-delay.js"></script></body>');
					return route.fulfill({response,body:html});
				}
				if(['couturebook.ru','static0.wow2print.com','code.jquery.com'].includes(url.hostname))return route.continue();
				return route.abort();
			});
			await page.goto('https://couturebook.ru/fotoknigi',{waitUntil:'domcontentloaded'});
			await page.waitForTimeout(100);
			const frames=await page.evaluate(()=>window.cookieFrames);
			const visible=frames.filter(frame=>frame.display!=='none'&&frame.visibility!=='hidden'&&!frame.hidden).length;
			if(test.accepted&&test.fixed)assert.equal(visible,0,test.name+' must never paint banner');
			if(test.accepted&&!test.fixed)assert(visible>0,'Baseline must reproduce flash');
			if(!test.accepted){
				assert(visible>0,'New visitor must see banner');
				await page.locator('.cookie-container .agree-button').evaluate(button=>button.click());
				assert.equal(await page.evaluate(()=>document.documentElement.getAttribute('data-cb-cookie-consent')),'accepted');
				if(!test.blocked){
					const cookie=(await context.cookies()).find(cookie=>cookie.name==='agreeCookie');
					assert.equal(cookie.value,'1');assert(cookie.expires>Date.now()/1000+1295000);
					await page.reload({waitUntil:'domcontentloaded'});
					assert.equal(await page.evaluate(()=>window.cookieFrames.some(frame=>frame.display!=='none'&&frame.visibility!=='hidden'&&!frame.hidden)),false);
					await context.clearCookies();
					await page.reload({waitUntil:'domcontentloaded'});
					assert.equal(await page.evaluate(()=>document.documentElement.getAttribute('data-cb-cookie-consent')),'required');
				}
			}
			report.push({name:test.name,sampledFrames:frames.length,visibleFrames:visible,pass:true});
			console.log(JSON.stringify(report.at(-1)));
			await context.close();
		}
		fs.writeFileSync('output/cookie-consent/verification.json',JSON.stringify(report,null,2));
	}finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});

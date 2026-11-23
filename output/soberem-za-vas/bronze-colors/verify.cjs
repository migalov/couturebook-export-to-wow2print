const fs=require('fs');
const {chromium}=require('C:/Users/m.muniagiseni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--ignore-certificate-errors']});
 try {
  const page=await browser.newPage({ignoreHTTPSErrors:true});
  await page.goto('file:///'+process.cwd().replaceAll('\\','/')+'/soberem-za-vas.html',{waitUntil:'domcontentloaded'});
  await page.waitForSelector('#ceny .tab');
  const reports=[];
  for(const width of [1920,390]){
   await page.setViewportSize({width,height:1000});
   reports.push(await page.evaluate(()=>{
    const css=(s,p='color',pseudo=null)=>getComputedStyle(document.querySelector(s),pseudo)[p];
    const dark='rgb(152, 130, 95)',bronze='rgb(171, 147, 113)';
    const text=['.hero .over','#ceny .over','.step .when','.gift-ban .over','.rv-st','.side-steps li span:not(.text-accent)'];
    const blocks=['.hero .btn.red','.gift-ban .btn','#c-go','.box.yes','.team>div'];
    const values={width:innerWidth,overflow:document.documentElement.scrollWidth>innerWidth,text:text.map(s=>[s,css(s)]),blocks:blocks.map(s=>[s,css(s,'backgroundColor')]),stepNumber:css('.step','color','::before'),teamLabel:css('.team .over')};
    if(values.text.some(x=>x[1]!==dark)||values.blocks.some(x=>x[1]!==bronze)||values.stepNumber!==dark)throw Error(JSON.stringify(values));
    return values;
   }));
   await page.screenshot({path:'output/soberem-za-vas/bronze-colors/'+width+'.png',fullPage:true});
  }
  fs.writeFileSync('output/soberem-za-vas/bronze-colors/checks.json',JSON.stringify(reports,null,2));
  console.log(JSON.stringify(reports,null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});

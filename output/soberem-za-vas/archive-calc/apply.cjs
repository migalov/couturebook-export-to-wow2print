const fs=require('fs'),vm=require('vm');const file='pages/soberem-za-vas.html',dir='output/soberem-za-vas/archive-calc/';let html=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');const archive=fs.readFileSync(dir+'reference.html','utf8');
const section=archive.match(/<section\b[^>]*aria-labelledby="h-calc"[\s\S]*?<\/section>/)[0];html=html.replace(/<section\b[^>]*aria-labelledby="h-calc"[\s\S]*?<\/section>/,section);
// Remove the earlier row equalization: the archive's natural layout is canonical.
html=html.replace(/      \/\* Keep the gallery filled[\s\S]*?(?=      \.cb-szv \.tab \{)/,'');
html=html.replace(/            \/\/ Measure each tariff[\s\S]*?(?=            tabs.addEventListener)/,'');
const C=vm.runInNewContext(archive.match(/var C = (\[[\s\S]*?\n  \]);/)[1]);const urls=JSON.parse(fs.readFileSync('output/soberem-za-vas/book-images/mapping.json','utf8'));C.forEach(c=>c.imgs=urls[c.id]);html=html.replace(/var C = \[[\s\S]*?\n            \];/,'var C = '+JSON.stringify(C,null,14)+';');
let css=fs.readFileSync(dir+'scoped.css','utf8');
// Reuse the archive's embedded display fonts and bundle Inter locally.
let i=0;css=css.replace(/url\("?data:font\/woff;base64,([A-Za-z0-9+/=]+)"?\)/g,(_,data)=>{const name='calc-archive-livret-'+(++i)+'.woff';fs.writeFileSync('soberem-za-vas-assets/'+name,Buffer.from(data,'base64'));return 'url("soberem-za-vas-assets/'+name+'")'});
css=css.replaceAll('"Inter"','"CB Calc Archive Inter"');
const reset=`\n/* Calculator appearance from the supplied archive; scoped to this section. */
.cb-szv #ceny, .cb-szv #ceny :where(*), .cb-szv #ceny :where(*)::before, .cb-szv #ceny :where(*)::after { all:revert; }
@font-face { font-family:"CB Calc Archive Inter"; font-weight:400; font-style:normal; font-display:swap; src:url("couturebook-assets/Inter-Regular.ttf") format("truetype"); }
@font-face { font-family:"CB Calc Archive Inter"; font-weight:500; font-style:normal; font-display:swap; src:url("couturebook-assets/Inter-Medium.ttf") format("truetype"); }
`;
// The standalone archive retains the browser's 8px body margin.
css=reset+css+'\n.cb-szv #ceny { margin-inline:8px; }\n';
html=html.replace('</style>',css+'</style>');
const before=fs.readFileSync(dir+'before.html','utf8').replace(/\r\n/g,'\n');const form=s=>s.match(/<div class="form-card" id="form-card">[\s\S]*?<select id="f-plan"[\s\S]*?<\/select>/)[0];const handlers=s=>s.slice(s.indexOf('            $("c-go").onclick'),s.indexOf('// нижняя панель'));if(form(before)!==form(html)||handlers(before)!==handlers(html))throw Error('Bitrix integration changed');fs.writeFileSync(file,html);fs.writeFileSync(dir+'applied.css',css);console.log('Archive section, content and scoped CSS restored; remote images and Bitrix handlers preserved.');

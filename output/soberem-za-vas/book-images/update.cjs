const fs=require('fs');
const urls=JSON.parse(fs.readFileSync('output/soberem-za-vas/book-images/urls.json','utf8'));
const path='pages/soberem-za-vas.html';let html=fs.readFileSync(path,'utf8');
const old=[['supplied-1.jpg','supplied-4.jpg'],['supplied-2.jpg'],['supplied-3.jpg'],['supplied-5.jpg']];
const groups=[[11,9,10,12],[6],[8],[7,3,1,4,5]];
for(let i=0;i<old.length;i++){
 const before='imgs: ['+old[i].map(n=>JSON.stringify('soberem-za-vas-assets/'+n)).join(', ')+']';
 const after='imgs: [\n'+groups[i].map(n=>'                  '+JSON.stringify(urls[n-1])).join(',\n')+',\n                ]';
 if(html.split(before).length!==2)throw Error('Expected one '+before);
 html=html.replace(before,after);
}
fs.writeFileSync(path,html);
fs.writeFileSync('output/soberem-za-vas/book-images/mapping.json',JSON.stringify(Object.fromEntries(['light','premium','heritage','pages'].map((key,i)=>[key,groups[i].map(n=>urls[n-1])])),null,2));
console.log('Updated four gallery image lists');

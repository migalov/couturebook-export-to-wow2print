const fs=require('node:fs');
const inventory=JSON.parse(fs.readFileSync('output/calculator-image-sources.json','utf8'));
const groups={light:inventory[0].cards.slice(0,5),premium:inventory[1].cards.slice(0,5),heritage:inventory[2].cards.slice(0,5),pages:[...inventory[3].cards.filter(c=>c.href.includes('cbk-classic')).slice(0,3),...inventory[3].cards.filter(c=>c.href.includes('cbk-mini')).slice(0,2)]};
const file='pages/soberem-za-vas.html';
let source=fs.readFileSync(file,'utf8');
for(const [id,cards] of Object.entries(groups)){
 if(cards.length!==5)throw Error('Expected five images: '+id);
 const re=new RegExp('("id": "'+id+'"[\\s\\S]*?"imgs": )\\[[\\s\\S]*?\\]');
 if(!re.test(source))throw Error('Missing group '+id);
 source=source.replace(re,(_,prefix)=>prefix+JSON.stringify(cards.map(c=>c.src),null,10));
}
fs.writeFileSync(file,source);
fs.writeFileSync('output/calculator-selected-images.json',JSON.stringify(groups,null,2));
console.log('Updated image URLs: '+Object.keys(groups).join(', '));

const fs=require('fs');const p='output/header/build.cjs';let s=fs.readFileSync(p,'utf8');s=s.replace(/ viewBox=\\?"0 0 126 73\\?"(?= width=)/g,'');fs.writeFileSync(p,s);

const fs=require('fs');let s=fs.readFileSync('empty.html','utf8');s=s.replace(/^\t*<link rel="stylesheet" href="couturebook-assets\/site-fonts.css"\s*\/>\n/m,'');fs.writeFileSync('empty.html',s);

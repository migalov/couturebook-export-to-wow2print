import fitz
from pathlib import Path
out=Path('tmp/pdfs/collections'); out.mkdir(parents=True,exist_ok=True)
for p in Path('G:/Downloads').glob('*.pdf'):
 if any(n in p.name for n in ['PREMIUM','CLASSIC','HERITAGE','MINIMALISM','LIGHT','_RED']):
  d=fitz.open(p)
  key=next((k.lower() for k in ['PREMIUM','CLASSIC','HERITAGE','MINIMALISM','LIGHT'] if k in p.name),'photocards')
  print(key,len(d),[(round(x.rect.width),round(x.rect.height)) for x in d])
  (out/(key+'.txt')).write_text('\n'.join(x.get_text() for x in d),encoding='utf-8')
  for i,page in enumerate(d):
   page.get_pixmap(matrix=fitz.Matrix(900/page.rect.width,900/page.rect.width)).save(str(out/(key+f'-{i}.png')))

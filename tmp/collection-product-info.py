import pymupdf as fitz
from pathlib import Path
import sys
sys.stdout.reconfigure(encoding='utf-8')
for p in Path('G:/Downloads').glob('*.pdf'):
 if not any(n in p.name for n in ['PREMIUM','CLASSIC','HERITAGE','MINIMALISM','LIGHT','_RED']):continue
 key=next((k.lower() for k in ['PREMIUM','CLASSIC','HERITAGE','MINIMALISM','LIGHT'] if k in p.name),'photocards')
 page=fitz.open(p)[0]
 print('\n'+key)
 for i,img in enumerate(page.get_image_info(xrefs=True)):
  x0,y0,x1,y1=img['bbox']
  if y0>=2600:print(i,img['xref'],tuple(round(n) for n in img['bbox']))

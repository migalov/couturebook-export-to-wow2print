from pypdf import PdfReader
from PIL import Image
from pathlib import Path
text=PdfReader(r'C:/Users/m.muniagiseni/Downloads/Main.pdf').pages[0].extract_text()
Path('tmp/pdfs/catalog-reference.txt').write_text(text,encoding='utf-8')
im=Image.open('tmp/pdfs/catalog-full-1.png')
for i,(y,h) in enumerate([(0,1600),(1600,1800),(3400,1800),(5200,2079)]):
 im.crop((0,y,1440,y+h)).save(f'tmp/pdfs/reference-detail-{i}.png')
print(text[:10000].encode('ascii','backslashreplace').decode())

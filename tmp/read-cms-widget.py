from pathlib import Path
from bs4 import BeautifulSoup
s=BeautifulSoup(Path('output/collections-import/snapshots/photocards.html').read_text('utf-8'),'html.parser')
w=s.select_one('.widget-products-408')
for p in w.parents:
 if p.get('data-hash'): print(p.name,p.attrs)
print(str(w.parent)[:450])
for a in s.select('.content-html-source')[0].select('[data-hash]'):print(a.attrs)

from pathlib import Path
from bs4 import BeautifulSoup
s=BeautifulSoup(Path('output/collections-import/snapshots/premium.html').read_text('utf-8'),'html.parser')
h=s.h1;print(str(h.parent)[:700]);print(h.attrs)

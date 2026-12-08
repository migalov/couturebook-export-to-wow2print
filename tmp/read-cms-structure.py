from pathlib import Path
from bs4 import BeautifulSoup
import sys
sys.stdout.reconfigure(encoding='utf-8')
for key in ['premium','photocards']:
 soup=BeautifulSoup(Path(f'output/collections-import/snapshots/{key}.html').read_text('utf-8'),'html.parser')
 print('\n',key)
 for w in soup.select('.widget-products'):
  print('WIDGET',w.get('class'))
  print('PARENTS',[(p.name,p.get('class')) for p in list(w.parents)[:5]])
  print('BEFORE',str(w.previous_sibling)[-300:])
 for e in soup.select('.content-html-source'):
  print('CONTENT',len(str(e)),e.get_text(' ',strip=True)[:110])
 print('HEADINGS',[(e.name,e.get_text(' ',strip=True)[:70]) for e in soup.select('h1,h2')])

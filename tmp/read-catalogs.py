from pathlib import Path
from bs4 import BeautifulSoup
import json
cfg=json.loads(Path('fotoknigi-collections.json').read_text('utf-8'))
for key,tag in [('premium','premium-premium'),('classic','klassika-classic'),('heritage','nasledie-heritage'),('minimalism','minimalizm-minimalism'),('light','legkaya-light')]:
 s=BeautifulSoup(Path(f'output/fotoknigi-filter-update/ajax-2026-12-03-{tag}.html').read_text('utf-8'),'html.parser')
 print('\n'+key)
 for c in s.select('.category-block'):
  a=c.select_one('.category-title'); p=c.select_one('.price'); im=c.select_one('img')
  print(a.get('href'),a.get_text(' ',strip=True),p.get_text(' ',strip=True) if p else '', cfg['products'].get(a.get('href'),{}).get('shortTitle',''))

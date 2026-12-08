import urllib.request
from pathlib import Path
url='https://couturebook.ru/photocards'
s=urllib.request.urlopen(url,timeout=30).read().decode('utf-8')
Path('tmp/pdfs/collections/photocards-live.html').write_text(s,encoding='utf-8')
from bs4 import BeautifulSoup
soup=BeautifulSoup(s,'html.parser')
import sys
sys.stdout.reconfigure(encoding='utf-8')
for a in soup.select('a[href]'):
 if '/produkciya/' in a['href']:print(a['href'],a.get_text(' ',strip=True)[:110])

from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import urllib.request
ROUTES={'premium':'premium-collection','classic':'kollekciya-klassika','heritage':'heritage-collection','minimalism':'kollekciya-minimalizm','light':'kollekciya-light','photocards':'photocards'}
out=Path('tmp/collections-seo-originals');out.mkdir(parents=True,exist_ok=True)
def read(item):
 key,route=item
 request=urllib.request.Request('https://couturebook.ru/'+route,headers={'User-Agent':'Mozilla/5.0'})
 text=urllib.request.urlopen(request,timeout=30).read().decode('utf-8')
 assert 'cb-seo-wrap' in text,key+' missing SEO'
 (out/(key+'.html')).write_text(text,encoding='utf-8')
 return key+': fetched original SEO source'
for result in ThreadPoolExecutor(6).map(read,ROUTES.items()):print(result)

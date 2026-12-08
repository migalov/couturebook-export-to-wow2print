from pathlib import Path
import urllib.request, json, concurrent.futures
from bs4 import BeautifulSoup
routes={'premium':'premium-collection','classic':'kollekciya-klassika','heritage':'heritage-collection','minimalism':'kollekciya-minimalizm','light':'kollekciya-light','photocards':'photocards'}
out=Path('output/collections-import/snapshots');out.mkdir(parents=True,exist_ok=True)
def read(item):
 key,route=item
 data=urllib.request.urlopen('https://couturebook.ru/'+route,timeout=40).read().decode('utf-8')
 (out/(key+'.html')).write_text(data,encoding='utf-8')
 soup=BeautifulSoup(data,'html.parser')
 return key,{'route':route,'headMarkers':data.count('<!-- BEGIN HEAD SECTION -->'),'footMarkers':data.count('<!-- BEGIN FOOT SECTION -->'),'widgets':[{ 'class':w.get('class'), 'products':[a.get('href') for a in w.select('.category-title')] } for w in soup.select('.widget-products')]}
report=dict(concurrent.futures.ThreadPoolExecutor(6).map(read,routes.items()))
(out/'destinations.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(report,ensure_ascii=True,indent=2))

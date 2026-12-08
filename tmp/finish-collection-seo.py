from pathlib import Path
from bs4 import BeautifulSoup
import re
root=Path(__file__).resolve().parents[1]
routes={'premium':'premium-collection','classic':'kollekciya-klassika','heritage':'heritage-collection','minimalism':'kollekciya-minimalizm','light':'kollekciya-light','photocards':'photocards'}
for key,route in routes.items():
 p=root/f'pages/collections/{route}.html';s=p.read_text('utf-8')
 s=s.replace('<div class="cb-seo-wrap">','<div class="cb-seo-wrap" id="cb-collection-seo-text">')
 i=s.index('<div class="cb-seo">')
 end=s.index('<script defer src="collection.min.js">',i)
 chunk=s[i:end];last=chunk.rfind('</div>');previous=chunk.rfind('</div>',0,last)
 button='<button type="button" class="cb-seo-buttton-spoiler" data-cb-collection-seo aria-controls="cb-collection-seo-text" aria-expanded="false"><span>Читать далее</span><span>Скрыть</span><span class="cb-icon icon-arrow" aria-hidden="true"></span></button>\n'
 if 'data-cb-collection-seo' not in chunk:chunk=chunk[:previous]+button+chunk[previous:]
 s=s[:i]+chunk+s[end:]
 native=BeautifulSoup((root/f'output/collections-import/snapshots/{key}.html').read_text('utf-8'),'html.parser')
 prices={}
 for card in native.select('.category-block'):
  a=card.select_one('.category-title');price=card.select_one('.price')
  if a and price:
   prices[a['href']]=int(float(re.sub(r'[^\d.]','',price.get_text('',strip=True))))
 def update(m):
  card=m[0];href=re.search('href="https://couturebook.ru([^\"]+)"',card)[1]
  if href not in prices:return re.sub(r'<div class="product-min-price-container">[\s\S]*?</div>','',card)
  price=f'{prices[href]:,}'.replace(',',' ')
  return re.sub(r'(<span class="price text-3">)[^<]+',lambda p:p[1]+price,card)
 s=re.sub(r'<article class="widget-products__item category-block">[\s\S]*?</article>',update,s)
 p.write_text(s,encoding='utf-8')
print('Added accessible CMS-compatible SEO controls and synchronized preview prices to destination snapshots.')

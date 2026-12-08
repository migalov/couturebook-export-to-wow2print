from pathlib import Path
from bs4 import BeautifulSoup
import json, re

root=Path(__file__).resolve().parents[1]
routes={'premium':'premium-collection','classic':'kollekciya-klassika','heritage':'heritage-collection','minimalism':'kollekciya-minimalizm','light':'kollekciya-light','photocards':'photocards'}
out=root/'output/collections-import/seo-originals';out.mkdir(parents=True,exist_ok=True)
report={}
for key,route in routes.items():
 original=(root/f'tmp/collections-seo-originals/{key}.html').read_text('utf-8')
 repaired=False
 if '<h2окарточку ' in original:
  # The live opening tag swallowed this entire paragraph as HTML attributes.
  # Restore its paragraph boundary and the truncated word, preserving the rest.
  original=original.replace('<h2окарточку ','<p>Фотокарточку ',1)
  repaired=True
 seo=BeautifulSoup(original,'html.parser').select_one('.cb-seo-wrap')
 assert seo and len(seo.select('.cb-seo-column'))==2,key
 assert all(e.name in ['div','h2','h3','p','ul','ol','li','strong','em','a','br','span'] for e in seo.find_all()),key+' unexpected SEO markup'
 (out/(key+'.html')).write_text(str(seo)+'\n',encoding='utf-8')
 for node in list(seo.find_all(string=True)):
  node.replace_with(str(node).replace('\u0451','е').replace('\u0401','Е'))
 source=root/f'pages/collections/{route}.html'
 html=source.read_text('utf-8')
 start=html.index('<div class="cb-seo-wrap" id="cb-collection-seo-text">')
 start=html.index('>',start)+1
 button=html.index('<button type="button" class="cb-seo-buttton-spoiler"',start)
 end=html.rfind('</div>',start,button)
 assert end>start
 html=html[:start]+'\n'+seo.decode_contents().strip()+'\n'+html[end:]
 source.write_text(html,encoding='utf-8')
 report[key]={'sourceUrl':'https://couturebook.ru/'+route,'route':route,'headings':[e.get_text(' ',strip=True) for e in seo.select('h2,h3')],'paragraphs':len(seo.select('p')),'listItems':len(seo.select('li')),'characters':len(seo.get_text(' ',strip=True)),'repairedMalformedParagraph':repaired}
readme=root/'output/collections-import/README.md'
text=readme.read_text('utf-8')
text=text.replace('SEO‑описания составлены из\u00a0фактов соответствующего макета.','SEO‑тексты полностью перенесены с\u00a0оригинальных страниц сайта: сохранены заголовки, абзацы, списки и\u00a0выделения; применены требования типографики проекта. В\u00a0SEO‑блоке фотокарточек исправлен поврежденный открывающий тег абзаца и\u00a0восстановлено обрезанное слово «Фотокарточку».')
text=text.replace('Эти данные не\u00a0перенесены в\u00a0другие коллекции.','Повторяющиеся данные макетов не\u00a0перенесены в\u00a0другие коллекции.')
readme.write_text(text,encoding='utf-8')
(root/'output/collections-import/seo-transfer.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Transferred all six original SEO blocks, including headings, paragraphs, lists and emphasis.')

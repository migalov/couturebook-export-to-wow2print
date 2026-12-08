from pathlib import Path
import re,json
root=Path(__file__).resolve().parents[1]
routes={'premium':'premium-collection','classic':'kollekciya-klassika','heritage':'heritage-collection','minimalism':'kollekciya-minimalizm','light':'kollekciya-light','photocards':'photocards'}
settings=json.loads((root/'pages.json').read_text('utf-8'))
for key,route in routes.items():
 old=root/f'pages/collections/{key}.html'
 s=old.read_text('utf-8')
 # Alt text describes the collection imagery instead of inheriting Status scenes.
 alts=(['Фотография в паспарту в руках','Фотокарточка в интерьере','Портрет в паспарту','Авторская фотокарточка'] if key=='photocards' else [f'Фотокнига {settings[key+".html"]["heading"]}: личная фотоистория',f'Материалы и оформление коллекции {settings[key+".html"]["heading"]}',f'Фотокнига {settings[key+".html"]["heading"]} в руках',f'Страницы коллекции {settings[key+".html"]["heading"]}'])
 for i,alt in enumerate(alts,1):
  s=re.sub(r'(<img src="collection-assets/'+key+'/gallery-'+str(i)+r'\.webp" alt=")[^"]*',lambda m:m[1]+alt,s)
 if key=='photocards':
  needle='<h2><em>Открытки и\u00a0арт‑открытки</em></h2>'
  start=s.index(needle);end=s.index('</header>',start)
  s=s[:end]+'<p>А комплект арт‑открыток в конверте из дизайнерской бумаги — способ красиво визуализировать ваши любимые фотографии или творческие работы, если вы фотограф или художник.</p>\n'+s[end:]
 new=root/f'pages/collections/{route}.html'
 new.write_text(s,encoding='utf-8')
 if new!=old:old.unlink()
 settings[route+'.html']=settings.pop(key+'.html') if route!=key else settings[key+'.html']
 generated=root/(key+'.html')
 if route!=key and generated.exists():generated.unlink()
(root/'pages.json').write_text(json.dumps(settings,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Sources mapped to the six real CMS routes.')

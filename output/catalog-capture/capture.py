from pathlib import Path
from concurrent.futures import ThreadPoolExecutor, as_completed
from urllib.request import Request, urlopen
from urllib.parse import urljoin, urlsplit, unquote, quote
from lxml import html, etree
import re,json,posixpath
ROOT=Path.cwd(); OUT=ROOT/'output/catalog-capture'; ASSETS=ROOT/'catalog-assets'; BASE='https://couturebook.ru/fotoknigi'
OUT.mkdir(parents=True,exist_ok=True); ASSETS.mkdir(exist_ok=True)
raw=urlopen(BASE,timeout=40).read(); (OUT/'source.html').write_bytes(raw)
doc=html.fromstring(raw)
assets={}; errors={}; css_original={}
MEDIA=re.compile(r'''https?://[^\s<>"'()\\]+?\.(?:jpg|jpeg|png|webp|svg|gif|avif|woff2?|ttf|otf|ico)(?:\?[^\s<>"'()\\]*)?''',re.I)
CSS_URL=re.compile(r'''url\(\s*(["']?)(.*?)\1\s*\)''',re.I)
CSS_IMPORT=re.compile(r'''(@import\s+)(["'])([^"']+)\2''',re.I)
def absolute(v,base=BASE): return urljoin(base,v)
def register(v,base=BASE):
 if not v or v.startswith(('data:','#','javascript:','blob:')): return None
 u=absolute(v,base); p=urlsplit(u)
 if p.scheme not in ('https','http'): return None
 dest=p.netloc+unquote(p.path)
 if dest.endswith('/'): dest+='index'
 dest='/'.join(re.sub(r'[<>:"|?*]','_',x) for x in dest.split('/') if x not in ('.','..'))
 assets.setdefault(u,dest); return u
def local(u,from_css=None):
 target=assets[u]
 return posixpath.relpath(target,posixpath.dirname(assets[from_css])) if from_css else 'catalog-assets/'+target
# Disable third-party telemetry, chat and subscription overlays, as in the local home snapshot.
for el in list(doc.xpath('//script')):
 t=el.text or ''; src=el.get('src','')
 if any(x in t+src for x in ['mc.yandex.ru','top-fwz1.mail.ru','roistat','aq.dolyame.ru','popupForSubscriptionsForm','popups/popup.js','vk.com/js/api/openapi.js']):
  el.getparent().replace(el,etree.Comment(' External tracking / marketing widget disabled in local snapshot '))
for el in doc.xpath('//noscript'):
 if any(x in etree.tostring(el,encoding='unicode') for x in ['mc.yandex.ru','top-fwz1.mail.ru']): el.getparent().remove(el)
for el in doc.iter():
 if not isinstance(el.tag,str): continue
 for attr in ['src','poster','data-src','data-bg-src','data-src-hover']:
  if el.get(attr):
   u=register(el.get(attr))
   if u: el.set(attr,local(u))
 if el.tag=='link' and el.get('href'):
  u=register(el.get('href'))
  if u: el.set('href',local(u))
 if el.get('srcset'):
  values=[]
  for item in el.get('srcset').split(','):
   bits=item.strip().split()
   if bits:
    u=register(bits[0]); bits[0]=local(u) if u else bits[0]; values.append(' '.join(bits))
  el.set('srcset',', '.join(values))
 if el.tag in ('a','form'):
  attr='href' if el.tag=='a' else 'action'; v=el.get(attr,'')
  if v and not v.startswith(('#','javascript:','mailto:','tel:')): el.set(attr,absolute(v))
 for attr in ['style']:
  if el.get(attr):
   el.set(attr,CSS_URL.sub(lambda m:'url("'+local(register(m[2]))+'")' if register(m[2]) else m[0],el.get(attr)))
 if el.tag in ('style','script') and el.text:
  el.text=MEDIA.sub(lambda m:local(register(m[0])),el.text)
  if el.tag=='style': el.text=CSS_URL.sub(lambda m:'url("'+local(register(m[2]))+'")' if register(m[2]) else m[0],el.text)

def download(u):
 target=ASSETS/assets[u]; target.parent.mkdir(parents=True,exist_ok=True)
 ext=target.suffix.lower()
 try:
  cached=None
  if ext in ['.jpg','.jpeg','.png','.webp','.svg','.gif','.woff','.woff2','.ttf','.otf','.ico']:
   for d in ['couturebook-home-assets','couturebook-assets','fotokniga-za-vas-assets']:
    p=ROOT/d/assets[u]
    if p.is_file(): cached=p; break
  data=cached.read_bytes() if cached else urlopen(Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=35).read()
  target.write_bytes(data); return u,data,None
 except Exception as e: return u,b'',str(e)
completed=set()
while True:
 todo=[u for u in assets if u not in completed]
 if not todo: break
 print('Downloading',len(todo),'assets',flush=True)
 with ThreadPoolExecutor(max_workers=6) as pool:
  for u,data,error in pool.map(download,todo):
   completed.add(u)
   if error: errors[u]=error; print('FAILED',u,error,flush=True); continue
   if urlsplit(u).path.endswith('.css'):
    text=data.decode('utf-8-sig',errors='replace'); css_original[u]=text
    for m in CSS_URL.finditer(text): register(m[2],u)
    for m in CSS_IMPORT.finditer(text): register(m[3],u)
for u,text in css_original.items():
 def replace_url(m):
  v=register(m[2],u)
  return 'url("'+local(v,u)+'")' if v else m[0]
 text=CSS_URL.sub(replace_url,text)
 text=CSS_IMPORT.sub(lambda m:m[1]+m[2]+local(register(m[3],u),u)+m[2],text)
 (ASSETS/assets[u]).write_text(text,encoding='utf-8')
# Only same-page navigation uses the local snapshot. Other pages stay on production.
for a in doc.xpath('//a[@href]'):
 if a.get('href','').rstrip('/')==BASE: a.set('href','catalog.html')
(ROOT/'catalog.html').write_bytes(b'<!DOCTYPE html>\n'+etree.tostring(doc,encoding='utf-8',method='html'))
(OUT/'asset-manifest.json').write_text(json.dumps({'source':BASE,'assets':assets,'errors':errors},ensure_ascii=False,indent=2),encoding='utf-8')
print('DONE',len(assets),'assets;',len(errors),'errors',flush=True)

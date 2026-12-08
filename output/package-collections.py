"""Export CMS HEAD/FOOT fields and previews on the actual destination snapshots.

Run from the project root after node build.mjs <six routes>.
Only HEAD/FOOT content is replaced. The main CMS catalog stays byte-for-byte intact.
"""
from pathlib import Path
from html.parser import HTMLParser
import json, shutil, hashlib, zipfile

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'output/collections-import'
ROUTES={'premium':'premium-collection','classic':'kollekciya-klassika','heritage':'heritage-collection','minimalism':'kollekciya-minimalizm','light':'kollekciya-light','photocards':'photocards'}

class DivSpans(HTMLParser):
 def __init__(self,text,css_class):
  super().__init__(convert_charrefs=False)
  self.text=text;self.css_class=css_class;self.stack=[];self.spans=[]
  self.lines=[0]
  for i,c in enumerate(text):
   if c=='\n':self.lines.append(i+1)
  self.feed(text)
 def position_offset(self):
  line,col=self.getpos();return self.lines[line-1]+col
 def handle_starttag(self,tag,attrs):
  if tag!='div':return
  start=self.position_offset();attrs=dict(attrs)
  self.stack.append((start,start+len(self.get_starttag_text()),self.css_class in attrs.get('class','').split()))
 def handle_endtag(self,tag):
  if tag!='div' or not self.stack:return
  start,inner,matched=self.stack.pop()
  if matched:
   end=self.position_offset();self.spans.append((start,inner,end,end+len('</div>')))

def spans(text,cls):return sorted(DivSpans(text,cls).spans)
def cms_assets(text):
 text=text.replace('class="cb-collection-page"','class="cb-collection-page cb-collection-cms"')
 for name in ['collection.min.css','collection-pages.css','collection.min.js','collection-assets/']:
  for attr in ['href','src','srcset']:
   text=text.replace(f'{attr}="{name}',f'{attr}="/{name}')
 return text

report={}
for key,route in ROUTES.items():
 source=(ROOT/(route+'.html')).read_text('utf-8')
 head=source.split('<!-- BEGIN HEAD SECTION -->')[1].split('<!-- END HEAD SECTION -->')[0].strip()
 foot=source.split('<!-- BEGIN FOOT SECTION -->')[1].split('<!-- END FOOT SECTION -->')[0].strip()
 if key=='photocards':
  # This page already contains a separate four-photo block in HEAD and a main
  # CMS catalog with eight postcards plus those four photos. Keep this topology.
  photos=source.split('<!-- END HEAD SECTION -->')[1].split('<!-- BEGIN FOOT SECTION -->')[0].strip()
  photos=photos.replace('class="bg-content-site"','class="cb-collection-inline-catalog"',1)
  a,_,_,b=spans(foot,'bg-content-site')[0]
  head+='\n'+photos+'\n'+foot[:a].strip()
  foot=foot[b:].strip()
 head=cms_assets(head)
 foot=cms_assets(foot)
 head=head.replace('</style>','.content-html-source:has(.cb-collection-cms){width:100%;max-width:none;padding-inline:0}</style>',1)
 dest=OUT/key;dest.mkdir(parents=True,exist_ok=True)
 (dest/'HEAD.html').write_text(head+'\n',encoding='utf-8')
 (dest/'FOOT.html').write_text(foot+'\n',encoding='utf-8')
 snapshot=(OUT/f'snapshots/{key}.html').read_text('utf-8')
 contents=spans(snapshot,'content-html-source')
 assert len(contents)==2,(key,len(contents))
 preview=snapshot
 for (_,start,end,_),fragment in reversed(list(zip(contents,[head,foot]))):
  preview=preview[:start]+'\n'+fragment+'\n'+preview[end:]
 before=[snapshot[a:b] for a,_,_,b in spans(snapshot,'bg-content-site')]
 after=[preview[a:b] for a,_,_,b in spans(preview,'bg-content-site')]
 assert before==after,key+' main CMS catalog changed'
 assert not spans(head,'bg-content-site') and not spans(foot,'bg-content-site')
 assert preview.count('id="cb-collection-catalog-settings"')==1
 (dest/'preview.html').write_text(preview,encoding='utf-8')
 report[key]={'url':'https://couturebook.ru/'+route,'source':'pages/collections/'+route+'.html','nativeCatalogUnchanged':True,'nativeCatalogSha256':hashlib.sha256(''.join(before).encode()).hexdigest(),'head':'HEAD.html','foot':'FOOT.html'}
for asset in ['collection.min.css','collection-pages.css','collection.min.js']:
 shutil.copyfile(ROOT/asset,OUT/asset)
shutil.copytree(ROOT/'collection-assets',OUT/'collection-assets',dirs_exist_ok=True)
(OUT/'verification.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
with zipfile.ZipFile(ROOT/'output/collections-cms.zip','w',zipfile.ZIP_DEFLATED) as archive:
 for name in ['collection.min.css','collection-pages.css','collection.min.js','collection-assets']+list(ROUTES):
  p=OUT/name
  for f in (p.rglob('*') if p.is_dir() else [p]):
   if f.is_file() and f.name!='preview.html':archive.write(f,f.relative_to(OUT))
 if (OUT/'README.md').exists():archive.write(OUT/'README.md','README.md')
print('Exported six HEAD/FOOT pairs. All six main CMS catalogs are byte-for-byte unchanged.')

from pathlib import Path
import re
import subprocess
import shutil
from html.parser import HTMLParser

class FragmentDivBalance(HTMLParser):
 def __init__(self):
  super().__init__();self.depth=0
 def handle_starttag(self,tag,attrs):
  if tag=='div':self.depth+=1
 def handle_endtag(self,tag):
  if tag=='div':
   self.depth-=1
   if self.depth<0:raise ValueError('Import fragment closes a CMS div wrapper')
out=Path('output/status-cms');out.mkdir(exist_ok=True)
s=Path('pages/collections/status.html').read_text(encoding='utf-8')
subprocess.run(['node', 'build.mjs', 'status.html'], check=True)
compiled=Path('status.html').read_text(encoding='utf-8')
middle=s.split('<!-- END HEAD SECTION -->',1)[1].split('<!-- BEGIN FOOT SECTION -->',1)[0]
remote=Path('output/status-import/status-current.html').read_text(encoding='utf-8')
expected=remote.split('<!-- END HEAD SECTION -->',1)[1].split('<!-- BEGIN FOOT SECTION -->',1)[0]
if middle != expected:
 raise ValueError('HTML between END HEAD SECTION and BEGIN FOOT SECTION differs from the remote snapshot')
head=compiled.split('<!-- BEGIN HEAD SECTION -->')[1].split('<!-- END HEAD SECTION -->')[0].strip()
foot=compiled.split('<!-- BEGIN FOOT SECTION -->')[1].split('<!-- END FOOT SECTION -->')[0].strip()
head=head.replace('</style>', '.content-html-source:has(.cb-collection-cms){width:100%;max-width:none;padding-inline:0}</style>', 1)
head=head.replace('<script src="catalog-assets/code.jquery.com/jquery-3.6.0.min.js"></script>', '')
head=head.replace('href="collection.min.css"', 'href="/collection.min.css"')
foot=foot.replace('src="collection.min.js"', 'src="/collection.min.js"')
for asset in ('collection.min.css', 'collection.min.js'):
 shutil.copyfile(asset, out/asset)
# The CMS owns the product listing. Export only the surrounding sections.
for fragment in (head,foot):
 balance=FragmentDivBalance();balance.feed(fragment)
 if balance.depth:raise ValueError('Import fragment contains an unclosed div wrapper')
 if re.search(r'<[^>]+\bclass\s*=\s*[\"\'][^\"\']*\b(?:bg-content-site|category-block)\b',fragment):
  raise ValueError('CMS product markup must remain outside HEAD/FOOT fragments')
for name,content in [('head-status.html',head),('foot-status.html',foot)]:
 content=content.replace('class="cb-collection-page"','class="cb-collection-page cb-collection-cms"').replace('src="status-assets/','src="/status-assets/')
 (out/name).write_text(content+'\n',encoding='utf-8')

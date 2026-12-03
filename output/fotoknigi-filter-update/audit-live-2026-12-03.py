from bs4 import BeautifulSoup as B
from pathlib import Path
from urllib.parse import urlencode, urlparse
from concurrent.futures import ThreadPoolExecutor
import json, subprocess, re

base = Path('output/fotoknigi-filter-update')
live = B((base/'live-2026-12-03.html').read_text(encoding='utf-8'), 'html.parser')
local = B(Path('pages/fotoknigi.html').read_text(encoding='utf-8'), 'html.parser')
def norm(s): return re.sub(r'\s+', ' ', s).strip()
def groups(d):
    return [{'name': norm(g.select_one('.block-title').get_text()), 'options': [{'tag': i['data-tag'], 'label': norm(i.find_parent('label').get_text())} for i in g.select('input[data-tag]')]} for g in d.select('.bg-content-site .tag-block')]
def cards(d):
    return {urlparse(c.select_one('.category-title')['href']).path: c for c in d.select('.category-block')}
lg, oldg = groups(live), groups(local)
tags = [i['tag'] for g in lg for i in g['options']]
old = json.loads(Path('fotoknigi-assets/membership.json').read_text(encoding='utf-8'))
removed = sorted(set(old)-set(tags))
added = sorted(set(tags)-set(old))
queries = list(dict.fromkeys(tags + removed + ['', 'legkaya-light;puteshestviya;', 'legkaya-light;premium-premium;', 'myagkiy;tverdyy;', 'layflat;novinka;']))
def request(tag):
    result = subprocess.run(['curl.exe', '-L', '--silent', '--show-error', '-w', '\n%{http_code}', '-H', 'X-Requested-With: XMLHttpRequest', 'https://couturebook.ru/fotoknigi?'+urlencode({'tags':tag})], capture_output=True, check=True)
    body, status = result.stdout.rsplit(b'\n',1)
    filename = 'ajax-2026-12-03-'+(tag.replace(';','_') or 'all')+'.html'
    (base/filename).write_bytes(body)
    d = B(body.decode('utf-8'), 'html.parser')
    cs = cards(d)
    return tag, {'status':int(status),'count':len(cs),'paths':list(cs),'root':[(e.name,e.get('class')) for e in d.find_all(recursive=False)],'fullPage':bool(d.select_one('html')),'grid':bool(d.select_one('.widget-products__items'))}
with ThreadPoolExecutor(max_workers=4) as pool: responses = dict(pool.map(request, queries))
lc, oc = cards(live), cards(local)
def shape(el):
    return [(e.name, sorted(e.get('class',[]))) for e in [el]+list(el.find_all())]
changed = []
for path in lc.keys() & oc.keys():
    a,b=lc[path],oc[path]
    diff={}
    for selector in ['.category-title','.price','.category-description']:
        av,bv=a.select_one(selector),b.select_one(selector)
        if (norm(av.get_text()) if av else None)!=(norm(bv.get_text()) if bv else None): diff[selector]=[norm(bv.get_text()) if bv else None,norm(av.get_text()) if av else None]
    if diff: changed.append({'path':path,'changes':diff})
scripts=lambda d:[s.get_text() for s in d.select('script') if 'function getProductsForCategory' in s.get_text()]
report={'liveGroups':lg,'localGroups':oldg,'removedTags':removed,'addedTags':added,'membershipChanges':{t:{'before':len(old[t]),'after':responses[t]['count'],'added':sorted(set(responses[t]['paths'])-set(old[t])),'removed':sorted(set(old[t])-set(responses[t]['paths']))} for t in tags if t in old and set(old[t])!=set(responses[t]['paths'])},'cards':{'live':len(lc),'local':len(oc),'added':sorted(lc.keys()-oc.keys()),'removed':sorted(oc.keys()-lc.keys()),'sameDOMStructure':all(shape(lc[k])==shape(oc[k]) for k in lc.keys()&oc.keys()),'contentChanges':changed},'nativeHandlerSameIgnoringWhitespace':re.sub(r'\s+','',scripts(live)[0])==re.sub(r'\s+','',scripts(local)[0]),'h1':{'live':[norm(h.get_text()) for h in live.select('h1')],'local':[norm(h.get_text()) for h in local.select('h1')]},'responses':responses}
(base/'audit-2026-12-03.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({k:v for k,v in report.items() if k not in ['liveGroups','localGroups','responses']},ensure_ascii=False,indent=2))
print(json.dumps({t:{k:v for k,v in r.items() if k!='paths'} for t,r in responses.items()},ensure_ascii=False,indent=2))

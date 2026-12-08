from pathlib import Path
import re
mapping={
 'status-catalog-settings':'cb-collection-catalog-settings',
 'status-catalog-presentation':'cb-collection-catalog-presentation',
 'status-selections-settings':'cb-collection-selections-settings',
 'status-events':'cb-collection-events',
 'status-selection':'cb-collection-selection',
 'status-catalog':'cb-collection-catalog',
}
def rename(s):
 s=re.sub(r'(?<![A-Za-z0-9])st-', 'cb-collection-',s)
 for a,b in mapping.items():s=s.replace(a,b)
 for name in ['SelectionOccasion','SelectionGroup','OccasionChoice','Occasion','Event']:s=s.replace('dataset.st'+name,'dataset.cbCollection'+name)
 return s.replace('status.js','collection.js')
p=Path('pages/status.html');before=p.read_text(encoding='utf-8');Path('tmp/status/before-prefix-rename.html').write_text(before,encoding='utf-8');start='<!-- END HEAD SECTION -->';end='<!-- BEGIN FOOT SECTION -->';head,rest=before.split(start,1);middle,foot=rest.split(end,1);p.write_text(rename(head)+start+middle+end+rename(foot),encoding='utf-8')
p=Path('status.js');Path('collection.js').write_text(rename(p.read_text(encoding='utf-8')),encoding='utf-8');p.unlink()
for file in ['output/package-status.py','output/update-status-selections.py','output/status-cms/README.md']:
 p=Path(file);p.write_text(rename(p.read_text(encoding='utf-8')),encoding='utf-8')
p=Path('output/status-cms/README.md');s=p.read_text(encoding='utf-8');s+='\nПрефиксы интерфейса обобщены для страниц коллекций: `cb-collection-` в CSS, id, data-атрибутах и CSS-переменных; общий скрипт — `collection.js`. Адрес и исходник страницы остаются `status.html` и `pages/status.html`. Названия коллекции, пути товаров и неизменяемый HTML CMS не переименовывались.\n';p.write_text(s,encoding='utf-8')
for src,dest in [('tmp/status/verify-selections.cjs','tmp/status/verify-generic-selections.cjs'),('tmp/status/verify-json-grid.cjs','tmp/status/verify-generic-grid.cjs')]:
 p=Path(src)
 if p.exists():Path(dest).write_text(rename(p.read_text(encoding='utf-8-sig')),encoding='utf-8')
print('Renamed page selectors, dataset accessors, helpers and script; CMS interval preserved')

from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import re
import json

files = [Path(n) for n in ['fotokniga-za-vas-v2.html', 'fotokniga-za-vas-v2-fragment.html', 'fotokniga-za-vas-v2-readme.md']]
page = files[0].read_text(encoding='utf-8')
assets = set(re.findall(r'(?:fotokniga-za-vas-assets|couturebook-assets)/[\w.-]+', page))
for asset in list(assets):
    if asset.endswith('.css'):
        css = Path(asset).read_text(encoding='utf-8')
        for name in re.findall(r'url\([\'\"]?([^\)\'\"]+)', css):
            if not name.startswith(('http', 'data:', '/')):
                assets.add((Path(asset).parent / name.split('?')[0]).as_posix())
files += [Path(name) for name in sorted(assets)]
assert all(p.is_file() for p in files)
with ZipFile('fotokniga-za-vas-v2.zip', 'w', ZIP_DEFLATED) as archive:
    for path in files:
        archive.write(path, path.as_posix())
    archive.write('output/fzv-reference/image-sources.json', 'image-sources.json')
with ZipFile('fotokniga-za-vas-v2.zip') as archive:
    assert archive.testzip() is None
print(json.dumps({'archive':'fotokniga-za-vas-v2.zip','files':len(files)+1,'bytes':Path('fotokniga-za-vas-v2.zip').stat().st_size}))

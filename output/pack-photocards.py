"""Package only the editable photocards fields and their local resources."""
from pathlib import Path
import json
import zipfile

root = Path(__file__).resolve().parent
source = root / 'photocards-import'
with zipfile.ZipFile(root / 'photocards-cms.zip', 'w', zipfile.ZIP_DEFLATED) as archive:
    for name in ['HEAD.html', 'FOOT.html', 'README.md', 'collection.min.css', 'collection-pages.css', 'collection.min.js']:
        archive.write(source / name, name)
    for asset in (source / 'collection-assets' / 'photocards').rglob('*'):
        if asset.is_file():
            archive.write(asset, asset.relative_to(source))

# Keep the six-page export's index in sync with its refreshed photocards fields.
index_path = root / 'collections-import' / 'verification.json'
index = json.loads(index_path.read_text(encoding='utf-8'))
report = json.loads((source / 'verification.json').read_text(encoding='utf-8'))
index['photocards'].update({
    'nativeCatalogUnchanged': report['nativeMiddleUnchanged'],
    'nativeCatalogSha256': report['nativeCatalogSha256'],
    'nativeHeadWidgetUnchanged': report['nativeHeadWidgetUnchanged'],
    'verification': '../photocards-import/verification.json',
})
index_path.write_text(json.dumps(index, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print('Created output/photocards-cms.zip')

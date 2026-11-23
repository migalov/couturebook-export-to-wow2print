from pathlib import Path
import re
import shutil
from zipfile import ZipFile, ZIP_DEFLATED

page_path = Path('soberem-za-vas.html')
fragment_path = Path('soberem-za-vas-fragment.html')
page = page_path.read_text(encoding='utf-8')
previous = fragment_path.read_text(encoding='utf-8')
fragment = Path('fotokniga-za-vas-v2-fragment.html').read_text(encoding='utf-8')
fragment = fragment.replace('cb-fzv', 'cb-szv').replace('CB FZV Livret', 'CB SZV Livret')
fragment = fragment.replace('fzv-mobile-break', 'szv-mobile-break')
fragment = fragment.replace('fotokniga-za-vas-assets/', 'soberem-za-vas-assets/')
fragment = fragment.replace('<!-- ФЗВ:', '<!-- Соберем за вас:')
# Preserve the original content container; only the hero and team banners
# override .w to span the viewport.
fragment = fragment.replace('--wrap:1652px', '--wrap:1200px')

form_pattern = r'<div class="form-card" id="form-card">[\s\S]*?<select id="f-plan"[\s\S]*?</select>\s*</div>'
assert re.search(form_pattern, fragment).group() == re.search(form_pattern, previous).group(), 'CRM block changed'
gift_pattern = r'<a class="btn" href="[^"]+" id="gift-go">'
assert re.search(gift_pattern, fragment).group() == re.search(gift_pattern, previous).group(), 'Certificate link changed'
assert page.count(previous) == 1, 'Existing fragment must match the page exactly'

backup_dir = Path('output/soberem-za-vas/before-pdf-revision')
backup_dir.mkdir(exist_ok=True)
for path in [page_path, fragment_path, Path('soberem-za-vas-readme.md')]:
    backup = backup_dir / path.name
    if not backup.exists():
        shutil.copy2(path, backup)

for i in range(1, 8):
    shutil.copy2(f'fotokniga-za-vas-assets/supplied-{i}.jpg', f'soberem-za-vas-assets/supplied-{i}.jpg')
css = Path('fotokniga-za-vas-assets/revision-v2.css').read_text(encoding='utf-8')
css = css.replace('cb-fzv', 'cb-szv').replace('fzv-mobile-break', 'szv-mobile-break')
css = css.replace('--wrap:1652px', '--wrap:1200px')
Path('soberem-za-vas-assets/pdf-revision.css').write_text(css, encoding='utf-8')

updated = page.replace(previous, fragment)
assert updated.replace(fragment, '<!-- CONTENT -->') == page.replace(previous, '<!-- CONTENT -->'), 'Page shell changed'
page_path.write_text(updated, encoding='utf-8')
fragment_path.write_text(fragment, encoding='utf-8')

readme = Path('fotokniga-za-vas-v2-readme.md').read_text(encoding='utf-8')
readme = readme.replace('Фотокнига за вас — версия', 'Соберем за вас — версия')
readme = readme.replace('Композиция, ширина контента, интервалы,', 'Внутренние блоки используют прежний контейнер шириной до 1 200 px: выбор способа, шаги, сертификат, калькулятор, состав услуги, отзывы, заявка и FAQ. На всю ширину раскрываются баннеры первого экрана и команды, а также фон секции шагов.\n\nКомпозиция, интервалы,')
readme = readme.replace('fotokniga-za-vas-v2', 'soberem-za-vas').replace('fotokniga-za-vas-assets', 'soberem-za-vas-assets')
readme = readme.replace('Шапка и подвал взяты из исходной ФЗВ. Исходные `fotokniga-za-vas.html`, CMS-фрагмент и архив сохранены; новый комплект имеет суффикс `-v2`.', 'Обновлена существующая `soberem-za-vas.html`; ее шапка, навигация, подвал и метаданные сохранены. Обновлены одноименный CMS-фрагмент и архив. Резервная копия предыдущей страницы находится в `output/soberem-za-vas/before-pdf-revision/`.')
readme = readme.replace('Локальная полная страница помечена `noindex, nofollow` для предпросмотра. Эта метка не входит в CMS-фрагмент. Рядом с архивом не требуется папка `output`.', 'Стили ограничены `.cb-szv`, изображения используют `soberem-za-vas-assets/`. Рядом с распакованным архивом не требуется папка `output`.')
readme = readme.replace('Сборка: `output/build-fzv-v2.py`; проверка: `output/verify-fzv-v2.cjs`. Скриншоты и отчет находятся в `output/fzv-reference/`.', 'Перенос правок и упаковка: `output/soberem-za-vas/integrate-pdf-revision.py`; проверка: `output/soberem-za-vas/verify-pdf-revision.cjs`. Скриншоты и отчет находятся в `output/soberem-za-vas/pdf-revision/`. При переносе программно подтверждено сохранение блока формы, ссылки сертификата и всей разметки за пределами фрагмента.')
Path('soberem-za-vas-readme.md').write_text(readme, encoding='utf-8')

files = [page_path, fragment_path, Path('soberem-za-vas-readme.md')]
assets = set(re.findall(r'(?:soberem-za-vas-assets|couturebook-assets)/[\w.-]+', updated))
for asset in list(assets):
    if asset.endswith('.css'):
        for name in re.findall(r'url\([\'\"]?([^\)\'\"]+)', Path(asset).read_text(encoding='utf-8')):
            if not name.startswith(('http', 'data:', '/')):
                assets.add((Path(asset).parent / name.split('?')[0]).as_posix())
files += [Path(name) for name in sorted(assets)]
assert all(path.is_file() for path in files)
with ZipFile('soberem-za-vas.zip', 'w', ZIP_DEFLATED) as archive:
    for path in files:
        archive.write(path, path.as_posix())
    archive.write('output/fzv-reference/image-sources.json', 'image-sources.json')
with ZipFile('soberem-za-vas.zip') as archive:
    assert archive.testzip() is None
print('Updated soberem-za-vas.html, CMS fragment, readme and ZIP. CRM, certificate link and page shell preserved.')

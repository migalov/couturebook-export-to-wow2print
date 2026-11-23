import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import urlopen
from PIL import Image, ImageOps, ImageDraw

urls = json.loads(Path('output/fzv-reference/image-sources.json').read_text())
def download(item):
    i, url = item
    target = Path(f'fotokniga-za-vas-assets/supplied-{i+1}.jpg')
    with urlopen(url, timeout=40) as response:
        target.write_bytes(response.read())
    im = Image.open(target)
    print(target.name, im.size)
    return target

with ThreadPoolExecutor(max_workers=7) as executor:
    paths = list(executor.map(download, enumerate(urls)))
sheet = Image.new('RGB', (1000, 3*350), 'white')
draw = ImageDraw.Draw(sheet)
for i, path in enumerate(paths):
    im = ImageOps.contain(Image.open(path).convert('RGB'), (320,310))
    x,y=(i%3)*333,(i//3)*350
    sheet.paste(im,(x,y+25))
    draw.text((x+8,y+5),path.name,fill='black')
sheet.save('output/fzv-reference/supplied-contact.jpg')

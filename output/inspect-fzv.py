from pathlib import Path
import pypdfium2 as pdfium
from pypdf import PdfReader

out = Path('output/fzv-reference')
out.mkdir(exist_ok=True)
paths = [
    Path('C:/Users/m.muniagiseni/Downloads/COUTURE BOOK_Настя (Copy) (1)/fotokniga-za-vas — десктоп 1920.pdf'),
    Path('C:/Users/m.muniagiseni/Downloads/COUTURE BOOK_Настя (Copy)/fotokniga-za-vas — мобильная 390.pdf'),
]
for name, path in zip(['desktop', 'mobile'], paths):
    doc = pdfium.PdfDocument(path)
    reader = PdfReader(path)
    texts = []
    for i, page in enumerate(doc):
        print(name, i, page.get_size())
        texts.append(reader.pages[i].extract_text())
        scale = min(1, 1000/page.get_width())
        page.render(scale=scale).to_pil().save(str(out / f'{name}{i}.png'))
        for annot in reader.pages[i].get('/Annots', []):
            print('ANNOTATION', annot.get_object().get('/Contents'))
    (out / f'{name}.txt').write_text('\n'.join(texts), encoding='utf-8')

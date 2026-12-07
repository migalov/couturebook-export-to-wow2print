"""Copy native card HTML verbatim; generate only the surrounding documentation."""
from html.parser import HTMLParser
from pathlib import Path
import json
import re

ROOT = Path(__file__).resolve().parents[2]


class CardRanges(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=False)
        self.source = source
        self.offsets = [0]
        for line in source.splitlines(keepends=True):
            self.offsets.append(self.offsets[-1] + len(line))
        self.depth = 0
        self.start = None
        self.cards = []
        self.feed(source)

    def absolute_offset(self):
        line, column = self.getpos()
        return self.offsets[line - 1] + column

    def handle_starttag(self, tag, attrs):
        if tag != 'div':
            return
        classes = dict(attrs).get('class', '').split()
        if self.start is None and 'category-block' in classes:
            self.start = self.absolute_offset()
            self.depth = 1
        elif self.start is not None:
            self.depth += 1

    def handle_endtag(self, tag):
        if tag == 'div' and self.start is not None:
            self.depth -= 1
            if self.depth == 0:
                end = self.source.index('>', self.absolute_offset()) + 1
                self.cards.append(self.source[self.start:end])
                self.start = None


def read(filename):
    return (ROOT / filename).read_bytes().decode('utf-8')


status = CardRanges(read('output/status-import/status-original.html')).cards
test = CardRanges(read('output/test-widget-import/original.html')).cards
assert len(status) >= 1 and len(test) == 39
samples = {'status': status[0], 'test-catalog': test[0], 'test-recommended': test[36]}
# ASCII escaping deliberately protects immutable CMS payloads from prose typography tooling.
raw_json = json.dumps(samples, ensure_ascii=True).replace('<', '\\u003c')
(ROOT / 'output/ui-kit/native-card-samples.json').write_text(raw_json + '\n', encoding='utf-8')
metadata = json.loads(read('ui-kit-native-card-data.json'))
lines = [
    '\t<!-- UK_NATIVE_CARDS_START -->',
    '\t<script id="uk-native-card-samples" type="application/json">',
    '\t\t' + raw_json,
    '\t</script>',
    '\t<script id="uk-native-card-data" type="application/json">',
    *['\t\t' + line for line in json.dumps(metadata, ensure_ascii=False, indent='\t').splitlines()],
    '\t</script>',
    '\t<section class="uk-section" id="uk-native-cards" aria-labelledby="uk-native-cards-title">',
    '\t\t<h2 id="uk-native-cards-title">Карточка продукта</h2>',
    '\t\t<div class="uk-native-examples">',
]
for key, url, label in [
    ('status', 'https://couturebook.ru/status', 'Каталог коллекции «Статус»'),
    ('test-catalog', 'https://couturebook.ru/test-widget', 'Тематическая подборка · виджет 478'),
    ('test-recommended', 'https://couturebook.ru/test-widget', 'Рекомендованная продукция · виджет 435'),
]:
    lines.extend([
        '\t\t\t<figure class="uk-native-example">',
        f'\t\t\t\t<div class="uk-native-card" data-uk-native-sample="{key}"></div>',
        '\t\t\t\t<figcaption>',
        f'\t\t\t\t\tИсточник: <a href="{url}">{url.removeprefix("https://")}</a>',
        f'\t\t\t\t\t<span>{label}</span>',
        '\t\t\t\t</figcaption>',
        '\t\t\t</figure>',
    ])
lines.extend(['\t\t</div>', '\t</section>', '\t<!-- UK_NATIVE_CARDS_END -->'])
fragment = '\n'.join(lines)
page_path = ROOT / 'pages/ui-kit.html'
page = read('pages/ui-kit.html')
marker = re.compile(r'\t<!-- UK_NATIVE_CARDS_START -->[\s\S]*?\t<!-- UK_NATIVE_CARDS_END -->')
if marker.search(page):
    page = marker.sub(lambda _: fragment, page)
else:
    page = re.sub(r'\r?\n</div>\s*$', lambda _: '\n' + fragment + '\n</div>\n', page)
if 'href="ui-kit-native-cards.css"' not in page:
    page = page.replace('<link rel="stylesheet" href="ui-kit.css">', '<link rel="stylesheet" href="ui-kit.css">\n\t<link rel="stylesheet" href="ui-kit-native-cards.css">\n\t<script src="ui-kit-native-cards.js" defer></script>')
if 'href="#uk-native-cards"' not in page:
    page = page.replace('<a href="#uk-quotes">Цитата</a>', '<a href="#uk-quotes">Цитата</a>\n\t\t\t<a href="#uk-native-cards">Карточка продукта</a>')
page_path.write_text(page, encoding='utf-8', newline='')
print('Copied three original CMS fragments verbatim; metadata and source captions updated.')

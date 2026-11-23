from pathlib import Path
import re
import shutil

base = Path('.')
fragment = (base / 'soberem-za-vas-fragment.html').read_text(encoding='utf-8')
fragment = fragment.replace('cb-szv', 'cb-fzv').replace('CB SZV Livret', 'CB FZV Livret')
fragment = fragment.replace('soberem-za-vas-assets/', 'fotokniga-za-vas-assets/')
for asset in (base / 'soberem-za-vas-assets').iterdir():
    shutil.copy2(asset, base / 'fotokniga-za-vas-assets' / asset.name)
shutil.copy2(base / 'output/service-laptop-optimized.jpg', base / 'fotokniga-za-vas-assets/service-laptop.jpg')

replacements = {
    'Соберу сам в онлайн-редакторе': 'Соберу самостоятельно в онлайн-редакторе',
    'От заявки до книги — <em>четыре шага</em>': 'От заявки до фотокниги — <em>четыре шага</em>',
    'Обсудите детали с менеджером': 'Обсудите детали со специалистом',
    'Получите книгу': 'Получите фотокнигу',
    'Выберите книгу — <em>покажем цену</em> сборки': 'Выберите книгу — <em>покажем стоимость</em> услуги',
    'Цена — за сборку макета. Печать книги оплачивается отдельно, после того как вы утвердите макет.': 'Стоимость создания макета. Печать книги оплачивается отдельно, после того как вы утвердите проект.',
    '<em>Что сделает специалист по сборке</em>': 'Создание макета <em>фотокниги</em>',
    'Входит в сборку': 'Оформление макета',
    'Специалисты, которые <em>каждый день</em> собирают фотокниги': 'Ваша история <em>в надежных руках</em>',
    'Не знаете, что выбрать? Оставьте заявку без выбора — менеджер подберет коллекцию и формат под ваши': 'Не знаете, что выбрать? Оставьте заявку без выбора — наш специалист подберет коллекцию и формат под ваши',
    'name: "Light"': 'name: "Лайт I Light"',
    'name: "Premium"': 'name: "Премиум I Premium"',
    'name: "Heritage"': 'name: "Наследие I Heritage"',
    'name: "Другие книги"': 'name: "Другие фотокниги"',
    'sub: "Мягкий переплет"': 'sub: "Коллекция фотокниг в мягком переплете"',
    'sub: "Твердый тканевый переплет"': 'sub: "Коллекция фотокниг в твердом тканевом переплете"',
    'sub: "Твердый переплет с паспарту"': 'sub: "Коллекция фотокниг в твердом переплете с паспарту"',
    'b.innerHTML = "<b>" + c.name': 'b.innerHTML = "<b>" + (c.id === "pages" ? "" : "Коллекция ") + c.name',
}
for old, new in replacements.items():
    assert old in fragment, old
    fragment = fragment.replace(old, new)

fragment = fragment.replace('src="fotokniga-za-vas-assets/cb_hero.jpg" alt="Фотокнига COUTURE BOOK"', 'src="fotokniga-za-vas-assets/service-laptop.jpg" alt="Работа над фотокнигой в онлайн-редакторе COUTURE BOOK"')
fragment = fragment.replace('src="fotokniga-za-vas-assets/cb_team.jpg"', 'src="fotokniga-za-vas-assets/service-laptop.jpg"').replace('alt="Команда COUTURE BOOK"', 'alt="Онлайн-редактор фотокниг COUTURE BOOK на ноутбуке"')
fragment = fragment.replace('Пришлите фото — <em>', 'Пришлите фото — <br class="fzv-mobile-break"><em>')
fragment = fragment.replace('Мы знаем, как ляжет кадр на разворот и где пройдет сгиб. Каждая книга проходит пять этапов проверки,\n\t\t\t\t\tи мы отвечаем за результат: если с книгой что-то не так, все исправим.', 'За каждой книгой — команда специалистов.</p><p>Мы знаем, как гармонично выстроить кадры в цельную историю, и учитываем, где пройдет сгиб разворота. Каждая книга проходит проверку перед отправкой: мы строго следим за соблюдением полиграфических стандартов, отвечаем за качество печати и сборки.')

# Apply the confirmed PDF copy and supplied media, preserving the CRM block.
form_before = re.search(r'<div class="form-card" id="form-card">[\s\S]*?<select id="f-plan"[\s\S]*?</select>\s*</div>', fragment).group()
gift_before = re.search(r'<a class="btn" href="[^"]+" id="gift-go">', fragment).group()
fragment = fragment.replace('до 7 дней', 'до 14 дней')
fragment = fragment.replace('fotokniga-za-vas-assets/service-laptop.jpg', 'fotokniga-za-vas-assets/supplied-7.jpg')
fragment = fragment.replace('src="fotokniga-za-vas-assets/cb_family_book.jpg"', 'src="fotokniga-za-vas-assets/supplied-6.jpg"')
fragment = fragment.replace('alt="Фотокнига в подарок"', 'alt="Подарочный сертификат COUTURE BOOK"')
fragment = fragment.replace('width="1200" height="760"', 'width="960" height="860"')
fragment = re.sub(r'(alt="Подарочный сертификат COUTURE BOOK"[\s\S]*?)width="800"(\s*)height="600"', r'\g<1>width="746"\2height="408"', fragment)
fragment = re.sub(r'(alt="Онлайн-редактор фотокниг COUTURE BOOK на ноутбуке"\s*)width="1200"(\s*)height="780"', r'\g<1>width="960"\2height="860"', fragment)
fragment = fragment.replace('посмотреть коллекции и\n\t\t\t\t\tпередать фото на флешке.', 'посмотреть коллекции вживую и выбрать книгу под событие.')
fragment = fragment.replace('фотографии\n\t\t\t\t\t\tфото.', 'фото.')
fragment = fragment.replace('Присылаете фото и пожелания — специалист по сборке собирает макет.', 'Присылаете фото и пожелания — специалист собирает макет, стоимость')
fragment = fragment.replace('Два круга правок до печати (в Heritage — до пяти)', 'Два круга правок до печати (в коллекции Heritage — до 5)')
fragment = fragment.replace('Утвержденный макет Figma: фирменный стиль основного сайта', 'Адаптация макетов PDF: фирменный стиль основного сайта')
fragment = fragment.replace('<div class="price"><span>Сборка макета</span>', '<div class="price"><span>Оформление макета фотокниги</span>')
fragment = fragment.replace('<h2 id="h-more" style="margin-bottom: 24px">Дополнительные <em>услуги</em></h2>', '<h2 id="h-more" style="margin-bottom: 24px">Дополнительные услуги</h2>')
fragment = fragment.replace('<span>С поиском и добавлением декора</span>', '<span>С поиском и добавлением декора<small>за страницу / за разворот</small></span>')
fragment = fragment.replace('<span>Сложные концепции, ИИ-изображения</span>', '<span>Сложные концепции, ИИ-изображения<small>за страницу / за разворот</small></span>')
fragment = fragment.replace('Персональное тиснение<small>', 'Индивидуальное тиснение<small>')
old_rows = re.search(r'<li><span>Расположить ваш файл в масштабе 1:1</span>[\s\S]*?<li><span>Максимальный с орнаментом, 2 варианта</span><b>5 000 ₽</b></li>', fragment).group()
fragment = fragment.replace(old_rows, '''<li><span>Отрисовка файла в векторе с масштабированием и визуализацией, 2 варианта</span><b>2 500 ₽</b></li>
<li><span>Расположение клише на обложке в реальном масштабе для тиснения</span><b>500 ₽</b></li>
<li><span>Расширенный вариант визуализации</span><b>3 000 ₽</b></li>
<li><span>Максимальная сложность отрисовки клише с орнаментом</span><b>4 000 ₽</b></li>''')

reviews = [
    ('«Огромное спасибо за прекрасную фотокнигу, спасибо, что взяли в работу срочный заказ, выполнили его раньше срока и по очень приятной стоимости, просто спасли меня! … Фотокнига получилась лучше, чем я ожидала!»', 'Женя С', '23 августа 2026'),
    ('«Наш свадебный альбом превзошел абсолютно все ожидания… Качество печати на высшем уровне… цвета невероятно глубокие и насыщенные, бумага плотная, матовая, очень приятная на ощупь. Доставили в срок.»', 'Анастасия', '14 сентября 2026'),
    ('«Мы просто влюбились в эту фотокнигу! Очень красиво, качественно и с душой. Фотографии выглядят великолепно, цвета яркие, а сама книга смотрится дорого и стильно.»', 'Валерия', '4 июня 2026'),
]
cards = ''.join(f'<figure class="rv"><div class="rv-st" aria-label="5 из 5">★★★★★</div><blockquote>{quote}</blockquote><figcaption><b>{name}</b>Яндекс Карты · {date}</figcaption></figure>' for quote, name, date in reviews)
fragment = re.sub(r'(<div class="rev-list">)[\s\S]*?(</div>\s*<p class="rev-hint">)', lambda m: m[1]+cards+m[2], fragment)
fragment = fragment.replace('>Все отзывы на Яндекс Картах</a', '>Все 107 отзывов на Яндекс Картах</a')

galleries = {'light':[1,4], 'premium':[2], 'heritage':[3], 'pages':[5]}
for collection, images in galleries.items():
    pattern = r'(id: "'+collection+r'",[\s\S]*?imgs: )\[[\s\S]*?\]'
    sources = '[' + ', '.join(f'"fotokniga-za-vas-assets/supplied-{i}.jpg"' for i in images) + ']'
    fragment, count = re.subn(pattern, lambda m: m[1]+sources, fragment, count=1)
    assert count == 1, collection

assert re.search(r'<div class="form-card" id="form-card">[\s\S]*?<select id="f-plan"[\s\S]*?</select>\s*</div>', fragment).group() == form_before
assert re.search(r'<a class="btn" href="[^"]+" id="gift-go">', fragment).group() == gift_before
fragment = fragment.replace('<details>', '<details open>')
css = (base / 'fotokniga-za-vas-assets/revision-v2.css').read_text(encoding='utf-8')
fragment = fragment.replace('</style>', '\n' + css + '\n</style>', 1)
fragment = '<!-- ФЗВ: визуал и контент по PDF 1920 / 390. -->\n' + fragment
(base / 'fotokniga-za-vas-v2-fragment.html').write_text(fragment, encoding='utf-8')

# Use the existing page shell; keep its header, navigation and footer intact.
page = (base / 'fotokniga-za-vas.html').read_text(encoding='utf-8')
start = page.index('<link rel="stylesheet"', page.index('<div class="content-html-source">'))
schema = page.index('<script type="application/ld+json">', start)
end = page.index('</script>', schema) + len('</script>')
page = page[:start] + fragment + page[end:]
page = page.replace('<meta name="viewport"', '<meta name="robots" content="noindex, nofollow">\n  <meta name="description" content="Соберем фотокнигу из ваших фотографий: коллекции, стоимость макета и заявка на сборку COUTURE BOOK.">\n  <meta name="viewport"')
(base / 'fotokniga-za-vas-v2.html').write_text(page, encoding='utf-8')
print('Built fotokniga-za-vas-v2.html and CMS fragment')

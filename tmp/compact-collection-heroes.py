from pathlib import Path
import re
root=Path(__file__).resolve().parents[1]
data={
 'premium-collection':['Роскошная фотокнига для значимых событий, историй и эмоций.','Тканевый переплет, 80 страниц и коллекционный шубер.'],
 'kollekciya-klassika':['Классический переплет на нитку и тканевая обложка с тиснением.','Матовые страницы и персональное оформление.'],
 'heritage-collection':['Фолиант для самых ценных кадров и семейного наследия.','22 фотографии в паспарту, ручной переплет и премиальная упаковка.'],
 'kollekciya-minimalizm':['Лаконичная фотокнига для любимых кадров из камеры и смартфона.','Фотообложка, формат 22,5×30 см и сшитый переплет.'],
 'kollekciya-light':['Любимые фотографии в формате стильного журнала.','Lifestyle, Gloss и Zinbook — для повседневных историй, свадеб и поездок.'],
 'photocards':['Личные фотографии в классическом стиле — для интерьера и подарка.','С паспарту или без: 10 или 12 кадров в подарочной упаковке.'],
}
for route,(intro,bullet) in data.items():
 p=root/f'pages/collections/{route}.html';s=p.read_text('utf-8')
 a=s.index('<section class="cb-collection-hero"');b=s.index('</section>',a)
 hero=s[a:b]
 hero=hero.replace('<p>','<p class="cb-collection-desktop-copy">',1).replace('<ul>','<ul class="cb-collection-desktop-copy">',1)
 end=hero.rindex('</div>')
 hero=hero[:end]+f'<p class="cb-collection-mobile-copy">{intro}</p>\n<ul class="cb-collection-mobile-copy">\n<li>{bullet}</li>\n</ul>\n'+hero[end:]
 s=s[:a]+hero+s[b:]
 p.write_text(s,encoding='utf-8')
print('Added compact mobile heroes; full PDF copy remains on desktop and in the page content.')

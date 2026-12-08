from pathlib import Path
from bs4 import BeautifulSoup
import json,re,html
root=Path('.')
def read(p):return Path(p).read_text(encoding='utf-8')
def img(i,alt,extra=''):
 p=next(Path('status-assets').glob(f'pdf-image-{i}.*'));return f'<img src="{p.as_posix()}" alt="{alt}" {extra}>'
def heading(k,h,p=''):
 return f'<header class="st-heading"><p class="st-kicker">{k}</p><h2>{h}</h2>'+ (f'<p>{p}</p>' if p else '')+'</header>'
s=BeautifulSoup(read('output/status-import/status-original.html'),'html.parser')
cards=[]
for c in s.select('.category-block'):
 a=c.select_one('a'); title=c.select_one('img').get('alt','');cards.append({'url':'https://couturebook.ru'+a['href'],'title':title,'html':str(c)})
Path('output/status-import/products.json').write_text(json.dumps(cards,ensure_ascii=False,indent=2),encoding='utf-8')
def card(name,i,slug,leather=False):
 return f'<article class="st-product"><a href="https://couturebook.ru/produkciya/{slug}">{img(i,"Фотокнига "+name,"loading=\"lazy\"")}<p class="st-kicker">Статус · Status {"Leather" if leather else "Color"}</p><h3>{name}</h3></a><p>Фотокнига в твердой {"обложке с тиснением" if leather else "составной обложке с большим фото"}</p><p>22,5×30, 25×25 см · от 20 до 50 стр.</p><p class="st-price">от {"7 900" if leather else "7 400"} ₽</p></article>'
# Product destinations come from the exported CMS, matched by visible product name.
def slug(name):
 for c in cards:
  if name.lower() in c['title'].lower():return c['url'].rsplit('/',1)[1]
 raise ValueError(name)
products=[('Вместе',3,True),('Летопись',16,True),('Семья',11,True),('Wedding',13,True),('Счастье',18,True),('Юбилей',9,True),('Orange',7,False),('Azure',15,False),('Noir',8,False),('Almond',10,False),('Tomato',6,False),('Saffron',5,False)]
head='<link rel="stylesheet" href="status.css">\n<div class="st-page">\n'
head+='<section class="st-hero">'+img(14,'Фотокнига Статус в обложке из экокожи','fetchpriority="high"')+'<div class="st-hero-copy"><p class="st-kicker">Коллекция Статус · Status</p><h1>Соберите <em>главные истории</em> жизни<br>в престижной книге</h1><p>Фотографии становятся особенно ценными, когда складываются в цельную историю — о семье, путешествии, важном событии или личном этапе. Бренд COUTURE BOOK создал коллекцию Статус | Status для тех, кто выбирает премиальный формат фотокниги и современную эстетику печатного издания</p><ul><li>Качественная печать, переплет лэйфлэт и лаконичный дизайн помогают собрать важные воспоминания в личный архив.</li><li>Производство находится в Москве — каждый готовый альбом проходит контроль качества и бережно доставляется по всей России</li></ul></div></section>'
head+=heading('Личная фотогалерея','Важные кадры в <em>личной</em> фотокниге','Любое важное событие заслуживает того, чтобы стать книгой. В COUTURE BOOK мы доводим это до совершенства: премиальная бумага, ручной переплет и бережная помощь с макетом — от первого снимка до подарочной упаковки. Такой подарок не меркнет со временем: к нему возвращаются всей семьей, год за годом')
head+='<div class="st-gallery">'+''.join('<figure>'+img(i,a,'loading="lazy"')+f'<figcaption>{t}</figcaption></figure>' for i,a,t in [(1,'Семья с фотокнигой','Неповторимые ощущения: фотографии на этих страницах обретают голос и становятся вашей личной историей'),(0,'Свадебная фотокнига','Долговечные моменты: больше чем цифровой файл — это настоящий арт-объект для вашего семейного наследия'),(2,'Мама с ребенком','Осязаемые прикосновения: живые письма в будущее, чтобы передать самое ценное детям и внукам'),(4,'Девушка с книгой','Эстетические впечатления: в особых деталях раскрывается настоящая красота')])+'</div>'
head+='<section class="st-manifesto">'+heading('Важно не потерять','Большие <em>кадры</em>, напечатанные на текстурной <em>бумаге</em><br>в книге <em>ручного переплета</em>. Ощущение веса, шероховатость страниц и глубина цвета — это невозможно передать через экран. Это <em>истории</em> в ваших руках')+'</section>'
head+=heading('Для архива и наследия','Выберите <em>дизайн</em> вашей фотокниги')+'</div>'
catalog='<section class="st-page st-catalog" id="status-catalog" aria-label="Каталог коллекции Статус"><div class="st-products">'+''.join(card(n,i,slug(n),l) for n,i,l in products)+'</div></section>'
foot='<div class="st-page">'
foot+='<section class="st-steps">'+heading('Создавайте с нами','Три шага до <em>готовой</em> фотокниги')+'<ol class="st-step-grid st-wrap">'
for n,t,p,url,label in [('01','Подготовьте фотографии','Начните собирать кадры в отдельные папки — по событиям, путешествиям и семейным встречам. Так выбрать фотографии для книги будет легче','#status-events','Идеи для фотокниги'),('02','Доверьте создание нам','Хотите получить готовую фотокнигу без лишних хлопот? Оставьте заявку и отправьте фотографии — мы соберем их в цельное издание','#zayavka','Оставить заявку'),('03','Создайте фотокнигу самостоятельно','Подарите себе время для любимых фотографий. Выберите оформление и создайте издание в своем стиле. ИИ-помощник сделает процесс легче','#status-catalog','Выбрать фотокнигу')]:
 foot+=f'<li><span>{n}</span><h3>{t}</h3><p>{p}</p><a href="{url}">→ {label}</a></li>'
foot+='</ol></section>'+heading('Услуга «Соберем за вас»','Коллекция Статус и <em>услуга</em> специалиста','Все детали уже продуманы — от переплета и формата до материалов, оформления и декора, соединенных в единой эстетике. Выберите близкую вам тему и доверьте сборку макета нам: специалист превратит ваши фотоснимки в гармоничную фотокнигу')
foot+='<section class="st-service">'+img(17,'Создание макета фотокниги в онлайн-редакторе','loading="lazy"')+'<div><table><thead><tr><th>Коллекция</th><th>Кол-во страниц</th><th>Цена с услугой</th></tr></thead><tbody><tr><td>Статус | Status Leather</td><td>20–50</td><td>от 13 590 ₽</td></tr><tr><td>Статус | Status Color</td><td>20–50</td><td>от 13 190 ₽</td></tr></tbody></table><p>Макет фотокниги подготовит специалист, согласует с вами, затем передаст его в ваш личный кабинет.</p><a class="st-button" href="#zayavka">Оставить заявку</a></div></section>'
r=BeautifulSoup(read('pages/soberem-za-vas.html'),'html.parser').select_one('.cb-request')
foot+=str(r)
foot+='<section class="st-events" id="status-events">'+heading('Для вашей фотохроники','События <em>жизни</em>','Свадьба, первый год малыша, большое путешествие, юбилей — у каждого события своя история. Выберите повод, и мы подскажем, какая фотокнига подойдет')+'<div class="st-event-grid st-wrap">'
for title,desc,items in [('Свадьба','История вашей пары — от первого свидания до медового месяца',['Love Story','Свадьба','Предложение руки и сердца','Медовый месяц']),('Семья','Важные события года, фотосессии, торжественные обеды и встречи всей семьей',['Семейная фотосессия','Итоги года','Семейная встреча','Семейный архив']),('Дети','Год, за который ребенок вырос, — страница за страницей',['Беременность','Первый год жизни','Юность','Детский сад и школа']),('Праздники','Вечера, которые хочется пережить еще раз',['Новый год и Рождество','День рождения','Для нее (День матери / 8 марта)','Годовщина']),('Путешествия','Маршруты года и новые главы жизни',['Большое путешествие','Поездка на море','Путешествие с друзьями','Уик-энд вместе'])]:
 foot+=f'<article><h3>{title}</h3><p>{desc}</p>'+''.join(f'<a href="#status-catalog">{x}<span aria-hidden="true">→</span></a>' for x in items)+'</article>'
foot+='</div></section>'+heading('Для семьи и в подарок','Фотокнига для <em>любого</em> события')+'<div class="st-featured">'+''.join(card(n,i,slug(n),l) for n,i,l in [products[8],products[7],products[3],products[4]])+'</div>'
foot+='<section class="st-certificate">'+img(12,'Подарочный сертификат Couture Book','loading="lazy"')+'<div><h2>Некоторые <em>впечатления</em> переживут <em>тренды</em><br>и смену гаджетов в телефоне</h2><p>Подарите любимым сертификат на фотокнигу. Владелец самостоятельно выберет фотографии и оформление для ценных воспоминаний — в книге ручной работы, которая станет частью интерьера</p><a class="st-button" href="https://couturebook.ru/sertifikaty">Подарить сертификат</a></div></section>'
home=BeautifulSoup(read('pages/index.html'),'html.parser'); community=home.select_one('.ny-community');foot+=str(community)
text=read('tmp/status/pdf-1.txt'); seo=text[text.index('Коллекция фотокниг Статус | Status'):].replace('\u2028',' ').replace('Читать далее','').strip()
foot+='<details class="st-seo st-wrap"><summary>Коллекция фотокниг Статус | Status — читать далее</summary><div>'+''.join('<p>'+html.escape(p.replace('\n',' '))+'</p>' for p in re.split(r'\n\s*\n',seo))+'</div></details></div><script defer src="status.js"></script>'
# Format markup structure while leaving script/style contents intact.
def format_markup(s):
 soup=BeautifulSoup(s,'html.parser');return soup.prettify(formatter='minimal')
source='<div class="content-html-source">\n<!-- BEGIN HEAD SECTION -->\n'+head+'\n<!-- END HEAD SECTION -->\n<!-- BEGIN LOCAL CATALOG SNAPSHOT -->\n'+catalog+'\n<!-- END LOCAL CATALOG SNAPSHOT -->\n<!-- BEGIN FOOT SECTION -->\n'+foot+'\n<!-- END FOOT SECTION -->\n</div>'
# Use project formatter in a later step, to preserve inline text spacing.
Path('pages/status.html').write_text(source,encoding='utf-8')
meta=json.loads(read('pages.json'));meta['status.html']={'title':'Коллекция Статус | Status — Couture Book','heading':'Статус','showHeading':False,'description':'Коллекция фотокниг Статус: обложки из экокожи и с фотографией, переплет лэйфлэт. Создайте книгу самостоятельно или доверьте макет специалисту.'};Path('pages.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')

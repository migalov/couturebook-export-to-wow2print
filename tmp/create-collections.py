from pathlib import Path
from html import escape
import json, re, io
import pymupdf as fitz
from PIL import Image
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
base = (ROOT/'pages/collections/status.html').read_text('utf-8')
head = base.split('<!-- BEGIN HEAD SECTION -->')[1].split('<!-- END HEAD SECTION -->')[0]
foot = base.split('<!-- BEGIN FOOT SECTION -->')[1].split('<!-- END FOOT SECTION -->')[0]
catalog_data = json.loads((ROOT/'fotoknigi-collections.json').read_text('utf-8'))
settings = json.loads((ROOT/'pages.json').read_text('utf-8'))

DATA = {
 'premium': dict(name='Премиум', english='Premium', tag='premium-premium',
  title='Сохраняем значимые<br><em>события и эмоции</em>',
  intro='Для тех, кто хочет сохранить значимые истории и события в современной роскошной фотокниге, получить уникальное эмоциональное и эстетическое впечатление',
  bullets=['Современный дизайн и концепт: гармония цвета и материалов обложки, форзаца, упаковки, тиснения', 'Тактильное удовольствие: матовая дизайнерская бумага, тканевый переплет, персональное тиснение', 'Твердый переплет из ткани и раскрытие разворота на 180°', 'Коллекционный шубер для удобного хранения и эффектной распаковки'],
  order=['premium-stories-about-us','premium-simple-stories','premium-love-in','premium-happy-days','premium-our-wedding-biege','premium-our-wedding-white','premium-our-wedding-silver'],
  service=[['Премиум | Premium Plain','80','от 11 980 ₽'],['Премиум | Premium Pearl','80','от 12 980 ₽']],
  description='Коллекция Премиум: тканевые обложки с фотоокном, дизайнерская бумага, 80 страниц и коллекционный шубер.'),
 'classic': dict(name='Классика', english='Classic', tag='klassika-classic',
  title='<em>Вечная</em> классика<br>в <em>современном</em> виде',
  intro='Классический переплет на нитку с тканевой обложкой и тиснением — как мамин фотоальбом в современном оформлении',
  bullets=['Матовые плотные страницы раскрывают глубину цвета и усиливают выразительность кадров', 'Тактильные страницы, материалы и классическая эстетика усиливают красоту вашего события и трепетное ощущение воспоминаний', 'Авторская графика, подписи, тексты создают цельную, живую историю из фотоснимков', 'Персонализация обложки и коллекционный шубер для приятного ритуала распаковки и хранения'],
  order=['cbk-classic-emb6s','cbk-classic-emb7s','cbk-classic-emb8s','cbk-classic-emb9s','cbk-classic-emb10s','cbk-classic-emb11s','cbk-classic-tree','cbk-classic-365','cbk-classic-emb1','cbk-classic-emb2','cbk-classic-emb3','cbk-classic-emb4','cbk-classic-emb5'],
  service=[['Классика | Classic Textile','40–80','от 10 980 ₽'],['Классика | Classic Shades','40–80','от 12 480 ₽'],['Классика | Classic Family','120','от 16 980 ₽']],
  description='Коллекция Классика: переплет на нитку, тканевые обложки с тиснением, суперобложка или сливер с вашим фото.'),
 'heritage': dict(name='Наследие', english='Heritage', tag='nasledie-heritage',
  title='Все, что важно сохранить<br><em>вдумчиво и навсегда</em>',
  intro='Фолиант для самых ценных кадров, которые важно сохранить вдумчиво и навсегда. Идеально для семейного наследия',
  bullets=['Для небольших свадебных, семейных архивов, фотосессий с родителями и детьми', 'Фотографии в паспарту выглядят в книге как в галерее музея', 'Даже 22 фотографии выглядят эффектно как полноценный семейный архив и роскошный подарок', 'Люксовые переплетные материалы и натуральные ткани, дизайнерские бумаги и ручной твердый переплет создают ощущение времени и подлинной ценности', 'Премиальная упаковка, чтобы сохранить вашу реликвию для будущих поколений'],
  order=['heritage-1','heritage-3','heritage-2','heritage-5','heritage-4'],
  service=[['Наследие | Heritage Foto','22','от 29 980 ₽'],['Наследие | Heritage Nature','22','от 34 980 ₽']],
  description='Коллекция Наследие: фотокниги с паспарту, 22 страницы, натуральные ткани, ручной переплет и премиальная упаковка.'),
 'minimalism': dict(name='Минимализм', english='Minimalism', tag='minimalizm-minimalism',
  title='Для тех, кто любит<br><em>лаконичный дизайн</em>',
  intro='Для тех, кто любит лаконичный дизайн и хочет сохранить фотографии из камеры и смартфона, не потерять их в цифровых галереях',
  bullets=['Минималистичная эстетика фотообложек не отвлекает от главного — ваших фотографий. Современные дизайны с тиснением фольгой дополняют стиль', 'Новый формат 225×300 мм — больше воздуха и пространства для каждого кадра', 'Классический сшитый переплет — ощущение настоящей книги, а не просто фотоальбома'],
  order=['cbk-mini-1','cbk-mini-2','cbk-mini-3','cbk-mini-4','cbk-mini-5','cbk-mini-7','cbk-mini-8','cbk-mini-9','cbk-mini-6'],
  service=[['Минимализм | Minimalism Foto','40–80','от 8 980 ₽'],['Минимализм | Minimalism Foto & Foil','40–80','от 10 980 ₽']],
  description='Коллекция Минимализм: лаконичные фотообложки, тиснение фольгой, сшитый переплет и формат 22,5×30 см.'),
 'light': dict(name='Легкая', english='Light', tag='legkaya-light',
  title='<em>Легкая и выразительная,</em><br>как сама жизнь',
  intro='Журналы для тех, кто хочет хранить важные события и снимки в формате стильного журнала — чтобы любимые фотографии выглядели как настоящая история',
  bullets=['Сдержанный Lifestyle — для повседневных кадров', 'Глянцевый Gloss — для свадеб и подарка подруге', 'Компактный Zinbook — для ярких поездок и коротких историй', 'Современная эстетика европейских и модных журналов'],
  order=['kshs-lifestyle-bg','kshs-lifestyle-red','kshs-lifestyle-dg','kshs-lifestyle-tp','kshs-lifestyle-sky','kshs-honeymoon','kshs-woman','kshs-wedding','kshs-lf','kshs-mf','kshs-tf','kshs-hf','kshs-travel'],
  service=[['Легкая | Light Zinbook','28','от 3 180 ₽'],['Легкая | Light Gloss','48','от 5 680 ₽'],['Легкая | Light Lifestyle','64','от 6 980 ₽']],
  description='Коллекция Легкая: фотожурналы Lifestyle, Gloss и Zinbook в мягком переплете для повседневных кадров, свадеб и путешествий.'),
 'photocards': dict(name='Фотокарточки', english='Photographs',
  title='Ваши фотографии<br>в <em>классическом</em> стиле',
  intro='Для тех, кто хочет оформить фотографии в классическом стиле — чтобы любые цифровые файлы выглядели как музейное произведение',
  bullets=['Всего 10 или 12 фото в комплекте', 'Фотография в паспарту как в музее', '2 варианта — с паспарту или без, 6 форматов', 'Быстрое и стильное оформление подарка или любимых снимков', 'Подарочная упаковка в комплекте: распаковка как часть впечатления'],
  order=['fotokartochki-s-paspartu-cbk','fotokartochki-cbk','fotokartochka-s-paspartu-cbk','fotokartochka-cbk'],
  service=[['Фотокарточки с паспарту','10','от 9 390 ₽'],['Фотокарточки без паспарту','12','от 8 640 ₽']],
  description='Фотокарточки с паспарту и без: комплекты в подарочной упаковке, отдельные фотографии с подставкой, авторские открытки и арт-открытки.')
}

def image_asset(doc, xref, target, max_width=1400):
 target=ROOT/target; target.parent.mkdir(parents=True,exist_ok=True)
 image=Image.open(io.BytesIO(doc.extract_image(xref)['image'])).convert('RGB')
 image.thumbnail((max_width,max_width*2),Image.Resampling.LANCZOS)
 image.save(target,'WEBP',quality=87,method=6)
 return image.size

def spec(key, slug):
 if key=='premium':return '22,5×30 см · 80 стр.'
 if key=='heritage':return ('25×35' if slug in ['heritage-4','heritage-5'] else '21×30')+' см · 22 стр.'
 if key in ['classic','minimalism']:return '22,5×30 см · '+('120 стр.' if slug in ['cbk-classic-tree','cbk-classic-365'] else 'от 40 до 120 стр.')
 if key=='light':return '15,5×22 см · 28 стр.' if slug in ['kshs-lf','kshs-mf','kshs-tf','kshs-hf'] else '22×28 см · '+('64' if 'lifestyle' in slug else '48')+' стр.'
 return {'fotokartochki-s-paspartu-cbk':'6 форматов · 10 шт.','fotokartochki-cbk':'6 форматов · 12 шт.'}.get(slug,'210×300 мм · 1 шт.')

def label(key,slug):
 root=DATA[key]['name']+' · '+DATA[key]['english']
 if key=='premium':return root+(' Pearl' if 'our-wedding' in slug else ' Plain')
 if key=='heritage':return root+(' Nature' if slug in ['heritage-4','heritage-5'] else ' Foto')
 if key=='classic':return root+(' Family' if slug in ['cbk-classic-tree','cbk-classic-365'] else ' Shades' if slug.endswith('s') else ' Textile')
 if key=='minimalism':return root+(' Foto & Foil' if slug[-1] in '789' else ' Foto Frame' if slug.endswith('6') else ' Foto')
 if key=='light':return root+(' Lifestyle' if 'lifestyle' in slug else ' Gloss' if slug in ['kshs-honeymoon','kshs-woman','kshs-wedding'] else ' Magazine' if slug=='kshs-travel' else ' Zinbook')
 return 'Комплект фотокарточек · Set of Photocards' if 'fotokartochki-' in slug else 'Фотокарточка · Photocard'

def heading(kicker,title,text=''):
 return f'<header class="cb-collection-heading">\n<p class="cb-collection-kicker">{kicker}</p>\n<h2>{title}</h2>\n'+(f'<p>{text}</p>\n' if text else '')+'</header>'

def card_html(slug,meta,image,price,details):
 url='https://couturebook.ru/produkciya/'+slug
 return f'''<article class="widget-products__item category-block">
 <div class="widget-products__item-image">
  <a href="{url}" aria-label="{escape(meta['shortTitle'],quote=True)}">
   <div class="position-relative card-image"><img src="{image}" alt="{escape(meta['description'],quote=True)}" loading="lazy" width="780" height="780"></div>
  </a>
  <a class="category-title" href="{url}">{escape(meta['shortTitle'])}</a>
 </div>
 <div class="additional-description-wrapper">
  <p class="additional-description">{details}</p>
  <div class="product-min-price-container"><span class="text-3">от </span><span class="price text-3">{price}</span></div>
 </div>
</article>'''

def format_html(s):
 # Format structure only. Preserve inline phrases, script strings and attribute values.
 raw=[]
 def hold(m):
  raw.append(m[0]); return f'\n@@RAW{len(raw)-1}@@\n'
 s=re.sub(r'<(style|script)\b[^>]*>[\s\S]*?</\1>',hold,s)
 s=re.sub(r'\n[ \t]+','\n',s)
 s=re.sub(r'>[ \t\r\n]+<','>\n<',s)
 lines=[]; depth=0
 block=re.compile(r'^<(div|section|header|article|figure|picture|ol|ul|table|thead|tbody|tr|form|details|nav)\b')
 close=re.compile(r'^</(div|section|header|article|figure|picture|ol|ul|table|thead|tbody|tr|form|details|nav)>')
 for line in s.strip().split('\n'):
  line=line.strip()
  if not line:continue
  if close.match(line):depth=max(0,depth-1)
  if line.startswith('@@RAW'):
   chunk=raw[int(line[5:-2])]
   lines.append('\n'.join('\t'*depth+x for x in chunk.splitlines()))
  else:lines.append('\t'*depth+line)
  m=block.match(line)
  if m and not re.search(r'</'+m[1]+r'>\s*$',line):depth+=1
 return '\n'.join(lines)+'\n'

manifest={}
for key,d in DATA.items():
 p=next(p for p in Path('G:/Downloads').glob('*.pdf') if (key.upper() in p.name if key!='photocards' else '_RED' in p.name))
 doc=fitz.open(p); page=doc[0]; imgs=page.get_image_info(xrefs=True)
 directory=f'collection-assets/{key}'
 image_asset(doc,imgs[0]['xref'],directory+'/hero.webp')
 gallery=[im for im in imgs if im['bbox'][1]<2319 and im['bbox'][3]>1653]
 gallery=sorted(gallery,key=lambda im:im['bbox'][0])
 assert len(gallery)==4,(key,len(gallery))
 for i,im in enumerate(gallery):image_asset(doc,im['xref'],directory+f'/gallery-{i+1}.webp',900)
 product_images=[im for im in imgs if 2800<im['bbox'][1]<5500 and 380<im['bbox'][2]-im['bbox'][0]<400 and 380<im['bbox'][3]-im['bbox'][1]<400]
 # Rows differ by one point in some source PDFs; group before sorting by x.
 product_images=sorted({(im['xref'],round(im['bbox'][0]),round(im['bbox'][1])):im for im in product_images}.values(),key=lambda im:(round(im['bbox'][1]/20),im['bbox'][0]))
 count=len(d['order'])
 if key!='photocards':assert len(product_images)==count,(key,len(product_images),count)
 for i,im in enumerate(product_images):image_asset(doc,im['xref'],directory+f'/product-{i+1}.webp',780)
 if key=='photocards':
  soup=BeautifulSoup((ROOT/'tmp/pdfs/collections/photocards-live.html').read_text('utf-8'),'html.parser')
 else:soup=BeautifulSoup((ROOT/f"output/fotoknigi-filter-update/ajax-2026-12-03-{d['tag']}.html").read_text('utf-8'),'html.parser')
 cards={}
 for c in soup.select('.category-block'):
  a=c.select_one('.category-title'); price=c.select_one('.price')
  if a and price:cards[a['href'].rsplit('/',1)[-1]]=(c,a,price)
 metas={}; markup=[]
 for i,slug in enumerate(d['order']):
  c,a,price=cards[slug]
  path='/produkciya/'+slug
  meta=dict(catalog_data['products'].get(path,{}))
  if key=='photocards':
   meta={'shortTitle':['Фотокарточки с паспарту','Фотокарточки без паспарту','Фотокарточка с паспарту','Фотокарточка без паспарту'][i], 'description':['Комплект фотокарточек с паспарту в упаковке','Комплект фотокарточек без паспарту в упаковке','Фотокарточка с паспарту в упаковке','Фотокарточка без паспарту с подставкой'][i]}
  meta['shortTitle']=meta['shortTitle'].strip('«»')
  if key=='light':
   meta['shortTitle']=re.sub(r'^(Lifestyle|Gloss|Zinbook) ','',meta['shortTitle'])
   if slug=='kshs-travel':meta['shortTitle']='Travel'
  if slug=='premium-happy-days':meta['shortTitle']='Happy Days'
  if slug=='premium-our-wedding-biege':meta['shortTitle']='Our Wedding Beige'
  if slug=='heritage-4':meta['shortTitle']='Warm'
  if slug=='heritage-5':meta['shortTitle']='Grey'
  meta['collectionLabel']=label(key,slug);meta.pop('collection',None)
  metas[path]=meta
  price_number=int(float(price.get_text('',strip=True).replace(' ','').replace('\xa0','').replace(',','.')))
  markup.append(card_html(slug,meta,directory+f'/product-{i+1}.webp',f'{price_number:,}'.replace(',',' '),spec(key,slug)))
 config={'hideFilters':True,'layout':{'desktop':{'columns':4,'rowGap':42,'columnGap':20},'wide':{'columns':4,'rowGap':48,'columnGap':24},'tablet':{'columns':3,'rowGap':42,'columnGap':20},'mobile':{'columns':2,'rowGap':24,'columnGap':16}},'collectionLabel':d['name']+' · '+d['english'],'recommendedOrder':list(metas),'products':metas}
 h=head
 h=h.replace('<script src="catalog-assets/code.jquery.com/jquery-3.6.0.min.js"></script>','')
 h=h.replace('<link rel="stylesheet" href="collection.min.css">','<link rel="stylesheet" href="collection.min.css">\n<link rel="stylesheet" href="collection-pages.css">')
 h=re.sub(r'<section class="cb-collection-hero"[\s\S]*?</section>',f'''<section class="cb-collection-hero" id="cb-hero-main">
 <picture><img src="{directory}/hero.webp" alt="{escape(d['name'])}: {escape(BeautifulSoup(d['title'],'html.parser').get_text(' '))}" fetchpriority="high" width="1400" height="1243"></picture>
 <div class="cb-collection-hero-copy" tabindex="0" role="region" aria-label="О коллекции {d['name']}">
  <p class="cb-collection-kicker">{('Коллекция ' if key!='photocards' else '')+d['name']} · {d['english']}</p>
  <h1>{d['title']}</h1>
  <p>{d['intro']}</p>
  <ul>{''.join('<li>'+b+'</li>' for b in d['bullets'])}</ul>
 </div>
</section>''',h,count=1)
 gallery_index=iter(range(1,5))
 h=re.sub(r'<img src="[^"]+"([^>]*loading="lazy"[^>]*)>',lambda m:f'<img src="{directory}/gallery-{next(gallery_index)}.webp"{m[1]}>',h)
 h=re.sub(r'<script type="application/json" id="cb-collection-catalog-settings">[\s\S]*?</script>','<script type="application/json" id="cb-collection-catalog-settings">\n'+json.dumps(config,ensure_ascii=False,indent='\t')+'\n</script>',h)
 f=foot.replace('Коллекция Статус и','Коллекция '+d['name']+' и')
 rows='\n'.join('<tr>'+''.join('<td>'+escape(v)+'</td>' for v in row)+'</tr>' for row in d['service'])
 f=re.sub(r'<tbody>[\s\S]*?</tbody>','<tbody>\n'+rows+'\n</tbody>',f,count=1)
 # Use the PDF's shared images locally rather than a different collection's media.
 shared=ROOT/'collection-assets/shared'; shared.mkdir(exist_ok=True,parents=True)
 service=next(im for im in imgs if im['bbox'][0] in (2,2.0) and im['bbox'][1]>2600)
 image_asset(doc,service['xref'],'collection-assets/shared/service.webp',1200)
 certificate=next(im for im in imgs if im['bbox'][0]==0 and im['bbox'][1]>8000)
 image_asset(doc,certificate['xref'],'collection-assets/shared/certificate.webp',1200)
 f=re.sub(r'(<section class="cb-collection-service">\s*)<picture>[\s\S]*?</picture>',r'\1<picture><img src="collection-assets/shared/service.webp" alt="Сборка макета в онлайн-редакторе" loading="lazy" width="1200" height="2133"></picture>',f,count=1)
 f=re.sub(r'(<section class="cb-collection-certificate">\s*)<picture>[\s\S]*?</picture>',r'\1<picture><img src="collection-assets/shared/certificate.webp" alt="Подарочный сертификат Couture Book" loading="lazy" width="1200" height="800"></picture>',f,count=1)
 # Replace copied Status SEO with facts belonging to this collection.
 seo=f'''<div class="cb-seo"><div class="cb-seo-wrap"><div class="cb-seo-column">
 <h2>{('Коллекция '+d['name']+' | '+d['english']) if key!='photocards' else 'Фотокарточки с паспарту и без'}</h2>
 <p>{d['intro']}</p>
 <p>{' '.join(d['bullets'])}</p>
 </div><div class="cb-seo-column"><h2>Как оформить заказ</h2>
 <p>Выберите оформление в каталоге и откройте страницу фотопродукта. Загрузите фотографии в онлайн-редактор и создайте свой макет.</p>
 <p>Если вам нужна помощь со сборкой, оставьте заявку на услугу «Соберем за вас». Специалист подготовит макет и согласует его с вами перед печатью.</p>
 </div></div></div>'''
 f=f[:f.index('<div class="cb-seo">')]+seo+'\n</div>\n<script defer src="collection.min.js"></script>\n'
 middle='<div class="bg-content-site"><div class="container"><div class="row"><div class="col-sm-12"><div class="widget-products"><div class="widget-products__items">\n'+'\n'.join(markup)+'\n</div></div></div></div></div></div>'
 if key=='photocards':
  h=h.replace('Личная фотогалерея','Галерея из фотоснимков').replace('Важные кадры в\u00a0<em>личной</em> фотокниге','Личные <em>кадры</em> как часть интерьера')
  h=re.sub(r'(<header class="cb-collection-heading">[\s\S]*?<h2>Личные[\s\S]*?</h2>\s*)<p>[\s\S]*?</p>',r'\1<p>Любимым кадрам — музейное обрамление. Оформите личные фотографии в классическом стиле: с паспарту или без. Быстро и стильно — для подарка или для души. А подарочная упаковка в комплекте делает саму распаковку частью впечатления.</p>',h,count=1)
  h=re.sub(r'<section class="cb-collection-manifesto">[\s\S]*?</section>','<section class="cb-collection-manifesto">'+heading('Быстро и со вкусом','Стильное оформление подарка из любимых снимков.<br>В комплекте — подарочная упаковка, чтобы распаковка стала удовольствием')+'</section>',h,count=1)
  h=h.replace('Выберите <em>дизайн</em> вашей фотокниги','Соберите личную <em>галерею</em> ваших воспоминаний')
  # These two blocks are intentionally absent from the photocards PDF.
  f=re.sub(r'<section class="cb-collection-events"[\s\S]*?(?=<section class="cb-collection-certificate">)','',f,count=1)
  f=f.replace('Коллекция Фотокарточки и','Фотокарточки и').replace('Кол‑во\u00a0страниц','Кол‑во фотографий')
  f=f.replace('Три шага до\u00a0<em>готовой</em> фотокниги','Три шага до <em>готовых</em> фотокарточек').replace('Создайте фотокнигу самостоятельно','Создайте фотокарточки самостоятельно').replace('→ Выбрать фотокнигу','→ Выбрать фотокарточки').replace('href="#cb-collection-events"','href="#cb-collection-catalog"').replace('→ Идеи для\u00a0фотокниги','→ Выбрать оформление')
  f=f.replace('Собрать <em>фотокнигу</em> с\u00a0помощью специалиста','Подготовить <em>фотокарточки</em> с помощью специалиста')
  f=f.replace('Макет фотокниги подготовит специалист, согласует с\u00a0вами, затем передаст его в\u00a0ваш личный кабинет.','Выберите вариант по вкусу: 10 или 12 фотографий. Макет подготовит специалист, согласует с вами, затем передаст его в ваш личный кабинет.')
  post_order=['cbk-otkritki-2','cbk-otkritki-1','cbk-otkritki-4','art-cards','cbk-otkritki-6','cbk-otkritki-5','cbk-otkritki-7','cbk-otkritki-3']
  post_titles=['Берегиня','Алконост','Фараонка','Арт-открытки','Девочка Снежинка','Эгле','Щелкунчик','Елка']
  posts=[]
  for j,slug in enumerate(post_order):
   path='/produkciya/'+slug; meta={'shortTitle':post_titles[j],'collectionLabel':'Комплект открыток · Set of Art-cards' if j==3 else 'Открытка · Postcard','description':'Комплект арт-открыток в конверте' if j==3 else 'Авторская открытка'}
   metas[path]=meta; config['recommendedOrder'].append(path)
   posts.append(card_html(slug,meta,directory+f'/product-{j+5}.webp','900' if j==3 else '330','210×148 мм · 4/8/12/16 шт.' if j==3 else '105×148 мм · 1 шт.'))
  # Only metadata changes; CMS remains the owner of the actual product listing.
  h=re.sub(r'<script type="application/json" id="cb-collection-catalog-settings">[\s\S]*?</script>','<script type="application/json" id="cb-collection-catalog-settings">\n'+json.dumps(config,ensure_ascii=False,indent='\t')+'\n</script>',h)
  extra='<div class="cb-collection-page"><section class="cb-collection-manifesto">'+heading('Подарок со вкусом','<em>Комплемент</em> к подарку. Авторская графика,<br>дизайнерская <em>бумага</em>, деликатный блеск, тактильный конверт.<br>Финальный штрих, который делает сюрприз личным и завершенным')+'</section>'+heading('Для подарков и творчества','<em>Открытки и арт-открытки</em>','Открытки COUTURE BOOK с деликатным 3D-блеском, авторской графикой и тактильными конвертами — тот самый завершающий штрих к вашему подарку. Они делают сюрприз более личным и по-настоящему завершенным.')+'</div>'
  extra+='<div class="bg-content-site"><div class="container"><div class="row"><div class="col-sm-12"><div class="widget-products"><div class="widget-products__items">'+'\n'.join(posts)+'</div></div></div></div></div></div>'
  # Additional products belong to FOOT, after the first native CMS catalog.
  f=extra+f
 source='<div class="content-html-source">\n<!-- BEGIN HEAD SECTION -->\n'+h+'\n<!-- END HEAD SECTION -->\n'+middle+'\n<!-- BEGIN FOOT SECTION -->\n'+f+'\n<!-- END FOOT SECTION -->\n</div>'
 source=source.replace('\u0451','е').replace('\u0401','Е')
 source=source.replace('class="cb-collection-page"',f'class="cb-collection-page" data-collection="{key}"')
 (ROOT/f'pages/collections/{key}.html').write_text(format_html(source),encoding='utf-8')
 settings[key+'.html']={'title':('Коллекция '+d['name']+' | '+d['english'] if key!='photocards' else 'Фотокарточки с паспарту и без')+' — Couture Book','heading':d['name'],'showHeading':False,'description':d['description']}
 manifest[key]={'source':p.name,'products':len(d['order']),'postcards':8 if key=='photocards' else 0,'service':d['service']}
(ROOT/'pages.json').write_text(json.dumps(settings,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
(ROOT/'tmp/pdfs/collections/manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
print('Created six collection sources and extracted PDF image assets.')

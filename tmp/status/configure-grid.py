from pathlib import Path
from bs4 import BeautifulSoup
import json
p=Path('pages/status.html');s=p.read_text(encoding='utf-8');head,rest=s.split('<!-- END HEAD SECTION -->',1)
m=json.loads(Path('fotoknigi-collections.json').read_text(encoding='utf-8'));native=BeautifulSoup(Path('output/status-import/status-current.html').read_text(encoding='utf-8'),'html.parser')
paths=[a['href'] for a in native.select('.category-block .category-title')]
products={path:m['products'].get(path,{'collection':'status-status','shortTitle':'Status Вместе','description':'Фотокнига в\u00a0твердой обложке с\u00a0тиснением'}) for path in paths}
order=['/produkciya/status-tisnenie-2','/produkciya/status-tisnenie-3','/produkciya/status-tisnenie-5','/produkciya/status-tisnenie-1','/produkciya/status-tisnenie-6','/produkciya/status-tisnenie-7','/produkciya/status-combi-01','/produkciya/status-combi-02','/produkciya/status-combi-06','/produkciya/status-combi-03','/produkciya/status-combi-04','/produkciya/status-combi-05','/produkciya/status-tisnenie-4']
config={'hideFilters':True,'layout':{'desktop':{'columns':4,'rowGap':42,'columnGap':20},'wide':{'columns':4,'rowGap':48,'columnGap':24},'tablet':{'columns':3,'rowGap':42,'columnGap':20},'mobile':{'columns':2,'rowGap':24,'columnGap':16}},'collectionLabel':'Статус · Status','recommendedOrder':order,'products':products}
head+='\n\t<script type="application/json" id="status-catalog-settings">\n'+json.dumps(config,ensure_ascii=False,indent='\t')+'\n\t</script>\n'
css='''
		/* Hide native filter controls from outside the immutable catalog. */
		body:has(#status-catalog-settings) .bg-content-site > .container > .row { grid-template-columns:minmax(0,1fr); }
		body:has(#status-catalog-settings) .bg-content-site :is(.tags-block,.row > .col-sm-3),
		body:has(#status-catalog-settings) .heading-line .dynamic-button-container { display:none!important; }
		body:has(#status-catalog-settings) .widget-products { padding:0!important; }
		body:has(#status-catalog-settings) .widget-products .category-title::before { display:block; margin:0 0 6px; color:var(--color-bronze-dark); font:400 11px/1.5 Inter,sans-serif; letter-spacing:.12em; text-transform:uppercase; }
		body:has(#status-catalog-settings) .widget-products .category-title::after { display:block; color:#231f20; font:300 clamp(22px,1.95vw,30px)/1.13 var(--font-unique); }
		body:has(#status-catalog-settings) .widget-products .category-title:hover::after { color:#8b714e; }
		body:has(#status-catalog-settings) .widget-products .widget-products__item-image::after { display:block; margin:6px 0 0; color:#848381; font:400 13px/1.45 Inter,sans-serif; }
		@media(max-width:767px) {
			body:has(#status-catalog-settings) .widget-products .category-title::before { font-size:10px; letter-spacing:.08em; }
			body:has(#status-catalog-settings) .widget-products .category-title::after { font-size:22px; }
			body:has(#status-catalog-settings) .widget-products .widget-products__item-image::after { font-size:12px; }
		}
		@media(max-width:700px) {
			body:has(#status-catalog-settings) .widget-products .category-title::before { font-size:9px; }
			body:has(#status-catalog-settings) .widget-products .category-title::after { font-size:18px; line-height:1.2; }
			body:has(#status-catalog-settings) .widget-products .widget-products__item-image::after { line-height:1.5; }
		}
'''
head=head.replace('\t</style>',css+'\t</style>',1);p.write_text(head+'<!-- END HEAD SECTION -->'+rest,encoding='utf-8')

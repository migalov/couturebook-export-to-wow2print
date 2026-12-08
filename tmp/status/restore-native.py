from pathlib import Path
p=Path('pages/status.html');s=p.read_text(encoding='utf-8');remote=Path('output/status-import/status-current.html').read_text(encoding='utf-8')
head=s.split('<!-- BEGIN HEAD SECTION -->',1)[1].split('<!-- END HEAD SECTION -->',1)[0]
foot=s.split('<!-- BEGIN FOOT SECTION -->',1)[1].split('<!-- END FOOT SECTION -->',1)[0]
middle=remote.split('<!-- END HEAD SECTION -->',1)[1].split('<!-- BEGIN FOOT SECTION -->',1)[0]
head=head.replace('<h1>','<h2>').replace('</h1>','</h2>').replace('body:has(.st-cms)','body:has(.st-hero)')
head+='\n\t<div id="status-catalog"></div>\n'
# Dependencies belong to the editable HEAD; catalog markup/scripts stay verbatim.
head='\n\t<script src="catalog-assets/code.jquery.com/jquery-3.6.0.min.js"></script>\n'+head
css='''
		body:has(.st-hero) .widget-products .widget-products__items { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:42px 20px; margin:0; padding:0; }
		@media(min-width:1600px) { body:has(.st-hero) .widget-products .widget-products__items { gap:48px 24px; } }
		@media(max-width:1100px) { body:has(.st-hero) .widget-products .widget-products__items { grid-template-columns:repeat(3,minmax(0,1fr)); } }
		@media(max-width:767px) {
			body:has(.st-hero) .widget-products .widget-products__items { grid-template-columns:repeat(2,minmax(0,1fr)); gap:28px 16px; }
			body:has(.st-hero) .widget-products .category-title { font-size:22px; }
			body:has(.st-hero) .widget-products .additional-description { font-size:12px; }
			body:has(.st-hero) .widget-products .product-min-price-container .text-3 { font-size:15px; }
		}
		@media(max-width:700px) {
			body:has(.st-hero) .widget-products .widget-products__items { gap:24px 16px; }
			body:has(.st-hero) .widget-products .category-title { font-size:18px; line-height:1.2; }
			body:has(.st-hero) .widget-products .card-image { margin-bottom:12px!important; }
			body:has(.st-hero) .widget-products .product-tags { top:10px; left:10px; }
			body:has(.st-hero) .widget-products .product-tag { font-size:9px; }
		}
'''
head=head.replace('\t</style>',css+'\t</style>',1)
source='<div class="content-html-source">\n\t<div class="container content-html-source">\n\t\t<div style="margin: 15px auto">\n<!-- BEGIN HEAD SECTION -->'+head+'<!-- END HEAD SECTION -->'+middle+'<!-- BEGIN FOOT SECTION -->'+foot+'<!-- END FOOT SECTION -->\n\t\t</div>\n\t</div>\n</div>\n'
p.write_text(source,encoding='utf-8')
assert p.read_text(encoding='utf-8').split('<!-- END HEAD SECTION -->',1)[1].split('<!-- BEGIN FOOT SECTION -->',1)[0]==middle
Path('output/status-import/immutable-middle.html').write_text(middle,encoding='utf-8')
print('Remote middle copied verbatim; custom main catalog removed')

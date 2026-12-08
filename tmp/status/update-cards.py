from pathlib import Path
import re
p=Path('pages/status.html');s=p.read_text(encoding='utf-8')
start=s.index('\t\t.st-product {');end=s.index('\t\t.st-wrap {',start)
s=s[:start]+'''\t\t/* Product cards follow the photobook catalog typography and spacing. */
		.st-product { position:relative; display:flex; flex-direction:column; min-width:0; color:#231f20; }
		.st-product > a { display:block; }
		.st-product > a:hover { text-decoration:none; }
		.st-product img { aspect-ratio:1; object-fit:cover; background:#f3f3f3; margin-bottom:14px; }
		.st-page .st-product h3 { margin:0; color:#231f20; font-size:clamp(22px,1.95vw,30px); line-height:1.13; }
		.st-product > a:hover h3 { color:#8b714e; }
		.st-page .st-product .st-kicker { display:block; margin:0 0 6px; color:var(--color-bronze-dark); font:400 11px/1.5 Inter,sans-serif; letter-spacing:.12em; }
		.st-product > p:not(.st-price) { margin:6px 0 0; color:#848381; font:400 13px/1.45 Inter,sans-serif; }
		.st-product .st-price { margin:auto 0 0; padding-top:12px; color:#231f20; font:400 16px/1.5 var(--font-unique); }
		.st-product-badge { position:absolute; top:19px; left:16px; z-index:1; color:var(--color-bronze-dark); font:400 10px/1.5 Inter,sans-serif; letter-spacing:.13em; text-transform:uppercase; pointer-events:none; }
''' +s[end:]
s=s.replace('gap:44px 24px; width:min(1620px','gap:42px 20px; width:min(1620px')
# Replace the previous mobile card overrides with catalog breakpoints.
s=s.replace('\t\t .st-product h3 { font-size:24px; }\n','').replace('\t\t .st-product p { font-size:12px; }\n','').replace('\t\t .st-product .st-price { font-size:16px; }\n','')
responsive='''
		@media(min-width:1600px) { .st-products,.st-featured { gap:48px 24px; } }
		@media(max-width:1100px) { .st-products,.st-featured { grid-template-columns:repeat(3,minmax(0,1fr)); } }
		@media(max-width:767px) {
			.st-products,.st-featured { grid-template-columns:repeat(2,minmax(0,1fr)); gap:28px 16px; }
			.st-page .st-product h3 { font-size:22px; }
			.st-page .st-product .st-kicker { font-size:10px; letter-spacing:.08em; }
			.st-product > p:not(.st-price) { font-size:12px; }
			.st-product .st-price { font-size:15px; }
			.st-product-badge { top:10px; left:10px; }
		}
		@media(max-width:700px) {
			.st-products,.st-featured { gap:24px 16px; }
			.st-product img { margin-bottom:12px; }
			.st-page .st-product h3 { font-size:18px; line-height:1.2; }
			.st-page .st-product .st-kicker { font-size:9px; }
			.st-product > p:not(.st-price) { line-height:1.5; }
			.st-product-badge { font-size:9px; }
		}
'''
# Native CMS cards receive the same catalog styles, scoped to this collection page.
css=Path('fotoknigi.css').read_text(encoding='utf-8');native=css[css.index('.cb-fotoknigi .widget-products .category-block {'):css.index('.cb-fotoknigi .widget-products__items > p,')]
native=native.replace('.cb-fotoknigi','body:has(.st-cms)').replace('var(--catalog-ink)','#231f20').replace('var(--catalog-muted)','#848381')
s=s.replace('\t</style>',responsive+'\n'+''.join('\t\t'+line+'\n' for line in native.splitlines())+'\t</style>',1)
# Only show existing CMS badges, never manufacture a product status.
from bs4 import BeautifulSoup
original=BeautifulSoup(Path('output/status-import/status-original.html').read_text(encoding='utf-8'),'html.parser')
new_urls={c.select_one('a')['href'] for c in original.select('.category-block') if any(t.get_text(strip=True)=='Новинка' for t in c.select('.product-tag'))}
pattern=r'(<article class="st-product">)([\s\S]*?)(</article>)'
def badge(m):
 url=re.search(r'<a href="https://couturebook.ru([^"]+)"',m[2])
 return m[1]+ ('\n\t\t\t\t<span class="st-product-badge">Новинка</span>' if url and url[1] in new_urls else '')+m[2]+m[3]
s=re.sub(pattern,badge,s)
p.write_text(s,encoding='utf-8')
print('Updated product styles and existing novelty badges')

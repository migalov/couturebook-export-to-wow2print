from pathlib import Path
s=Path('output/collections-import/snapshots/photocards.html').read_text('utf-8')
i=s.index('widget-products-408');print(s[i-800:i]);print(s[s.index('widget-products-408',i+1)-50:s.index('widget-products-408',i+1)+200])

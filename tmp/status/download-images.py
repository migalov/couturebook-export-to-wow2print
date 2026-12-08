from pathlib import Path
import urllib.request
urls=['https://static0.wow2print.com/storage/1619/content/image/20552841496b12c8c8c08150.58992662.webp','https://static0.wow2print.com/storage/1619/content/image/3190263866b12c8c965bdb0.88691720.webp','https://static0.wow2print.com/storage/1619/content/image/14544671366b12c8c860a1a0.33002869.webp','https://static0.wow2print.com/storage/1619/content/image/250898276b12c8c703a9f6.49827723.webp','https://static0.wow2print.com/storage/1619/content/image/17805741236b12c8c647ae72.35721605.webp','https://static0.wow2print.com/storage/1619/content/image/3296916116b12c8c780af97.48630847.webp']
import concurrent.futures
folder=Path('tmp/status/new-images');folder.mkdir(exist_ok=True)
def get(item):
 i,url=item;data=urllib.request.urlopen(url).read();(folder/f'{i}.webp').write_bytes(data);return (i,len(data))
print(list(concurrent.futures.ThreadPoolExecutor(6).map(get,enumerate(urls))))
(folder/'urls.txt').write_text('\n'.join(urls),encoding='utf-8')

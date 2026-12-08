from pathlib import Path
import urllib.request,concurrent.futures
urls=['https://static0.wow2print.com/storage/1619/content/image/7349047196b0456dc673128.95444975.jpg','https://static0.wow2print.com/storage/1619/content/image/4918209316b040cd407c759.02214014.jpg']
def fetch(item):
 i,url=item;Path(f'tmp/status/new-images/service-{i}.jpg').write_bytes(urllib.request.urlopen(url).read());return i
print(list(concurrent.futures.ThreadPoolExecutor(2).map(fetch,enumerate(urls))))

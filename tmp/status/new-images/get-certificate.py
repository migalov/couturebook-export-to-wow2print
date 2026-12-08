from pathlib import Path
import urllib.request,concurrent.futures,pymupdf
urls=['https://static0.wow2print.com/storage/1619/content/image/19655324766b081a16d6c438.98283254.jpg','https://static0.wow2print.com/storage/1619/content/image/2160261036b081a164f4a37.57870138.jpg']
def fetch(item):
 i,url=item;data=urllib.request.urlopen(url).read();p=Path(f'tmp/status/new-images/certificate-{i}.jpg');p.write_bytes(data);im=pymupdf.Pixmap(data);return (i,im.width,im.height)
print(list(concurrent.futures.ThreadPoolExecutor(2).map(fetch,enumerate(urls))))

from pathlib import Path
import requests,pymupdf as pdf,concurrent.futures,sys,csv
base=Path('/tmp/prsarchive')
base.mkdir(exist_ok=True)
codes={1:'002019',9:'002022',14:'002020',22:'002141',27:'002021',5:'004004',11:'004013',18:'004003',24:'004012',31:'004002',38:'004011',69:'004005',2:'AIAGR',15:'AIAMF',28:'AIACF',64:'AIAIF'}
def url(i,y):
 c=codes[i]
 if c.startswith('AIA'):return f'https://www.aia-prs.com.my/content/dam/my-prs/en/docs/funds/{c}/FFS/{y}12_FFS_{c}.pdf'
 return f'https://www.eunittrust.com.my/pdf/Factsheets/{c}12{y}_fs.pdf'
def fetch(pair):
 i,y=pair
 f=base/f'{i}_{y}.pdf'
 if f.exists():return
 try:
    a=requests.get(url(i,y),timeout=25)
    if a.content.startswith(b'%PDF'):f.write_bytes(a.content)
    else:print(i,y,a.status_code,flush=True)
 except Exception as e:print(i,y,e)
if __name__=='__main__':
 with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    list(pool.map(fetch,[(i,y) for y in map(int,sys.argv[1:]) for i in codes if i not in (2,15,28,64)]))

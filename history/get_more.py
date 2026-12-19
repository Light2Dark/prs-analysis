from factsheets import *
import time
extra={52:'018058',29:'018054',68:'018055',53:'018068',3:'018052',67:'018059',16:'018053',66:'018056',6:'030008',19:'030009',32:'030010',12:'030011',25:'030012',39:'030013',78:'030049',62:'030050',8:'013021',21:'013022',34:'013023',76:'013046',77:'013047'}
def link(i,y,m):return f'https://www.eunittrust.com.my/pdf/Factsheets/{extra[i]}{m:02}{y}_fs.pdf'
def more(key):
 i,y,m=key
 f=base/f'more_{i}_{y}_{m:02}.pdf'
 if f.exists():return
 try:
    a=requests.get(link(i,y,m),timeout=20)
    if a.status_code==429:raise RuntimeError('throttled')
    if a.content.startswith(b'%PDF'):f.write_bytes(a.content)
    else:print(key,a.status_code,flush=True)
 except requests.RequestException:print('failed',key,flush=True)
 time.sleep(.6)
if __name__=='__main__':
 with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
    for y in [2025,2024,2023,2020,2021,2019,2022]:
        list(pool.map(more,[(i,y,m) for m in ([12,6] if y<=2022 else [12]) for i in extra]))
    for y in [2025,2024,2023]:
        list(pool.map(more,[(i,y,m) for m in range(1,12) for i in extra if (base/f'more_{i}_{y}_12.pdf').exists()]))

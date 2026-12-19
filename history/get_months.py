from factsheets import *
import time
def monthly(key):
 i,y,m=key
 path=base/f'{i}_{y}_{m:02}.pdf'
 if path.exists():return
 try:
    r=requests.get(url(i,y).replace('12'+str(y)+'_fs',f'{m:02}{y}_fs'),timeout=18)
    if r.status_code==429:raise RuntimeError('rate limited')
    if r.content.startswith(b'%PDF'):path.write_bytes(r.content)
    else:print(key,r.status_code,flush=True)
 except requests.RequestException:print('network',key,flush=True)
 time.sleep(.55)
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
 for y in (2025,2024,2023):
    list(pool.map(monthly,[(i,y,m) for m in range(1,12) for i in codes if codes[i][0]=='0']))

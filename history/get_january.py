from factsheets import *
def january(pair):
 i,y=pair
 path=base/f'{i}_{y}_jan.pdf'
 if path.exists():return
 r=requests.get(url(i,y).replace('12'+str(y)+'_fs','01'+str(y+1)+'_fs'),timeout=35)
 if r.content.startswith(b'%PDF'):path.write_bytes(r.content)
 else:print(i,y,r.status_code)
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
 list(pool.map(january,[(i,y) for y in range(2022,2018,-1) for i in codes if codes[i][0]=='0']))

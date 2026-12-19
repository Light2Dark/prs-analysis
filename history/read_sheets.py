from factsheets import *
from identity import verify
import re,datetime
def parse(i,y,m,p,link):
    doc=pdf.open(p)
    page=doc[-1]
    if not verify(i,page):raise ValueError("wrong title")
    s=' '.join(page.get_text(sort=True).split())
    ah=codes[i].startswith('002')
    date=datetime.date(y,m,1)
    if ah:
        annual=re.search(r'Fund (?:\(MYR\) )?(-?\d+\.\d+) (-?\d+\.\d+)',s)
        assert re.search(date.strftime('%B')+r' \d+,? '+str(y)+r'\*?|\d+ '+date.strftime('%B')+r',? '+str(y),s,re.I)
        rate=annual[2];monthly=annual[1]
    else:
        assert re.search(r'Launch to \d\d/'+date.strftime('%m/%Y'),s,re.I)
        rate=re.search(r'1 year (-?\d+\.\d+)',s,re.I)[1]
        monthly=re.search(r'1 month (-?\d+\.\d+)',s,re.I)[1]
    b=re.search(r'(?:MYR|RM)\s*([0-9.,]+)\s*million\s*(?:NAV Per Unit)?\s*/?\s*(?:MYR|RM)\s*([0-9.]+)',s,re.I)
    row=[i,date.strftime('%Y-%m'),rate,monthly,b[1].replace(',','') if b else '',b[2] if b else '',link]
    return row,s
with open('history/sheets.csv','w') as f:
 w=csv.writer(f);w.writerow(['id','month','trailing_1y','trailing_1m','aum_myr_m','nav','source'])
 for i,c in codes.items():
    if not c.startswith('0'):continue
    for y in range(2019,2026):
        for m in (range(1,13) if y>=2023 else [12]):
            path=base/(f'{i}_{y}_jan.pdf' if y<2023 else f'{i}_{y}.pdf' if m==12 else f'{i}_{y}_{m:02}.pdf')
            if not path.exists():continue
            link=url(i,y).replace('12'+str(y)+'_fs',(f'01{y+1}' if y<2023 else f'{m:02}{y}')+'_fs')
            try:
                row,s=parse(i,y,m,path,link);w.writerow(row)
                if y==2024 and m==12 and c.startswith('002'):
                    a=re.findall(r'Fund \(MYR\) (-?\d+\.\d+) (-?\d+\.\d+) (-?\d+\.\d+) (-?\d+\.\d+)',s)[-1]
                    assert '2023 2022 2021' in s and a[0]==row[2]
                    for year,v in [(2021,a[3]),(2022,a[2])]:w.writerow([i,f'{year}-12',v,'','','',link])
            except Exception as e:print(path,e)

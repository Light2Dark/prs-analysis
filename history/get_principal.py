import bs4,csv,datetime,requests,concurrent.futures,re
base='https://www.principal.com.my/en/'
def read(r):
    i=int(r['PPA_ID'])
    code={59:'ac4',70:'ai5'}.get(i,r['Fee_source'].split('/')[-1].split('?')[0])
    s=requests.Session()
    p=s.get(base+code,timeout=30);b=bs4.BeautifulSoup(p.text,'html.parser')
    print(i,code,b.title.get_text()[:66],flush=True)
    assert 'Class A' in b.title.text
    nid=b.select_one('.nid')['data-nid']
    nav=s.post(base+'get-nav-moment-data-my',data={'nid':nid,'schemeCode':'','fromDate':'','toDate':''},timeout=40).json()
    month={}
    for t in nav:
        d=datetime.date(t['ydate'],t['mdate']+1,t['ddate']).isoformat()
        if d<'2026-12':month[d[:7]]=[i,code,d,t['navValue']]
    dist=[]
    for tr in b.select('.fundDistribution tbody tr'):
        cells=[td.get_text(strip=True) for td in tr.select('td')]
        if cells:dist.append([i,code,*cells[:2]])
    size=b.select_one('td.views-field-field-fund-size')
    return list(month.values()),dist,[[i,code,b.title.text.strip(),size.get_text(strip=True) if size else '']]
rows=[r for r in csv.DictReader(open('funds.csv')) if r['Fund'].startswith('Principal')]
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
    out=[]
    for f in [pool.submit(read,r) for r in rows]:
        try:out.append(f.result())
        except Exception as e:print(e)
assert len(out)==20
for j,(file,header) in enumerate([('principal','id,code,date,nav'),('income','id,code,month,sen'),('principal_names','id,code,name,size')]):
    with open('history/'+file+'.csv','w') as f:
        w=csv.writer(f);w.writerow(header.split(','))
        for a in out:w.writerows(a[j])

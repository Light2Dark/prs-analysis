import requests,bs4
base='https://www.publicmutual.com.my'
s=requests.Session()
r=s.get(base+'/Fund-Overview?sc=124')
h={'RequestVerificationToken':bs4.BeautifulSoup(r.text,'html.parser').select_one('input[name=__RequestVerificationToken]')['value'],'Content-Type':'application/json'}
import csv,datetime
with open('history/public.csv','w') as f:
 w=csv.writer(f);w.writerow(['id','scheme','date','nav','total_index'])
 for idx,code in [(7,'102'),(13,'105'),(20,'103'),(26,'106'),(33,'104'),(40,'107'),(60,'124'),(61,'125'),(75,'130')]:
    v=s.get(base+'/FundOverview/GetFundInfo?schemeCode='+code,headers=h,timeout=45).json()['ResultData']
    assert 'PRS' in v['FundDescAbbr']
    start=datetime.date.fromisoformat(v['SchemeLaunchDate'][:10]).strftime('%d-%b-%Y')
    d=s.post(base+'/FundOverview/GetFundPerformanceChartData',json=dict(SchemeCode=code,StartDate=start,EndDate='30-Nov-2026',IndexCode=v['BenchMark']),headers=h,timeout=45).json()['ResultData']['FundIndex']
    months={p['Date'][:7]:p for p in d}
    print(idx,v['FundDescAbbr'],len(d),len(months),start,d[0]['Date'],d[-1]['Date'],flush=True)
    for p in months.values():
        w.writerow([idx,code,p['Date'],p['Nav'],round(100+p['Scope'],9)])

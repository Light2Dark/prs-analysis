import csv,json,sys
from pathlib import Path
from bs4 import BeautifulSoup
def extract(cpi,fx,ssac):
    page=BeautifulSoup(Path(ssac).read_text(),'html.parser')
    data=next(json.loads(t['componentprops']) for t in page.select('[componentprops]') if 'performance' in t['componentprops'][:52])['containersByNameMap']['chart']['dataPointsByNameMap']
    def keyed(k):
        a=data[k]
        return dict(zip(map(str,a['asOfDate']),a['value'],strict=True))
    perf,nav=keyed('performanceData'),keyed('navData')
    prices={r['date'][:7]:r['index'] for r in csv.DictReader(open(cpi)) if r['division']=='overall'}
    rates={r['date'].replace('-',''):r['USD'] for r in csv.DictReader(open(fx)) if r['rate_type']=='middle'}
    with open('history/monthly.csv','w') as f:
        w=csv.writer(f); w.writerow(['month','cpi','fx_day','MYR_USD','ssac_day','usd_growth','usd_nav'])
        for yr in range(2012,2027):
            for month in range(1,13):
                key=f'{yr}-{month:02}'
                if key>'2026-11':break
                p=key.replace('-','')
                d=max(x for x in rates if x.startswith(p))
                e=max(x for x in perf.keys() & nav.keys() if x.startswith(p))
                assert int(d[-2:])>=24 and int(e[-2:])>=24
                w.writerow([key,prices[key],d,rates[d],e,round(float(perf[e]),6),nav[e]])
if __name__=='__main__':extract(*sys.argv[1:])

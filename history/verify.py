from engine import *
from functools import lru_cache
assert [tax(y,100000) for y in range(2012,2026)]==[14325,13850,13850,11900,11900,11900,10900,10900,10900,10700,10700,9400,9400,9400]
assert tax(2012,35000)==1125 and saving(2025,37000,3000,3000)==550
assert tax(2022,2000000)==517450 and tax(2025,2000000)==528400
assert len(market)==179 and all(cpi[t]>0 and etf[t]>0 for t in market)
for y,expected in enumerate([7.8,23.9,-9.5,26.4,15.6,18.7,-18.2,22.3,17.4,22.4],2016):
    assert abs(100*(float(market[dec(y)]['usd_growth'])/float(market[dec(y-1)]['usd_growth'])-1)-expected)<.055
m,a,sz,_=history()
for i in [7,13,20,26,33,40,60,61,75]:
    for n,col in [(1,'Dec25_1y_pct'),(3,'Dec25_3y_pa_pct'),(5,'Dec25_5y_pa_pct'),(7,'Dec25_7y_pa_pct')]:
        v=prod(m[i][t] for t in range(dec(2025)-12*n+1,dec(2025)+1))
        assert abs(100*(v**(1/n)-1)-float(funds[i][col]))<.0051
recon=records('results/reconciliation.csv')
assert len(recon)==56 and {r['id'] for r in recon if r['review']=='True'}=={'3','16','52','62'}
assert sum(float(r['rebuilt_5y'])>5.87932 for r in recon)==3
assert {int(r['id']) for r in records('results/month_check.csv') if r['excluded']=='True'}=={59}
# Independent end-value calculation by deposit vintage, including intra-year credit timing.
def factor(y):return prod(1+epf[z]/100 for z in range(y+1,2026))
all_rows=records('results/backtests.csv')
@lru_cache(None)
def balances(i,y0,timing,listed):
    years=range(y0,2026)
    months=[12*y+k for y in years for k in ([11] if timing=='Dec' else range(12))]
    start=datetime.strptime(funds[i]['Start_DMY'],'%d/%m/%Y')
    assert start.year*12+start.month-1<=months[0]
    amount=3000 if timing=='Dec' else 250
    net=amount/(1+float(funds[i]['Reviewed_sales_pct'])/100) if listed else amount
    expected=sum(amount*factor(t//12)*(1+(11-t%12)*epf[t//12]/1200) for t in months)
    world=sum(amount*etf[dec(2025)]/etf[t] for t in months)
    if timing=='Dec':
        fv=sum((net if y==y0 else net-8)*growth([a[i][z][0] for z in range(y+1,2026)]) for y in years)
    else:
        fv=sum((net-(8 if t%12==0 and t!=months[0] else 0))*prod(m[i][z] for z in range(t+1,dec(2025)+1)) for t in months)
    return fv,expected,world

@lru_cache(None)
def tax_values(y0,income):
    savings={y:tax(y,income)-tax(y,income-3000) for y in range(y0,2026)}
    if income==60000:
        assert all(v==(570 if y<2015 else 480 if y<2018 else 420 if y<2021 else 390 if y<2023 else 330) for y,v in savings.items())
    credits={y:v*factor(y+1)*(1+epf[y+1]/150) for y,v in savings.items() if y<2025}
    extra=sum(v for y,v in credits.items() if y>=2023)+savings[2025]
    return sum(credits.values()),savings[2025],sum(savings.values()),extra

seen=set()
for r in all_rows:
    i,y0,income=int(r['id']),int(r['start']),int(r['chargeable'])
    key=(i,y0,r['timing'],r['load_case'],income)
    assert key not in seen and r['timing'] in ('Dec','Monthly') and r['load_case'] in ('zero','listed'),key
    seen.add(key)
    fv,expected,world=balances(i,y0,r['timing'],r['load_case']=='listed')
    refund,due,saved,extra=tax_values(y0,income)
    total=fv+refund+due
    values={'paid':3000*(2026-y0),'PRS':fv,'EPF':expected,'SSAC_MYR':world,
            'reinvested':refund,'unpaid_claim':due,'tax_saved':saved,'PRS_plus_tax':total,
            'vs_EPF':total-expected,'vs_EPF_extra_relief_from_2023':total-expected-extra}
    for field,value in values.items():
        assert abs(value-float(r[field]))<.001,(key,field,value,r[field])
assert len(seen)==27840
print(f'History and cash flows passed for {len(seen):,} scenarios')

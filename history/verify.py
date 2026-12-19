from engine import *
from statistics import median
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
for r in all_rows:
    if r['chargeable']!='110000' or r['load_case']!='zero':continue
    i=int(r['id']);y0=int(r['start']);yrs=range(y0,2026)
    dec_only=r['timing']=='Dec'
    months=[12*y+k for y in yrs for k in ([11] if dec_only else range(12))]
    amount=3000 if dec_only else 250
    expected=sum(amount*factor(t//12)*(1+(11-t%12)*epf[t//12]/1200) for t in months)
    assert abs(expected-float(r['EPF']))<.001
    assert abs(sum(amount*etf[dec(2025)]/etf[t] for t in months)-float(r['SSAC_MYR']))<.001
    refund=sum((780 if y<2015 else 720 if y<2023 else 750)*factor(y+1)*(1+epf[y+1]/150) for y in range(y0,2025))
    assert abs(refund-float(r['reinvested']))<.001
    if dec_only:
        fv=sum((3000 if y==y0 else 2992)*growth([a[i][z][0] for z in range(y+1,2026)]) for y in yrs)
    else:
        fv=sum((250-(8 if t%12==0 and t!=months[0] else 0))*prod(m[i][z] for z in range(t+1,dec(2025)+1)) for t in months)
    assert abs(fv-float(r['PRS']))<.001
    assert abs(fv+refund+750-expected-float(r['vs_EPF']))<.001
print('History and cash flows passed')

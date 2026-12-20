import json
from engine import *
from statistics import median,mean
from functools import lru_cache
monthly,annual,sizes,arch=history()
write('annual','id,year,total_return_pct,method',((i,y,v,k) for i,s in sorted(annual.items()) for y,(v,k) in sorted(s.items())))
checks=[];excluded=set()
for i,p in monthly.items():
    for y in range(2013,2026):
        if y in annual[i] and all(t in p for t in range(y*12,y*12+12)):
            v=100*(prod(p[t] for t in range(y*12,y*12+12))-1)
            a=annual[i][y][0]
            if abs(v-a)>.25:excluded.add((i,y))
            checks.append((i,y,v,a,v-a,(i,y) in excluded))
write('month_check','id,year,monthly_compounded,annual,difference_pp,excluded',checks)
for i,y in excluded:
    for t in range(y*12,y*12+12):monthly[i].pop(t,None)
comp=[]
for i,f in funds.items():
    if f.get('Dec25_5y_pa_pct'):
        s=annual[i]
        v=cagr([s[y][0] for y in range(2021,2026)])
        a=float(f['Dec25_5y_pa_pct'])
        comp.append([i,f['Fund'],a,v,v-a,abs(v-a)>.05,' / '.join(sorted({s[y][1] for y in range(2021,2026)}))])
write('reconciliation','id,fund,PPA_5y,rebuilt_5y,diff_pp,review,methods',comp)
assert len(comp)==56
print('five-year',median(x[3] for x in comp),[x[0] for x in comp if x[5]],'excluded',excluded)
monthly['SSAC']={t:v/etf[t-1] for t,v in etf.items() if t-1 in etf}
def rolling():
    for freq,table in [(12,monthly),(1,annual)]:
        for i,obs in table.items():
            if not obs:continue
            for n in [3,5,7,10]:
                for end in range(min(obs)+freq*n-1,max(obs)+1):
                    rng=range(end-freq*n+1,end+1)
                    if not all(t in obs for t in rng):continue
                    vals=[obs[t] if freq==12 else 1+obs[t][0]/100 for t in rng]
                    yield [i,freq,n,key(end) if freq==12 else str(end),*risk(vals,freq)]
write('rolling','id,observations_per_year,years,ending,cagr_pct,volatility_pa_pct,max_drawdown_pct',rolling())
weights=[]
for y,group in sorted(sizes.items()):
    ids=[i for i in group if y+1 in annual[i]]
    if not ids:continue
    total=sum(group[i] for i in ids)
    weights.append((y+1,len(ids),total,mean(annual[i][y+1][0] for i in ids),sum(group[i]*annual[i][y+1][0] for i in ids)/total,' '.join(map(str,ids))))
write('weighted','year,count,prior_Dec_RM_m,equal_pct,weighted_pct,ids',weights)
incomes=sorted({0,38000,60000,110000,3000000}|{int(b) for y in range(2012,2026) for b in bands(y)[0] if b!=inf})
write('tax','year,income,tax,after_3000,saved',((y,x,tax(y,x),tax(y,x-3000),saving(y,x,3000,3000)) for y in range(2012,2026) for x in incomes))
rows=[];summary=[]
for timing in ['Dec','Monthly']:
    for start in range(2012,2025):
        years=range(start,2026)
        ref=references(years,timing)
        ids=[i for i in range(1,80) if int(funds[i]['Start_DMY'][-4:])<=start and (all(y in annual[i] for y in range(start+1,2026)) if timing=='Dec' else all(t in monthly[i] for t in range(start*12+1,dec(2025)+1)))]
        if not ids:continue
        for ceiling in (False,True):
            balances={}
            for i in ids:
                load=float(funds[i]['Reviewed_sales_pct']) if ceiling else 0
                balances[i]=path(i,years,annual,monthly,timing,load)
            for income in incomes:
                refund,due,saved=relief(years,income)
                extra=sum(saving(y,income,3000,3000)*prod(1+epf[z]/100 for z in range(y+2,2026))*(1+epf[y+1]/150 if y<2025 else 1) for y in years if y>=2023)
                gaps=[]
                for i,v in balances.items():
                    total=v+refund+due
                    gap=total-ref[0];gaps.append(gap)
                    rows.append([i,start,timing,income,'listed' if ceiling else 'zero',3000*len(years),v,refund,due,saved,total,*ref,gap,gap-extra,gap*cpi[start*12 if timing=='Monthly' else dec(start)]/cpi[dec(2025)]])
                summary.append([start,timing,income,ceiling,len(ids),median(gaps),sum(g>0 for g in gaps)])
write('backtests','id,start,timing,chargeable,load_case,paid,PRS,reinvested,unpaid_claim,tax_saved,PRS_plus_tax,EPF,SSAC_MYR,ASB_base,ASB_headline,ASM,vs_EPF,vs_EPF_extra_relief_from_2023,vs_EPF_start_RM',rows)
write('summary','start,timing,income,listed_charge,count,median_gap_RM,ahead',summary)
print(len(rows),[x for x in summary if x[2]==110000 and not x[3] and x[0] in [2012,2015,2020]])

annual_returns={}
with (ROOT/'results'/'annual.csv').open() as f:
    for row in csv.DictReader(f):
        idx,year=int(row['id']),int(row['year'])
        series=annual_returns.setdefault(idx,{})
        if year in series:
            raise ValueError(f'Duplicate annual return for fund {idx} in {year}')
        series[year]=float(row['total_return_pct'])
ten_year_returns={}
for idx,returns in sorted(annual_returns.items()):
    if all(year in returns for year in range(2016,2026)):
        growth=prod(1+returns[year]/100 for year in range(2016,2026))
        ten_year_returns[str(idx)]=round(100*(growth**(1/10)-1),6)
assert len(ten_year_returns)==36
(ROOT/'src'/'generated').mkdir(parents=True,exist_ok=True)
(ROOT/'src'/'generated'/'history.ts').write_text(
    "// Generated by history/run.py. Do not edit.\n\nexport const tenYearReturns: Readonly<Record<string, number>> = "
    + json.dumps(ten_year_returns,indent=2)
    + '\n'
)

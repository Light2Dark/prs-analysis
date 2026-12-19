"""Reconcile the source extracts and regenerate site data. No network dependencies."""
import csv, json, statistics
from math import prod
from pathlib import Path

ROOT = Path(__file__).resolve().parent

def read(key):
    with open(ROOT/'audit'/(key+'.csv')) as f:
        return list(csv.reader(f))[1:]

def norm(name):
    return name.replace('AHAM Aiman ', 'AHAM Aiiman ').replace('Islamic Balanced','Islamic Balance')

def numeric(xs):
    return [float(v) if v else None for v in xs]

def match(period):
    a=read(period+'Category')
    b=read(period+'Provider')
    providers={norm(row[0]):row for row in b}
    assert len(a)==len(b)==len(providers)==79
    result={}
    checked=0
    for n,name,start,*returns in a:
        other,category,date,*values=providers.pop(norm(name))
        assert start==date and len(returns)==len(values)==7 and numeric(returns)==numeric(values),name
        nums=numeric(values)
        checked+=sum(x is not None for x in nums)
        for j,years in enumerate([3,5,7]):
            total,annual=nums[1+2*j:3+2*j]
            if total is None:
                assert annual is None
                continue
            implied=100*((1+total/100)**(1/years)-1)
            assert abs(implied-annual)<.03,(name,years,annual,implied)
        result[int(n)]=(name,category,date,nums)
    print(period,checked,'numeric return fields matched')
    return result

october,december=match('oct'),match('dec')
fees=read('fees')
assert len(fees)==79
flags={}
revised={ }
for n,*years,url in read('calendar'):
    idx=int(n)
    nums=december[idx][-1]
    for j,t in enumerate([1,3,5]):
        annual=100*(prod(1+float(v)/100 for v in years[:t])**(1/t)-1)
        if abs(annual-nums[2*j])>.02:
            assert t==5
            revised[idx]=annual
            flags.setdefault(idx,[]).append(f'{t}y Dec 2025: PPA {nums[2*j]:.2f}% vs compounded factsheet {annual:.2f}%')
assert set(flags)=={3,16,52,62}
sensitivity=[revised.get(i,v[3][4]) for i,v in december.items() if v[3][4]!=None]
assert round(statistics.median(sensitivity),3)==1.965 and sum(x>5.88 for x in sensitivity)==3
for idx,note in {
    3:'Oct 2026 AmInvest 1/3/5y: 7.61 / 7.62 / 2.40%',
    16:'Oct 2026 AmInvest 1/3/5y: 5.37 / 6.07 / 2.25%',
    43:'Oct 2026 Principal 1y: 6.92% vs 6.89% PPA. 3y cumulative: 34.74% vs 34.70% PPA',
    63:'Fee evidence limited to PPA. Mandate follows provider grouping',
}.items():
    flags.setdefault(idx,[]).append(note)
out=[]
for n,fname,oldload,oldmgmt,load,mgmt,evidence,url in fees:
    idx=int(n)
    name,group,start,octvals=october[idx]
    dname,_,dstart,decvals=december[idx]
    assert norm(name)==norm(fname)==norm(dname) and start==dstart
    mandate=group.endswith(' Shariah')
    group=group.replace(' Shariah','').replace('Core ','').replace('Non-Core','Non-core')
    if idx in (6,12,19,25,32,39):
        flags.setdefault(idx,[]).append('Class A redemption fees may apply in years 2–4. Projection excludes exit charges')
    if oldmgmt!=mgmt or oldload!=load:
        flags.setdefault(idx,[]).append('January PPA sales / management: '+oldload+'% / '+oldmgmt+'%. Showing product disclosure')
    out.append([idx,name,group,mandate,start,*octvals[::2],float(load),float(mgmt),*octvals[1::2],*decvals[::2],float(oldload),float(oldmgmt),evidence,url,'. '.join(flags.get(idx,[]))])
assert [x[0] for x in out]==list(range(1,80))
epf=[5.45,5.20,6.10,5.35,5.50,6.30,6.15]
for j,t in enumerate([1,3,5,7]):
    benchmark=100*(prod(1+x/100 for x in epf[-t:])**(1/t)-1)
    vals=[row[j+14] for row in out if row[j+14]!=None]
    print(t,'years: median',statistics.median(vals),'EPF',round(benchmark,5),'ahead',sum(v>benchmark for v in vals),'/',len(vals))
    assert sum(v>benchmark for v in vals)==[28,38,3,14][j]
header='PPA_ID,Fund,Allocation,Shariah,Start_DMY,Oct26_1y_pct,Oct26_3y_pa_pct,Oct26_5y_pa_pct,Oct26_7y_pa_pct,Reviewed_sales_pct,Reviewed_management_pa_pct,Oct26_3y_cumulative_pct,Oct26_5y_cumulative_pct,Oct26_7y_cumulative_pct,Dec25_1y_pct,Dec25_3y_pa_pct,Dec25_5y_pa_pct,Dec25_7y_pa_pct,Jan26_sales_pct,Jan26_management_pa_pct,Fee_evidence,Fee_source,Review_notes'
def clean(v):
    return int(v) if isinstance(v,float) and v.is_integer() else v

with open(ROOT/'funds.csv','w',newline='') as f:
    writer=csv.writer(f,lineterminator='\n')
    writer.writerow(header.split(','))
    for row in out:
        writer.writerow([str(v).lower() if isinstance(v,bool) else clean(v) for v in row])

fund_fields=['id','name','category','shariah','startDate','oct26OneYear','oct26ThreeYear','oct26FiveYear','oct26SevenYear','salesCharge','managementFee','oct26ThreeYearCumulative','oct26FiveYearCumulative','oct26SevenYearCumulative','dec25OneYear','dec25ThreeYear','dec25FiveYear','dec25SevenYear','jan26SalesCharge','jan26ManagementFee','feeEvidence','feeSource','reviewNotes']
assert len(fund_fields)==len(out[0])
records=[{field:clean(value) for field,value in zip(fund_fields,row,strict=True)} for row in out]
(ROOT/'src'/'generated').mkdir(parents=True,exist_ok=True)
(ROOT/'src'/'generated'/'funds.ts').write_text(
    "// Generated by audit.py. Do not edit.\nimport type { FundRow } from '../types.ts'\n\nexport const funds: FundRow[] = "
    + json.dumps(records,ensure_ascii=False,indent=2)
    + '\n'
)

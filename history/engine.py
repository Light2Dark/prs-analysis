"""Nominal MYR. Input returns and fees in percentage points. No return interpolation."""
import csv
from math import prod,inf
from pathlib import Path
from collections import defaultdict
from datetime import datetime
from statistics import stdev

ROOT=Path(__file__).resolve().parents[1]
def records(file):
    with open(ROOT/file,encoding='utf8') as f:return list(csv.DictReader(f))
def source(name):return records('history/'+name+'.csv')
def write(name,header,rows):
    (ROOT/'results').mkdir(exist_ok=True)
    with open(ROOT/'results'/(name+'.csv'),'w',newline='') as f:
        w=csv.writer(f,lineterminator='\n');w.writerow(header.split(','))
        for row in rows:w.writerow([round(v,7) if type(v)==float else v for v in row])

def bands(y):
    if not 2012<=y<=2030:raise ValueError(y)
    if y==2012:return [2500,5000,20000,35000,50000,70000,100000,inf],[0,1,3,7,12,19,24,26]
    b=[5000,20000,35000,50000,70000,100000]
    if y<=2014:return b+[inf],[0,2,6,11,19,24,26]
    if y>=2027:return b+[150000,400000,600000,1000000,inf],[0,1,3,6,11,18,24,25,26,28,30]
    if y>=2023:return b+[400000,600000,2000000,inf],[0,1,3,6,11,19,25,26,28,30]
    r=[0,1,5,10,16,21] if y<2018 else [0,1,3,8,14 if y<2021 else 13,21]
    b.extend([250000,400000]);r.extend([24,24.5])
    if y==2015:return b+[inf],r+[25]
    if y<2020:return b+[600000,1000000,inf],r+[25,26,28]
    return b+[600000,1000000,2000000,inf],r+[25,26,28,30]

def tax(y,x):
    total=0;lo=0
    for hi,rate in zip(*bands(y),strict=True):
        total+=max(0,min(x,hi)-lo)*rate/100
        lo=hi
    return round(max(0,total-(400 if x<=35000 else 0)),2)
def saving(y,income,deposit,room):
    if min(room,deposit,income)<0:raise ValueError('negative input')
    return round(tax(y,income)-tax(y,max(0,income-min(deposit,room))),2)

def key(t):return f'{t//12:04}-{t%12+1:02}'
def month(d):return 12*int(d[:4])+int(d[5:7])-1
def dec(y):return y*12+11
def growth(values):return prod(1+v/100 for v in values)
def cagr(values):return 100*(growth(values)**(1/len(values))-1)
def risk(factors,freq):
    level=peak=1;worst=0
    for factor in factors:
        level*=factor;peak=max(level,peak);worst=min(worst,level/peak-1)
    return (100*(level**(freq/len(factors))-1),100*stdev(factors)*freq**.5,100*worst)

funds={int(r['PPA_ID']):r for r in records('funds.csv')}
funds[80]={'Fund':'AmPRS - Islamic Fixed Income D','Allocation':'Non-core','Reviewed_sales_pct':''}
epf={int(r['year']):float(r['conventional']) for r in source('epf')}
asnb={int(r['year']):[float(x or 0) for x in list(r.values())[1:]] for r in source('asnb')}
market={month(r['month']):r for r in source('monthly')}
cpi={t:float(r['cpi']) for t,r in market.items()}
etf={t:float(r['usd_growth'])*float(r['MYR_USD']) for t,r in market.items()}
def monthly_series():
    data=defaultdict(dict)
    for r in source('public'):
        data[int(r['id'])][month(r['date'])]=float(r['total_index'])
    dividends=defaultdict(float)
    for r in source('income'):
        d=datetime.strptime(r['month'],'%b-%Y')
        dividends[int(r['id']),12*d.year+d.month-1]+=float(r['sen'])/100
    mult=defaultdict(lambda:1)
    for r in source('principal'):
        i,t,v=int(r['id']),month(r['date']),float(r['nav'])
        assert t not in data[i] and v>0
        mult[i]*=1+dividends[i,t]/v
        data[i][t]=v*mult[i]
    ratios=defaultdict(dict)
    for i,p in data.items():
        for t in range(min(p)+1,max(p)+1):ratios[i][t]=p[t]/p[t-1]
    for r in source('sheets')+source('archive_months'):
        if r['trailing_1m']:
            ratios[int(r['id'])][month(r['month'])]=1+float(r['trailing_1m'])/100
    return ratios

def history():
    monthly=monthly_series()
    # Preserve the actual provenance of each year, giving manager figures priority.
    series=defaultdict(dict);archive=defaultdict(dict);size=defaultdict(dict)
    for r in source('ppa'):
        i,y=int(r['id']),int(r['year'])
        archive[i][y]=r
        if r['one']:series[i][y]=(float(r['one']),'PPA')
    for i,f in funds.items():
        if i!=80 and f['Dec25_1y_pct']:series[i][2025]=(float(f['Dec25_1y_pct']),'PPA')
    for i,a in archive.items():
        if 2021 in a and 2023 in a and a[2023]['inception'] and a[2021]['inception'] and a[2023]['one']:
            ratio=(100+float(a[2023]['inception']))/(100+float(a[2021]['inception']))
            series[i][2022]=(100*(ratio/(1+float(a[2023]['one'])/100)-1),'PPA linked inception')
        if 2021 in a and a[2021]['three'] and 2019 in series[i]:
            v=(100+float(a[2021]['three']))/growth([series[i][2019][0],series[i][2021][0]])-100
            series[i][2020]=(v,'PPA linked 3y')
    for i,p in monthly.items():
        if not funds[i]['Fund'].startswith(('Principal','Public Mutual')):continue
        for y in range(2013,2026):
            if all(t in p for t in range(12*y,12*y+12)):
                series[i][y]=(100*(prod(p[t] for t in range(12*y,12*y+12))-1),'Public Mutual chart' if i in (7,13,20,26,33,40,60,61,75) else 'Principal NAV estimate')
    for r in source('archive_years'):
        i=int(r['id']);y=int(r['year'])
        series[i][y]=(float(r['annual']),'Manager calendar archive')
    for r in source('archive_months'):
        if r['month'].endswith('-12') and r['aum_myr_m']:
            size[int(r['month'][:4])][int(r['id'])]=float(r['aum_myr_m'])
    for filename in ['audit/calendar.csv','history/principal_years.csv']:
        for r in records(filename):
            for field,v in r.items():
                if field.lstrip('Y').isdigit():
                    series[int(r.get('ID',r.get('id')))][int(field.lstrip('Y'))]=(float(v),'Manager calendar')
    for r in source('sheets')+source('aia'):
        if 'month' in r and not r['month'].endswith('-12'):continue
        i=int(r['id']);y=int(r.get('year',r.get('month'))[:4])
        series[i][y]=(float(r.get('annual',r.get('trailing_1y'))),'Manager factsheet')
        if r['aum_myr_m']:size[y][i]=float(r['aum_myr_m'])
    points={(int(r['id']),int(r['period'])):(100+float(r['since_inception']))/(1+float(r['one_month'])/100 if r['period'].endswith('01') else 1) for r in source('aia_link')}
    series[2][2021]=(100*(points[2,202201]/points[2,202012]-1),'AIA linked')
    series[15][2022]=(100*(points[15,202301]/points[15,202112]-1),'AIA linked')
    # Preserve the two-year manager change. The 2021/22 split remains provisional.
    series[64][2022]=(100*(points[64,202312]/points[64,202101]/growth([series[64][2021][0],series[64][2023][0]])-1),'Mixed AIA and PPA split')
    series[10][2025]=(-5.71,'Hong Leong Jan 2026')
    return monthly,series,size,archive

def path(i,years,annual,monthly,timing,load=0,amount=3000,fee=8):
    """One December payment or 12 month-end payments each year. Fee at first deposit after opening year."""
    if amount<=fee or not 0<=load<=100:raise ValueError('check contribution/charges')
    balance=0
    for y in years:
        if timing=='Dec':
            if y!=years.start:
                balance*=1+annual[i][y][0]/100
            balance+=amount/(1+load/100)-(fee if y!=years.start else 0)
        elif timing=='Monthly':
            for m in range(12):
                if balance:balance*=monthly[i][12*y+m]
                balance+=amount/12/(1+load/100)-(fee if y!=years.start and m==0 else 0)
        else:raise ValueError(timing)
    return balance

def references(years,timing,amount=3000,fx_cost=0):
    """New account. Minimum monthly balance excludes purchases during that month."""
    pf=world=asm=accrued=0
    asb=[0,0];sum_units=[0,0]
    for y in years:
        pfbase=pf
        for m in range(12):
            t=12*y+m
            cash=amount/12 if timing=='Monthly' else amount if m==11 else 0
            if world:world*=etf[t]/etf[t-1]
            world+=cash*(1-fx_cost/100)
            pf+=cash;pfbase+=cash*(11-m)/12
            accrued+=asm/12
            if m==2 and y in asnb:
                asm+=accrued*asnb[y][3]/100;accrued=0
            asm+=cash
            for k in range(2):
                sum_units[k]+=asb[k]/12;asb[k]+=cash
        pf+=pfbase*epf[y]/100
        if y in asnb:
            for k in range(2):
                # Base only vs full published headline, not an eligibility determination.
                asb[k]+=sum_units[k]*sum(asnb[y][:1+2*k])/100
                sum_units[k]=0
    return [pf,world*(1-fx_cost/100),*asb,asm]

def relief(years,income,room=3000,amount=3000,delay=4):
    """Credit after year end. Include the most recent claim separately at face value."""
    balance=due=total=0
    for y in years:
        balance=balance*(1+epf[y]/100)+due*(1+(12-delay)/12*epf[y]/100)
        due=saving(y,income[y] if isinstance(income,dict) else income,amount,room[y] if isinstance(room,dict) else room)
        total+=due
    return balance,due,total

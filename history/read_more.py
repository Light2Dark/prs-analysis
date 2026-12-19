from get_more import *
from identity import verify
import re,calendar
def grab(text,pattern):
    m=re.search(pattern,text,re.I)
    return m[1] if m else ''
def text(p):
    return ' '.join(pdf.open(p)[0].get_text(sort=True).split())
def export(file,head,rows):
    with open('history/'+file+'.csv','w') as f:
        w=csv.writer(f);w.writerow(head.split(','));w.writerows(rows)
def returns():
    old=[];month=[];cost=[]
    for p in sorted(base.glob('more*.pdf')):
        i,y,m=map(int,p.stem.split('_')[1:])
        if y<2023 and (y!=2020 or m!=12):continue
        c=extra[i][:3];s=text(p);src=link(i,y,m)
        if not verify(i,pdf.open(p)[0]):print("wrong title",p);continue
        if m==12 and y in (2020,2024):
            if c=='030':
                seq=s.split('2015 2016 2017 2018 2019' if y==2020 else '2020 2021 2022 2023 2024')[-1]
                marker='Fund Class '+('C' if i in (62,78) else 'A')+' (%)'
                values=seq.split(marker)[1] if marker in seq else ''
            elif c=='018':
                values=s.split('Fund (%)')[-1] if y==2020 else re.split(r'Fund (?=-?\d+\.)',s.split('2024 2023 2022 2021 2020')[-1])[1]
            else:
                values=s.split('2019 2018 2017' if y==2020 else '2024 2023 2022 2021 2020')[-1].split('Fund ')[1]
                mer=re.search(r'MER \(as at (.*?)\) ([\d.]+)%',s)
                if mer:cost.append([i,mer[1],mer[2],src])
            a=re.match(r'\s*((?:-?\d+\.\d+\s*){3,5})',values)
            if a:
                ret=a[1].split()
                for j,v in enumerate(ret):old.append([i,(2015 if y==2020 else 2020)+j if c=='030' else (2019 if y==2020 else 2024)-j,v,src])
            else:print('unparsed calendar',i,y,values[:50])
        if y<2023:continue
        end=calendar.month_name[m]
        if not re.search(r'\d\d '+end[:3]+r'[a-z]* '+str(y),s,re.I):continue
        if c=='018':
            if 'Class D' not in s[:170]:continue
            value=grab(s,r'YTD 1 Month.{0,155}?Fund -?\d+\.\d+ (-?\d+\.\d+)')
            nav=grab(s,r'NAV Per Unit\* MYR (\d+\.\d+)')
            aum=grab(s,r'Fund Size\* MYR ([\d.]+) million')
        elif c=='030':
            cl='C' if i in (62,78) else 'A'
            value=grab(s.split('Calendar year returns')[0],r'Fund Class '+cl+r' \(%\) (-?\d+\.\d+)')
            nav=grab(s,r'NAV/unit \(Class '+cl+r'\) RM (\d+\.\d+)')
            aum=grab(s,r'Fund size RM ([\d.]+) mil')
        else:
            value=grab(s,r'1 Month 3 Months.{0,130}?Fund (-?\d+\.\d+)')
            nav=grab(s,r'Unit NAV RM\s*(\d+\.\d+)')
            aum=grab(s,r'Fund Size \(million\) RM\s*([\d.]+)')
        if value:month.append([i,f'{y}-{m:02}',value,aum,nav,src])
    export('archive_years','id,year,annual,source',old)
    export('archive_months','id,month,trailing_1m,aum_myr_m,nav,source',month)
    export('rhb_expenses','id,year_end,mer_pct,source',cost)
if __name__=='__main__':returns()

from factsheets import *
def report(r):
 i=r['ID'];u=r['Source']
 if 'aminvest.com/' in u:u=u.split('monthly-fund')[0]+'annual-report.pdf?Status=Master'
 elif 'manulifeim.' in u:u=u.replace('factsheet','annual-report').replace('product-highlights-sheet','annual-report')
 else:return
 f=base/f'annual{i}.pdf'
 if not f.exists():
    try:
        a=requests.get(u,timeout=20)
        if a.content.startswith(b'%PDF'):f.write_bytes(a.content)
        else:return
    except requests.RequestException:return
 d=pdf.open(f)
 print(i,' '.join(d[0].get_text().split())[:100],flush=True)
 for p in list(d)[:25]:
    s=' '.join(p.get_text(sort=True).split())
    pos=s.lower().find('total expense ratio')
    if pos>=0:
        print(i,s[pos:pos+90],flush=True);return
if __name__=='__main__':
 with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:list(pool.map(report,csv.DictReader(open('audit/fees.csv'))))

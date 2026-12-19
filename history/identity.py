import re,csv
def clean(s):
    return re.sub('[^a-z0-9]','',s.lower().replace('affin hwang','aham').replace('aiiman','aiman').replace('fund',''))
titles={int(r['PPA_ID']):clean(re.sub(' [ADC]$','',r['Fund'])) for r in csv.DictReader(open('funds.csv'))}
def verify(i,doc):
    value=clean(doc.get_text())
    return titles[i] in value

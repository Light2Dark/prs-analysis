"""Build a dated reference table. Never supply a default for an unknown fee."""
from pathlib import Path
import csv
root=Path(__file__).resolve().parents[1]
def read(file):
    with (root/file).open() as f:return list(csv.DictReader(f))
register={}
for r in read('funds.csv'):
    i=int(r['PPA_ID'])
    register[i]=dict(id=i,fund=r['Fund'],sales_pct=r['Reviewed_sales_pct'],management_pct_pa=r['Reviewed_management_pa_pct'],trustee_pct_pa='',trustee_basis='',trustee_min_RM_fund_pa='',trustee_max_RM_fund_pa='',redemption='',switching='',provider_transfer='',transaction_source='',notes='',fee_evidence=r['Fee_evidence'],source=r['Fee_source'],expense_metric='',expense_pct='',expense_period_end='',expense_source='')
def set_terms(ids,rate=None,basis='stated',minimum='',maximum='',exit='',switch='',transfer='',notes=''):
    for i in ids:
        register[i].update(trustee_pct_pa=rate,trustee_basis=basis if rate else '',trustee_min_RM_fund_pa=minimum,trustee_max_RM_fund_pa=maximum,redemption=exit,switching=switch,provider_transfer=transfer,notes=notes)
nil='Nil'
rm='RM25 per request'
cap='Up to RM25 per request'
set_terms([2,15,28,50,51,64,65],.04,exit=nil,switch='First two per year free within APAM, then RM25 per request',transfer=rm)
set_terms([3,16,29,52,53,66,68],.04,'maximum',exit=nil)
set_terms([67],.04,'maximum',exit='Up to 1% of class NAV per unit, credited to fund')
hong_leong_switch='Nil for eligible switches within Hong Leong PRS'
for ids,source in [
    ([4,17,30],'https://www.hlam.com.my/pdf/7001/PRS_DD_Conventional.pdf#page=41'),
    ([10,23,37],'https://www.hlam.com.my/pdf/7006/PRS_DD_Islamic.pdf#page=18'),
]:
    for i in ids:
        register[i].update(redemption=nil,switching=hong_leong_switch,provider_transfer=cap,transaction_source=source)
for i in [4,10,23]:
    register[i].update(trustee_pct_pa=.04,trustee_basis='maximum')
for i in [30,37,54]:
    register[i].update(trustee_pct_pa=.04,trustee_basis='stated')
register[54].update(redemption=nil,switching=hong_leong_switch)
for ids,pct in [([5,18,31,69],.015),([11,24,38],.02)]:
    set_terms(ids,pct,minimum=6000,exit=nil,switch=nil,transfer=rm,notes='Management rate effective 1 May 2026')
for ids,pct in [([6,19,32],.04),([12,25,39],.025)]:
    set_terms(ids,pct,exit='Class A NAV per unit: year 2 3%, year 3 2%, year 4 1%, year 5 onward nil',notes='Year 1 and retirement exemptions not established here')
set_terms([62],.04,exit=nil)
set_terms([78],.025,exit=nil)
set_terms([79],.025,exit=nil,transfer=rm)
set_terms([35,41,42,43,44,45,46,47,48],.04,minimum=24000,transfer=cap,notes='Foreign sub-custody excluded. Product pages show this minimum. Verify current applicability against the latest fund disclosure before relying on it.')
set_terms([49],.04,'maximum',transfer=cap)
set_terms([55,56,57,58,71,72,73,74],.04,transfer=cap)
set_terms([59],.04)
set_terms([70],.04,exit=nil,switch='Nil for permitted switches within Principal PRS',transfer=cap)
set_terms([7,13,20,26,33,40,60,61,75],.04,maximum=600000,exit=nil,switch='Nil within Public Mutual PRS',transfer=rm)
set_terms([8,21,34,76,77],.04,'maximum',exit=nil)
register[63]['notes']='Sales and management rates are from the January 2026 PPA extract. Current provider fee terms remain unverified.'
for i in [1,9,14,22,27,36]:
    register[i]['redemption']='N/A as published'
for path,metric in [('history/expenses.csv','TER'),('history/rhb_expenses.csv','MER')]:
    for r in read(path):
        row=register[int(r['id'])]
        if not row['expense_period_end'] or row['expense_period_end']<r['year_end']:
            row.update(expense_metric=metric,expense_pct=r[metric.lower()+'_pct'],expense_period_end=r['year_end'],expense_source=r['source'])
assert list(register)==list(range(1,80))
assert all(r['source'].startswith('https://') for r in register.values())
with (root/'fees/funds.csv').open('w',newline='') as f:
    writer=csv.DictWriter(f,fieldnames=list(register[1]))
    writer.writeheader()
    writer.writerows(register.values())
for field in ['sales_pct','management_pct_pa','trustee_pct_pa','redemption','switching','provider_transfer','expense_pct']:
    print(field,sum(bool(r[field]) for r in register.values()))

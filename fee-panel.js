// Presentation only. Costs are applied in model.js.
function renderFees(p,name,count){
 const id=Number($('fundButton').dataset.fundId||0)
 const f=feeData[id]
 const cash=n=>'RM'+n.toLocaleString('en-US',{maximumFractionDigits:2})
 const rate=n=>Number(n)+'%'
 const annual=n=>rate(n)+' p.a.'
 const heading=text=>({heading:text})
 const note=text=>({note:text})
 const links=items=>({links:items})
 function fill(target,lines){
  const panel=$(target)
  const key=JSON.stringify(lines)
  if(panel.dataset.key===key)return
  panel.dataset.key=key
  panel.replaceChildren()
  for(const item of lines){
   const row=document.createElement(item.note?'p':'div')
   panel.append(row)
   if(item.heading){
    row.className='fee-heading'
    row.textContent=item.heading
   }else if(item.links){
    row.className='fee-links'
    for(const [text,url] of item.links){
     const a=document.createElement('a')
     a.textContent=text+' ↗'
     a.href=url
     a.target='_blank'
     a.rel='noopener noreferrer'
     row.append(a)
    }
   }else if(item.note)row.textContent=item.note
   else{
    const [label,value,tip]=item
    row.className='fee-row field'
    row.style.marginTop='0'
    const title=document.createElement('div')
    title.className='field-title'
    title.textContent=label
    const amount=document.createElement('strong')
    amount.textContent=value
    if(['Waived','Varies','Unverified'].includes(value))amount.className='muted-fee'
    row.append(title,amount)
    if(tip){
     const button=document.querySelector('[aria-describedby="amountHelp"].info').cloneNode(true)
     const help=document.createElement('span')
     help.id=target+'Tip'+panel.childElementCount
     help.role='tooltip'
     help.textContent=tip
     button.setAttribute('aria-label','More about '+label)
     button.setAttribute('aria-describedby',help.id)
     title.append(button,help)
     bindHelp(button)
    }
   }
  }
 }
 const prs=[heading('Applicable fees'),
  ['Sales charge',rate(p.load),'Rate used on each contribution. Published charges may be maximums. Check your distributor’s quote'],
  ['PPA maintenance fee',count===1?'RM0':cash(p.fee)+'/yr','RM8 per provider in years with contributions, starting in year two. The opening year is free']]
 if(f&&p.load!==Number(f.sales_pct))prs.push(['Published sales charge',rate(f.sales_pct)])
 const ratio=f?.expense_pct
 const metric=f?.expense_metric
 const period=f?.expense_period_end
 const ratioHelp=ratio?'Reported for the period ending '+period+'. Fund expenses are already reflected in net returns. The ratio may include other costs and overlaps with the fees below':''
 prs.push(heading('Annual fund expenses'))
 if(ratio){
  const date=period.includes('-')?period.split('-').reverse().join('/'):period
  prs.push([metric==='TER'?'Total expense ratio':'Expense ratio (MER)',rate(ratio),ratioHelp],
   note(metric+' · Period ended '+date))
 }else if(f){
  prs.push(['Management fee',annual(f.management_pct_pa),'The management fee is already reflected in net returns. A verified expense ratio is unavailable for this fund'])
 }else if(id===0){
  prs.push(['Fund expenses','Varies','Fund expenses vary and are already reflected in the net returns used for the median'])
 }
 if(id===-1)prs.push(note('Enter a return after fund expenses.'))
 fill('prsFees',prs)
 const detail=[heading('Annual fund expenses'),
  ['Management fee',f?annual(f.management_pct_pa):'Varies','Annual fund management charge on net asset value. Already reflected in reported returns'],
  ['Trustee fee',!f?'Varies':f.trustee_pct_pa?(f.trustee_basis==='maximum'?'Up to ':'')+annual(f.trustee_pct_pa):'Unverified','Annual charge against fund assets. Any minimum or maximum applies to the whole fund'],
  ['PPA administration','0.04% p.a.','Paid by the fund on its net asset value. No additional deduction from your account']]
 if(f){
  for(const [label,key] of [['Trustee minimum','trustee_min_RM_fund_pa'],['Trustee maximum','trustee_max_RM_fund_pa']]){
   if(f[key])detail.push([label,cash(+f[key])+'/fund/yr'])
  }
  if(ratio)detail.push(heading('Reported ratio'),[metric==='TER'?'Total expense ratio':'Management expense ratio',rate(ratio),ratioHelp])
 }
 detail.push(heading('Currently waived by PPA'),
  ['Account opening','Waived','Normally RM10 when opening an account'],
  ['Transfer','Waived','Normally RM25 per transfer. A provider may charge separately'],
  ['Early withdrawal','Waived','Normally RM25 per request. This waiver does not cover any tax penalty'])
 const sources=[['PPA fee schedule','https://www.ppa.my/about-prs/important-information/']]
 if(f){
  detail.push(heading('Outside the projection'))
  for(const [label,key] of [['Redemption','redemption'],['Switching','switching'],['Provider transfer','provider_transfer']]){
   const value=f[key]||'Unverified'
   detail.push(value.length>24?[label,'See terms',value]:[label,value])
  }
  if(f.notes)detail.push(note(f.notes))
  if(funds[id-1][22].startsWith('January PPA'))detail.push(note(funds[id-1][22]))
  sources.unshift(['Fund fee disclosure',f.source])
  if(f.expense_source)sources.push(['Expense report',f.expense_source])
 }
 detail.push(links(sources))
 fill('feeDetails',detail)
 const c=p.costs
 $('comparisonFeeBox').hidden=!c
 if(c){
  const buy=buyOrder(p.amount,c)
  const estimate=n=>'RM'+n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})
  const minimum=estimate(c.minimumUSD*c.usdMYR)
  fill('comparisonFees',[heading('FSMOne · Standard LSE order'),
   ['Purchase fees',buy.unitsValue?estimate(buy.fees):'Held in cash','Estimated processing fee and stamp duty per contribution. Assumes fractional units. Standard orders may require whole units'],
   ['Fund expenses',etfs[name].charge,'Annual fund charge already reflected in historical returns'],
   ...(!buy.unitsValue?[note('This contribution does not cover the minimum order fees.')]:[])])
  const detail=[heading('Per purchase or sale'),
   ['Processing fee',rate(c.commission),'Standard London orders. Monthly savings plan pricing differs'],
   ['Minimum','US$'+c.minimumUSD+' · '+minimum,'Estimated at RM'+c.usdMYR+' per USD using the December 2025 reference rate'],
   ['Stamp duty estimate','RM1 / RM1,000','Each RM1,000 or part thereof. Assumed RM200 cap per trade, unconfirmed for this broker']]
  if(p.reinvest){
   const saving=tax(p.income)-tax(p.income-Math.min(p.amount,p.room))
   if(saving>0){
    const order=buyOrder(saving,c)
    detail.push(heading('PRS tax savings · 2026'),['Purchase fees',order.unitsValue?estimate(order.fees):'Held in cash','The same order minimum applies when investing the tax savings in this ETF'])
   }
  }
  detail.push(note('FX costs and spreads excluded. Assumes fractional units.'),
   links([['FSMOne London pricing','https://www.fsmone.com.my/funds/research/article-details/327302/london-stock-exchange-lse-is-now-available-on-fsmone'],['Monthly savings plan','https://connect.fsmone.com.my/lp-etf-rsp']]))
  fill('comparisonDetail',detail)
 }
}

const $=id=>document.getElementById(id)
const money=x=>(x<-.5?'−':'')+'RM'+Math.round(Math.abs(x)).toLocaleString('en-US')
const pct=x=>x==null?'—':x.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:Math.abs(x*1000-Math.round(x*1000))<1e-8?3:2})+'%'
const annualRate=value=>pct(value)+' p.a.'
const num=id=>Math.min(+$(id).max,Math.max(+$(id).min,+$(id).value))
const isEPF=name=>name==='EPF'||name==='EPF Shariah'
const presets={EPF:5.88,'EPF Shariah':5.65,FD:2.17,VWRA:etfs.VWRA.rate,CSPX:etfs.CSPX.rate,Custom:5}
let chosen='',sort=0,dir=1
function inputs(){
  $('end').min=Math.max(55,num('age')+1)
  const p=Object.fromEntries(['age','end','income','amount','room','otherRoom','rate','other','load'].map(k=>[k,num(k)]))
  p.fee=PPA_MAINTENANCE_FEE
  if(etfs[$('benchmark').value]){
    p.costs=fsmLondon
  }
  if(!isEPF($('benchmark').value))p.otherRoom=0
  const once=$('frequency').value==='once'
  const years=once?'once':$('years').value
  const last=2025+p.end-p.age
  const select=$('lastYear')
  if(select.options.length!==last-2025 || select.dataset.age!==String(p.age)){
    select.dataset.age=p.age
    const previous=Number(select.value)||2030
    select.replaceChildren(...Array.from({length:last-2025},(_,i)=>new Option(`${2026+i} (age ${p.age+i})`,2026+i)))
    select.value=Math.min(previous,last)
  }
  $('untilField').hidden=once
  $('yearField').hidden=years!=='custom'
  $('amountLabel').textContent=once?'Contribution amount':'Annual contribution'
  document.querySelector('button[aria-describedby="amountHelp"]').setAttribute('aria-label','More about '+$('amountLabel').textContent.toLowerCase())
  const lastYear=Number(select.value)
  const relevant=!once && last>2030 && (years==='all'||(years==='custom'&&lastYear>2030))
  $('policyField').hidden=!relevant
  return {...p,years,lastYear,policy:relevant?$('policy').value:'current',reinvest:$('reinvest').checked}
}
function render(){
 const p=inputs(),r=project(p),name=$('benchmark').value
 const span=r.count===1?'One payment in 2026':r.count+' annual payments from 2026 to '+(2025+r.count)
 $('schedule').textContent=span+' · '+money(r.paid)+' contributed to each option'
 const policyLabel=p.policy==='extend'?'Assumes PRS relief continues after 2030':'PRS relief through 2030'
 const comparison=$('policies')
 comparison.hidden=r.count<=5
 if(!comparison.hidden){
  const outcome=(policy,title)=>{
   const result=project({...p,policy})
   const lead=Math.abs(result.gap)<.5?'Even':(result.gap>0?'PRS':name)+' by '+money(Math.abs(result.gap))
   return '<div class="row"><span>'+title+(policy===p.policy?' · selected':'')+'</span><b>'+lead+'</b></div>'
  }
  comparison.innerHTML='<h2>At age '+p.end+' under each policy</h2>'+
   outcome('current','Relief through 2030')+outcome('extend','Assumed extension')+
   '<small>PRS tax savings before growth · '+money(project({...p,policy:'current'}).rebates)+' through 2030 vs '+money(project({...p,policy:'extend'}).rebates)+' with extension</small>'
 }
 const excess=p.amount-3000
 $('amountNotice').textContent=excess>0
  ? 'The '+money(excess)+' above the RM3,000 annual limit earns no additional PRS tax relief.'
  : ''
 $('rates').textContent='Net annual assumptions · PRS '+pct(p.rate)+' / '+name+' '+pct(p.other)+' · Sales charge '+pct(p.load)
 $('ageText').value=p.age
 $('endText').value=p.end
 $('epfRoom').style.display=isEPF(name)?'':'none'
 const customInvestment=name==='Custom'
 $('customOther').hidden=!customInvestment
 $('otherEditor').hidden=!customInvestment
 $('other').disabled=!customInvestment
 $('rateHelp').textContent=(chosen||'PRS 2021–25 median').trimEnd().replace(/\.$/,'')
 $('otherHelp').textContent='Annual returns in MYR · '+(p.other===presets[name]?{EPF:'EPF Conventional 2021–25 geometric mean','EPF Shariah':'EPF Shariah 2021–25 geometric mean',FD:'BNM October 2026. Assumes 12-month fixed deposits held to maturity and renewed annually at the same rate. Early withdrawals may result in forfeited interest',VWRA:'VWRA 2021–25 annualised return before trading costs',CSPX:'CSPX 2021–25 annualised return before trading costs',Custom:'Illustrative rate'}[name]:'Custom alternative rate')
 renderFees(p,name,r.count)
 if(p.costs)$('rates').textContent+=' · FSMOne standard London order estimates'
 const win=r.gap>=0, leader=win?'PRS':name
 $('headline').innerHTML='<div class="eyebrow">Projected difference at age '+p.end+'</div><div class="big '+(win?'gain':'loss')+'">'+(Math.abs(r.gap)<.5?'Even to the nearest RM':leader+' leads by '+money(Math.abs(r.gap)))+'</div><p>'+r.count+' payment'+(r.count===1?'':'s')+' of '+money(p.amount)+' from 2026 · '+(p.end-p.age)+ ' years of growth · Tax savings '+(p.reinvest?'reinvested':'spent')+(r.count>5?' · '+policyLabel:'')+'</p>'
 const metric=(label,val)=>'<div>'+label+'<b>'+val+'</b></div>'
 $('legend').innerHTML=metric(p.reinvest?'PRS + tax savings':'PRS',money(r.total))+metric(name,money(r.alt))
 $('metrics').innerHTML=metric('PRS tax saved in 2026',money(r.saving))+metric('PRS return needed',pct(required(p)))+metric('Total contributed',money(r.paid))
 const row=(k,v)=>'<div class="row"><span>'+k+'</span><b>'+v+'</b></div>'
 $('breakdown').innerHTML=row('2026 tax before investment',money(tax(p.income)))+row('2026 tax with PRS relief',money(tax(p.income)-r.saving))+row('Potential annual saving from 2027 while eligible',money(r.later))+row('Total PRS tax saved before growth',money(r.rebates))+row('PRS fund at '+p.end,money(r.base))+row('Reinvested PRS savings at '+p.end,money(r.refunds))+row(name+' incl. reinvested savings',money(r.alt))+'<small>Break-even is the annual net PRS return needed to match '+name+'.</small>'
 if(p.costs){
  const gross=project({...p,costs:null})
  $('breakdown').insertAdjacentHTML('beforeend',row('Investor costs and lost growth on '+name,money(gross.alt-r.alt))+row('Investor costs and lost growth on PRS savings',money(gross.refunds-r.refunds)))
 }
 const ages=Array.from({length:p.end-18},(_,i)=>i+18), gaps=ages.map(age=>project({...p,age}).gap)
 const winners=ages.filter((a,i)=>gaps[i]>.5)
 $('ageNote').textContent=!winners.length?'No tested starting age gives PRS a lead above RM0.50.':winners.length===ages.length?'PRS leads at every tested starting age.':winners.length===p.end-winners[0]?'PRS takes the lead for starting ages '+winners[0]+' to '+(p.end-1)+'.':'The first tested age where PRS leads is '+winners[0]+'. The advantage varies with age.'
 const sample=[...new Set([18,25,30,35,40,45,50,p.age,p.end-1,...(winners.length?[winners[0]]:[])])].filter(a=>a<p.end).sort((a,b)=>a-b)
 const max=Math.max(1,...gaps.map(Math.abs))
 $('sweep').innerHTML=sample.map(a=>'<div class="row '+(gaps[a-18]>=0?'gain':'loss')+'"><span>Age '+a+'</span><div class="bar"><i style="width:'+100*Math.abs(gaps[a-18])/max+'%"></i></div><b>'+money(gaps[a-18])+'</b></div>').join('')
 chart(r.path,p.age,name)
 window.syncPickers?.()
}
function table(){
 window.syncPickers?.()
 const start=+$('period').value, cols=[start,start+1,start+2,start+3,9,10]
 let rows=funds.filter(f=>f[1].toLowerCase().includes($('query').value.toLowerCase())&&(!$('category').value||f[2]===$('category').value)&&(!$('type').value||f[3]===($('type').value==='Shariah')))
 rows.sort((a,b)=>a[sort]==null?b[sort]==null?0:1:b[sort]==null?-1:dir*(sort===1?a[1].localeCompare(b[1]):a[sort]-b[sort]))
 const vals=rows.map(f=>f[start+2]).filter(x=>x!=null).sort((a,b)=>a-b),m=vals.length/2
 $('stats').textContent=rows.length+' entries · '+vals.length+' with five years of data'+(m?' · Median '+pct((vals[Math.floor(m)]+vals[Math.ceil(m)-1])/2):'')
 $('head').innerHTML='<tr>'+['Fund','1 yr','3 yr','5 yr','7 yr','Sales','Mgmt'].map((label,i)=>{let j=i?cols[i-1]:1;return '<th><button data-sort="'+j+'">'+label+(sort===j?dir===1?' ↑':' ↓':' ↕')+'</button></th>'}).join('')+'</tr>'
 $('body').innerHTML=rows.map(f=>'<tr><td><button '+(f[start+2]==null?'disabled ':'')+'data-fund="'+f[0]+'">'+f[1]+' ↗</button><small>'+f[2]+(f[3]?' · Shariah':'')+' · '+f[4]+'</small><small><a href="'+f[21]+'" target="_blank" rel="noopener noreferrer">'+f[20]+' ↗</a>'+(f[start+2]==null?' · No 5y result':'')+'</small>'+(f[22]?'<small class="loss">'+f[22]+'</small>':'')+'</td>'+cols.map(j=>f[j]).map(v=>'<td class="'+(v<0?'loss':'')+'">'+pct(v)+'</td>').join('')+'</tr>').join('')
}
$('head').onclick=e=>{let j=+e.target.dataset.sort;if(j){dir=sort===j?-dir:j===1?1:-1;sort=j;table()}}
$('body').onclick=e=>{
 if(e.target.dataset.fund)chooseFund(+e.target.dataset.fund,+$('period').value)
}
$('controls').onsubmit=e=>e.preventDefault()
$('controls').oninput=e=>{
 if(e.target.id==='benchmark')$('other').value=presets[e.target.value]
 render()
}
$('controls').onchange=e=>{if(e.target.type==='number')e.target.value=num(e.target.id);render()}
$('resetInputs').onclick=()=>{$('controls').reset();$('advancedRelief').open=false;chosen='';selectedFund=0;pickerPeriod=14;updateFundLabel();$('lastYear').replaceChildren();$('end').min=55;$('end').value=55;render()}
$('funds').oninput=e=>{if(e.target.id==='period'){sort=0;dir=1}table()}
function page(){
 const current=['funds','research'].includes(location.hash.slice(1))?location.hash.slice(1):'calculator'
 document.querySelectorAll('section').forEach(s=>s.hidden=s.id!==current)
 document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+current))
 if(current==='calculator')render()
 if(current==='funds')table()
 window.scrollTo(0,0)
}
onhashchange=page
onresize=()=>{if(!$('calculator').hidden)render()}
page()
 for(const option of $('benchmark').options){
  if(option.value!=='Custom')option.dataset.rate=annualRate(presets[option.value])
 }
 window.initPickers()

document.querySelectorAll('.info:not(.fee-box .info)').forEach(bindHelp)
function closeHelp(){
 document.querySelectorAll('.info.visible').forEach(button=>button.classList.remove('visible'))
}
function bindHelp(button){
 const group=button.parentElement
 function showHelp(){closeHelp();button.classList.add('visible')}
 button.onpointerenter=e=>{if(e.pointerType==='mouse')showHelp()}
 group.onpointerleave=e=>{if(e.pointerType==='mouse')button.classList.remove('visible')}
 button.onfocus=()=>{if(button.matches(':focus-visible'))showHelp()}
 button.onblur=()=>button.classList.remove('visible')
 button.onclick=e=>{
  if(e.pointerType==='touch' && button.classList.contains('visible'))closeHelp()
  else showHelp()
 }
}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.field-title'))closeHelp()})
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeHelp()})
window.addEventListener('hashchange',closeHelp)

const returnCell=n=>n==null?'—':n.toFixed(2)+'%'
const historyRow=cells=>'<tr>'+cells.map(v=>'<td>'+v+'</td>').join('')+'</tr>'
const series=[etfs.VWRA.usd,etfs.VWRA.myr,etfs.CSPX.usd,etfs.CSPX.myr]
$('etfHistory').innerHTML=fxEnds.map(([date,fx],i)=>historyRow([date,fx.toFixed(4),...series.map(a=>returnCell(a[i-1]))])).join('')+
 historyRow(['Annualised','—',...series.map(a=>returnCell(annualised(a)))])

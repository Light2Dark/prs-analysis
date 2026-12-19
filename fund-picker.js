const fundButton=$('fundButton'), menu=$('fundMenu'), search=$('fundSearch')
const provider=f=>f[1].match(/^(Hong Leong|Public Mutual|\S+)/)[0]
const shortName=f=>f[1].slice(provider(f).length).trim().replace(/^[- ]+|\bPRS\b[- ]*/g,'').trim()
const byProvider=[...funds].sort((a,b)=>provider(a).localeCompare(provider(b))||a[1].localeCompare(b[1]))
let selectedFund=0, activeOption, pickerPeriod=14
function medianFor(column){
 const values=funds.map(f=>f[column]).filter(v=>v!=null).sort((a,b)=>a-b)
 const mid=values.length/2
 return {count:values.length,value:Number(((values[Math.floor(mid)]+values[Math.ceil(mid)-1])/2).toFixed(3))}
}
function updateFundLabel(){
 const col=pickerPeriod+2
 const median=medianFor(col)
 const period=col===16?'Dec 2025':'Oct 2026'
 const fund=funds.find(f=>f[0]===selectedFund)
 const title=fund?fund[1]:selectedFund===0?'PRS median':'Custom PRS'
 $('fundTitle').textContent=title
 fundButton.title=title
 fundButton.dataset.fundId=selectedFund
 $('fundHelp').textContent='The median uses the '+median.count+' of '+funds.length+' fund classes with five-year annualised returns through '+period+'. Fund returns already reflect management fees. Check the sales charge against your distributor’s quote'
 $('fundPeriod').textContent='5 years to '+period+' · annualised'
 $('medianReturn').textContent=annualRate(median.value)
 $('fundMedian').setAttribute('aria-selected',selectedFund===0)
 const custom=selectedFund===-1
 $('fundCustom').setAttribute('aria-selected',custom)
 $('rateValue').textContent=annualRate(Number($('rate').value))
 $('rateValue').hidden=custom
 $('customRate').hidden=!custom
 $('rateEditor').hidden=!custom
 $('rate').disabled=!custom
 if(custom)$('rateLabel').htmlFor='rate'
 else $('rateLabel').removeAttribute('for')
 if(fund){
  const note=fund[22]?.startsWith('January PPA')?'':fund[22]
  $('fundHelp').textContent=['Five-year annualised return through '+period+' after fund expenses',note].filter(Boolean).join(' · ')
 }else if(custom){
  $('fundHelp').textContent='Enter your own annual PRS return after fund expenses'
 }
}
function chooseFund(id,period=pickerPeriod){
 const col=period+2
 const fund=funds.find(f=>f[0]===id)
 if(id>0&&(!fund||fund[col]==null))return
 pickerPeriod=period
 selectedFund=id
 if(id!==-1)$('rate').value=fund?fund[col]:medianFor(col).value
 $('load').value=fund?fund[9]:0
 chosen=id===-1?'Enter your own annual PRS return after fund expenses':(fund?fund[1]:'PRS median')+' · '+(col===16?'2021–25':'Nov 2021–Oct 2026')
 updateFundLabel()
 if(menu.matches(':popover-open'))menu.hidePopover()
 if(location.hash==='#funds')location.hash='calculator'
 else render()
 if(id===-1)$('rate').select()
}
function highlight(option){
 activeOption?.classList.remove('current')
 activeOption=option
 option.classList.add('current')
 search.setAttribute('aria-activedescendant',option.id)
 option.scrollIntoView({block:'nearest'})
}
function listFunds(){
 const query=search.value.trim().toLowerCase().split(/\s+/)
 const col=pickerPeriod+2
 const rows=byProvider.filter(f=>query.every(word=>f[1].toLowerCase().includes(word)))
 const list=$('fundList')
 list.innerHTML=rows.map((f,i)=>{
  const heading=i&&provider(rows[i-1])===provider(f)?'':(i?'</div>':'')+'<div class="fund-group" role="group" aria-label="'+provider(f)+'"><div class="provider" aria-hidden="true">'+providerIcon(provider(f))+provider(f)+'</div>'
  const result=f[col]==null?'No five-year return':annualRate(f[col])
  return heading+'<div title="'+f[1]+' · '+result+'" aria-label="'+f[1]+', '+result+'" class="fund-option" role="option" id="prsOption'+f[0]+'" data-id="'+f[0]+'" aria-selected="'+(selectedFund===f[0])+'" aria-disabled="'+(f[col]==null)+'"><span>'+shortName(f)+'</span><b>'+(f[col]==null?'—':result)+'</b></div>'
 }).join('')+(rows.length?'</div>':'<p role="status">No matching funds</p>')
 $('fundOptions').scrollTop=0
 const first=query.includes('custom')?$('fundCustom'):list.querySelector('[aria-disabled=false]')
 if(search.value.trim()&&!first){
  activeOption=null
  search.removeAttribute('aria-activedescendant')
  menu.querySelector('.current')?.classList.remove('current')
 }else highlight(search.value.trim()?first:$('fundOptions').querySelector('[aria-selected=true]')||$('fundMedian'))
}
function positionFunds(event){
 if(event?.newState!=='open'&&!menu.matches(':popover-open'))return
 const r=fundButton.getBoundingClientRect(),v=window.visualViewport
 const height=v?.height||innerHeight,top=v?.offsetTop||0
 const width=Math.min(Math.max(355,r.width),innerWidth-24)
 const below=height+top-r.bottom-16,above=r.top-top-16
 const up=below<310&&above>below
 menu.style.width=width+'px'
 menu.style.left=Math.max(12,Math.min(r.left,innerWidth-width-12))+'px'
 const menuHeight=Math.min(435,height-20,Math.max(285,up?above:below))
 menu.style.height=menuHeight+'px'
 menu.style.top=Math.max(top+10,Math.min(top+height-menuHeight-10,up?r.top-menuHeight-6:r.bottom+6))+'px'
}
// Native toggle fires after the browser can already paint the popover.
menu.addEventListener('beforetoggle',event=>{
 if(event.newState!=='open')return
 positionFunds(event)
 search.value=''
 listFunds()
})
menu.ontoggle=()=>{
 const open=menu.matches(':popover-open')
 fundButton.setAttribute('aria-expanded',open)
 if(!open)return
 $('fundOptions').scrollTop=0
 activeOption?.scrollIntoView({block:'nearest'})
 search.focus({preventScroll:true})
}
search.oninput=listFunds
search.onkeydown=e=>{
 if(e.key==='Enter'){
  e.preventDefault()
  if(activeOption)chooseFund(+activeOption.dataset.id)
 }else if(['ArrowUp','ArrowDown'].includes(e.key)){
  e.preventDefault()
  const items=[...menu.querySelectorAll('[role=option]:not([aria-disabled=true])')]
  const i=items.indexOf(activeOption)+(e.key==='ArrowDown'?1:-1)
  highlight(items[Math.min(items.length-1,Math.max(0,i))])
 }
}
$('fundOptions').onclick=e=>{
 const item=e.target.closest('[data-id]')
 if(item)chooseFund(+item.dataset.id)
}
$('allFunds').textContent='View all '+funds.length+' funds & compare →'
$('allFunds').onclick=()=>{
 menu.hidePopover()
 $('period').value=pickerPeriod
 for(const id of ['query','category','type'])$(id).value=''
}
menu.addEventListener('focusout',e=>{if(e.relatedTarget&&e.relatedTarget!==fundButton&&!menu.contains(e.relatedTarget))menu.hidePopover()})
window.addEventListener('scroll',positionFunds)
window.addEventListener('resize',positionFunds)
window.visualViewport?.addEventListener('resize',positionFunds)
window.addEventListener('hashchange',()=>menu.hidePopover())
updateFundLabel()

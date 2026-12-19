const PPA_MAINTENANCE_FEE=8
function tax(income,next=false){
  let total=0, lower=0
  for(const [upper,rate] of [[5000,0],[20000,1],[35000,3],[50000,6],[70000,11],[100000,next?18:19],[150000,next?24:25],[400000,25],[600000,26],[next?1000000:2000000,28],[Infinity,30]]){
    total+=Math.max(0,Math.min(income,upper)-lower)*rate/100
    lower=upper
  }
  return Math.max(0,total-(income<=35000?400:0))
}
// Standard USD orders. Hold the MYR reference rate fixed for the USD minimum.
const fsmLondon=Object.freeze({commission:0.15,minimumUSD:20,usdMYR:4.061,stampCap:200})
function orderFees(value,c){
  if(value<=0)return 0
  const commission=Math.max(c.minimumUSD*c.usdMYR,value*c.commission/100)
  return commission+Math.min(c.stampCap,Math.ceil(value/1000))
}
function buyOrder(budget,c){
  if(budget<orderFees(1,c)+0.01)return {unitsValue:0,cash:budget,fees:0}
  // Maximise the order in sen without crossing a duty step or exceeding the budget.
  let lo=0,hi=Math.floor(budget*100)
  while(lo<hi){
    const mid=Math.ceil((lo+hi)/2)
    if(mid/100+orderFees(mid/100,c)<=budget+1e-9)lo=mid
    else hi=mid-1
  }
  const unitsValue=lo/100,fees=orderFees(unitsValue,c)
  return {unitsValue,fees,cash:Math.max(0,budget-unitsValue-fees)}
}
function afterTrade(value,costs){
  if(!costs||!value)return value
  if(costs.minimumUSD)return Math.max(0,value-orderFees(value,costs))
  const brokerage=Math.max(costs.minimum,value*costs.commission/100)
  return Math.max(0,value-brokerage-costs.flat-value*(costs.conversion+costs.spread)/100)
}
function project({costs,age,end,income,amount,room,otherRoom,years,lastYear=2030,policy,rate,other,load,reinvest,fee=PPA_MAINTENANCE_FEE}){
  const horizon=end-age
  const relief=policy==='extend'?horizon:Math.min(5,horizon)
  const duration=years==='once'?1:years==='window'?5:years==='custom'?lastYear-2026+1:horizon
  const count=Math.min(horizon,Math.max(1,Math.floor(duration)))
  const saved=(r,next=false)=>tax(income,next)-tax(income-Math.min(amount,r),next)
  const saving=saved(room), altSaving=saved(otherRoom)
  const later=saved(room,true),altLater=saved(otherRoom,true)
  let base=0,refunds=0,alt=0,paid=0,rebates=0,path=[[0,0]]
  let refundCash=0,altCash=0
  let prsFees=0,altFees=0,altRebates=0,prsGrowth=0,altGrowth=0
  const custody=(costs?.custody||0)/100
  const orders=new Map()
  function purchase(amount){
    if(!costs?.minimumUSD)return {unitsValue:afterTrade(amount,costs),cash:0}
    if(!orders.has(amount))orders.set(amount,buyOrder(amount,costs))
    return orders.get(amount)
  }
  const growth=(1+other/100)*(1-(costs?.custody||0)/100)
  for(let i=0;i<horizon;i++){
    const active=i<count, cash=active?amount:0
    const cost=active&&i>0?fee:0
    const invested=cash/(1+load/100)
    prsFees+=cash-invested+cost
    prsGrowth+=(base+invested-cost)*rate/100
    base=(base+invested-cost)*(1+rate/100)
    paid+=cash
    const refund=active&&i<relief?(i?later:saving):0
    rebates+=refund
    const refundOrder=purchase(reinvest?refund:0),altOrder=purchase(cash)
    refundCash+=refundOrder.cash
    altCash+=altOrder.cash
    // Attribute actual gains separately from account and trading costs.
    const altDeposit=alt+altOrder.unitsValue
    const altRefund=active?(i?altLater:altSaving):0
    altRebates+=altRefund
    prsGrowth+=refunds*other/100
    altGrowth+=altDeposit*other/100
    prsFees+=refunds*(1+other/100)*custody+(reinvest?refund:0)-refundOrder.unitsValue-refundOrder.cash
    altFees+=altDeposit*(1+other/100)*custody+cash-altOrder.unitsValue-altOrder.cash
    refunds=refunds*growth+refundOrder.unitsValue
    alt=altDeposit*growth+(reinvest?altRefund:0)
    path.push([base+refundCash+afterTrade(refunds,costs),altCash+afterTrade(alt,costs)])
  }
  prsFees+=refunds-afterTrade(refunds,costs)
  altFees+=alt-afterTrade(alt,costs)
  refunds=refundCash+afterTrade(refunds,costs)
  alt=altCash+afterTrade(alt,costs)
  return {prsFees,altFees,prsGrowth,altGrowth,altRebates,path,base,refunds,alt,paid,rebates,saving,later,altSaving,count,total:base+refunds,gap:base+refunds-alt}
}
function required(p){
  let lo=-99,hi=100
  for(let i=0;i<40;i++){
    const rate=(lo+hi)/2
    if(project({...p,rate}).gap>0)hi=rate
    else lo=rate
  }
  return hi
}
if(typeof module!=='undefined')module.exports={tax,project,required,fsmLondon,orderFees,buyOrder}

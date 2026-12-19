const assert=require('node:assert/strict')
const {project,required,tax}=require('./model')
const funds=require('./funds')
assert.equal(funds.length,79)
assert.equal(new Set(funds.map(r=>r[1])).size,79)
const csv=require('node:fs').readFileSync('funds.csv','utf8').trim().split('\n').slice(1)
funds.forEach((row,i)=>{
  assert.equal(row.join(','),csv[i])
  assert.equal(row[0],i+1)
  for(let k=0;k<3;k++){
    const annual=row[6+k],cumulative=row[11+k]
    if(annual==null)assert.equal(cumulative,null)
    else assert.ok(Math.abs(annual-100*((1+cumulative/100)**(1/(3+2*k))-1))<.03)
  }
})
for(const [index,count,median] of [[7,57,2.73],[14,77,4.53],[15,74,6.255],[16,56,1.965],[17,54,4.66]]){
 const a=funds.map(r=>r[index]).filter(Number.isFinite).sort((a,b)=>a-b)
 assert.equal(a.length,count)
 assert.ok(Math.abs((a[Math.floor(count/2)]+a[Math.ceil(count/2)-1])/2-median)<1e-6)
}
assert.equal(tax(35000),200)
assert.equal(tax(37000),720)
assert.equal(tax(2000000),528400)
assert.equal(tax(1000000,true),247600)
const p={age:30,end:55,income:110000,room:3000,otherRoom:0,amount:3000,load:0,fee:8,reinvest:true,years:'window',rate:2.73,other:5.88}
const run=opts=>project({...p,...opts})
assert.equal(run().rebates,3630)
assert.equal(Math.round(run().gap),-15361)
assert.ok(run({age:44}).gap<0&&run({age:45}).gap>0)
assert.equal(run({years:'all'}).rebates,3630)
assert.equal(run({policy:'extend'}).count,5)
for(const [years,lastYear,count] of [['once',2030,1],['window',2030,5],['custom',2034,9],['custom',2060,25],['all',2030,25]]){
 const current=run({years,lastYear,policy:'current'})
 const extended=run({years,lastYear,policy:'extend'})
 assert.equal(current.paid,3000*count)
 assert.equal(extended.paid,current.paid)
 assert.equal(extended.alt,current.alt)
 assert.equal(extended.base,current.base)
 assert.equal(current.rebates,750+720*(Math.min(count,5)-1))
 assert.equal(extended.rebates,750+720*(count-1))
}
assert.equal(run({age:54}).count,1)
assert.equal(run({income:0}).rebates,0)
assert.equal(run({income:37000}).saving,550)
assert.ok(Math.abs(run({rate:5.88,fee:0,otherRoom:3000}).gap)<1e-6)
assert.equal(run({rate:0,load:3,amount:1030,years:'once'}).base,1000)
assert.ok(Math.abs(run({rate:required(p)}).gap)<1e-5)
console.log('Data, tax, timing and break-even checks passed.')
const matched={...p,rate:1.965}
assert.equal(Math.round(project(matched).gap),-19765)
assert.ok(project({...matched,age:46}).gap<0&&project({...matched,age:47}).gap>0)
assert.equal(funds.filter(f=>f[9]!==f[18]||f[10]!==f[19]).length,9)
assert.equal(funds[33][9],.5)
assert.equal(funds[27][10],1)
assert.ok(funds.filter(f=>f[1].startsWith('Kenanga')).every(f=>f[10]===1))
assert.equal(funds.filter(f=>f[20]==='PPA only').length,1)
for(const [income,amount] of [[70000,3700],[100000,9100],[150000,21100],[400000,83600],[600000,135600]])assert.equal(tax(income,true),amount)
const annual=[750,720,720,720,720]
const fv=(xs,rate)=>xs.reduce((v,x,i)=>v+x*rate**(25-i),0)
assert.ok(Math.abs(project(matched).total-fv([3000,2992,2992,2992,2992],1.01965)-fv(annual,1.0588)/1.0588)<1e-6)
assert.ok(Math.abs(project(matched).alt-fv(annual.map(()=>3000),1.0588))<1e-6)

const {etfs,fxEnds,annualised}=require('./etfs')
const quotes=require('node:fs').readFileSync('audit/etf-fx.csv','utf8').trim().split('\n').slice(1)
assert.equal(quotes.length,6)
quotes.forEach((line,i)=>{
 const [date,bid,mid,ask]=line.split(',')
 assert.deepEqual(fxEnds[i],[date,+mid])
 assert.ok(Math.abs((+bid + +ask)/2-mid)<1e-10)
})
assert.deepEqual(etfs.VWRA.usd.map(n=>n.toFixed(1)),['18.3','-18.1','22.0','17.2','22.6'])
for(const [symbol,usdGrowth,expected] of [['VWRA',1.6989896216289555,11.43],['CSPX',1.934842833855639,14.36]]){
 const fund=etfs[symbol]
 assert.equal(fund.rate,expected)
 const endValue=usdGrowth*4.061/4.017
 assert.ok(Math.abs((1+annualised(fund.myr)/100)**5-endValue)<1e-12)
}
const costs={commission:1,minimum:10,flat:2,spread:.2,conversion:.3,custody:1}
const example=run({age:54,costs,other:0})
const beforeSale=(3000-30-2-15)*.99
assert.ok(Math.abs(example.alt-(beforeSale*.985-2))<1e-8)
assert.equal(example.refunds,(750-12-3.75)*.995-12)
const fixed={commission:0,minimum:10,flat:0,spread:0,conversion:0,custody:0}
const once=run({years:'once',costs:fixed,other:0})
assert.equal(once.alt,2980)
assert.equal(once.refunds,730)
assert.equal(once.path.at(-1)[0],once.total)
assert.equal(once.path.at(-1)[1],once.alt)
assert.equal(run({costs:fixed,amount:10}).alt,0)
assert.equal(run({costs:fixed,reinvest:false}).refunds,0)
console.log('ETF currency, annualisation and investor fee checks passed.')
const {fsmLondon,orderFees,buyOrder}=require('./model')
assert.equal(fsmLondon.usdMYR,fxEnds.at(-1)[1])
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b)
near(buyOrder(3000,fsmLondon).fees,84.22)
near(buyOrder(750,fsmLondon).fees,82.22)
near(buyOrder(1082.75,fsmLondon).cash,.53)
near(orderFees(100000,fsmLondon),250)
near(orderFees(300000,fsmLondon),650)
const single=run({costs:fsmLondon,years:'once',other:0})
near(single.alt,3000-2*84.22)
near(single.refunds,750-2*82.22)
near(single.path.at(-1)[1],single.alt)
near(run({costs:fsmLondon,amount:50,years:'once'}).alt,50)
console.log('FSMOne minimum, stamp duty, cash and sale checks passed.')
for(const opts of [{},{years:'all',policy:'extend',otherRoom:3000},{rate:-10,other:-8,load:3,otherRoom:2000,reinvest:false},{costs:fsmLondon,load:1.5,years:'all'},{costs:fsmLondon,amount:50},{costs,years:'once'}]){
 const out=run(opts)
 near(out.paid+out.prsGrowth-out.prsFees+(opts.reinvest===false?0:out.rebates),out.total)
 near(out.paid+out.altGrowth-out.altFees+(opts.reinvest===false?0:out.altRebates),out.alt)
}
near(run().prsFees,32)
near(run({years:'all',otherRoom:3000}).altRebates,18030)
console.log('Projected gain reconciliation passed.')

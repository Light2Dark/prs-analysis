import './selects.jsx'
import React from 'react'
import {createRoot} from 'react-dom/client'
import {AreaChart, Area, CartesianGrid, XAxis, YAxis, Tooltip} from 'recharts'

const root = createRoot(document.getElementById('plot'))
const axis = {tickLine:false,axisLine:false,tick:{fontSize:11,fill:'var(--muted)'}}
const compact = new Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1})
window.chart = (data,age,name) => {
  const width = document.getElementById('plot').clientWidth
  const series = data.map(([prs,alt],i)=>({age:age+i,prs,alt}))
  const keys = ['prs','alt']
  const labels = [document.querySelector('#legend div').firstChild.textContent,name]
  const color = key => 'var(--'+key+')'
  function Balance({active,payload}) {
    if(!active || !payload?.length) return null
    const point = payload[0].payload
    return <div className="tooltip">Age {point.age}
      {keys.map((key,i)=><div key={key} style={{color:color(key)}}>{labels[i]} <b>{money(point[key])}</b></div>)}
    </div>
  }
  root.render(<AreaChart width={width} height={width<480?215:265} data={series}
    margin={{top:16,right:16,bottom:4,left:0}} title="Projected balances by age">
    <defs>{keys.map(key=><linearGradient key={key} id={key+'Fill'} x1="0" x2="0" y1="0" y2="1">
      <stop offset="0%" stopColor={color(key)} stopOpacity={0.16}/>
      <stop offset="100%" stopColor={color(key)} stopOpacity={0}/>
    </linearGradient>)}</defs>
    <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 3"/>
    <XAxis {...axis} dataKey="age" interval="preserveStartEnd" minTickGap={width<480?30:55} tickMargin={10}/>
    <YAxis {...axis} width={52} tickFormatter={v=>compact.format(v)} tickMargin={8}/>
    <Tooltip content={<Balance/>} isAnimationActive={false} cursor={{stroke:'var(--muted)',strokeDasharray:'3 3'}}/>
    {keys.map((key,i)=><Area key={key} dataKey={key} type="linear" stroke={color(key)}
      strokeWidth={2.5} strokeDasharray={i?'6 5':undefined} fill={'url(#'+key+'Fill)'}
      dot={false} activeDot={{r:5}} isAnimationActive={false}/>)}
  </AreaChart>)
}

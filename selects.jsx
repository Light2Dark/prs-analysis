import React from 'react'
import {createRoot} from 'react-dom/client'
import * as Select from '@radix-ui/react-select'

function Chevron({up=false}){
  return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d={up?'M4 10l4-4 4 4':'M4 6l4 4 4-4'}/>
  </svg>
}
function Dropdown({field,label}){
  const id=field.id
  const options=Array.from(field.options)
  const title=opt=>opt.text
  const selected=options[field.selectedIndex]
  const rate=opt=>opt.dataset.rate && <span className="inline-rate">{opt.dataset.rate}</span>
  function choose(value){
    field.selectedIndex=Number(value)
    field.dispatchEvent(new Event('input',{bubbles:true}))
    field.dispatchEvent(new Event('change',{bubbles:true}))
  }
  return <Select.Root value={String(field.selectedIndex)} onValueChange={choose}>
    <Select.Trigger className="picker" id={id+'Picker'} aria-label={label} title={id==='benchmark'?selected.text:undefined}>
      <Select.Value>{title(selected)}</Select.Value>
      {rate(selected)}
      <Select.Icon className="picker-icon"><Chevron/></Select.Icon>
    </Select.Trigger>
    <Select.Portal>
      <Select.Content position="popper" sideOffset={5} collisionPadding={10} className={id==="benchmark"?"pick-menu benchmark-menu":"pick-menu"}>
        <Select.ScrollUpButton className="pick-scroll"><Chevron up/></Select.ScrollUpButton>
        <Select.Viewport>
          {options.map((opt,i)=>{
            return <Select.Item className={id==="benchmark"?"pick-choice benchmark-choice":"pick-choice"} key={opt.value} value={String(i)} textValue={title(opt)}>
              <Select.ItemText>{title(opt)}</Select.ItemText>
              {rate(opt)}
              <Select.ItemIndicator className="pick-check">✓</Select.ItemIndicator>
            </Select.Item>
          })}
        </Select.Viewport>
        <Select.ScrollDownButton className="pick-scroll"><Chevron/></Select.ScrollDownButton>
      </Select.Content>
    </Select.Portal>
  </Select.Root>
}

// Keep the native controls as the model's source of truth, including form reset.
window.initPickers=()=>{
  const updates=[]
  for(const field of document.querySelectorAll('select[id]')){
    const parent=field.closest('label')
    const label=field.getAttribute('aria-label')||parent.firstChild.textContent
    const host=document.createElement('span')
    host.className='picker-host'
    field.after(host)
    field.hidden=true
    if(parent)parent.htmlFor=field.id+'Picker'
    const root=createRoot(host)
    let previous
    updates.push(()=>{
      const key=[field.selectedIndex,field.length,field.dataset.age].join('/')
      if(previous===key||field.selectedIndex<0)return
      previous=key
      root.render(<Dropdown field={field} label={label}/>)
    })
  }
  window.syncPickers=()=>updates.forEach(update=>update())
  window.syncPickers()
}

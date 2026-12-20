import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import type { FiveYearField } from '../types.ts'
import { funds } from '../generated/funds.ts'
import { annualRate } from '../format.ts'
import { byId } from '../dom.ts'
import { byProvider } from './providers.tsx'
import { FundList } from './FundList.tsx'

interface FundPickerOptions {
  onChange: () => void
  onChosen: (text: string) => void
  onSelect?: (id: number, name: string) => void
}

export interface FundPickerController {
  choose(id: number, field?: FiveYearField): void
  reset(): void
  updateLabel(): void
}

interface ToggleLikeEvent extends Event {
  newState?: string
}

function medianFor(field: FiveYearField): { count: number; value: number } {
  const values = funds
    .map(fund => fund[field])
    .filter((value): value is number => value != null)
    .sort((a, b) => a - b)
  const mid = values.length / 2
  return { count: values.length, value: Number(((values[Math.floor(mid)] + values[Math.ceil(mid) - 1]) / 2).toFixed(3)) }
}

export function initFundPicker(options: FundPickerOptions): FundPickerController {
  const fundButton = byId<HTMLButtonElement>('fundButton')
  const menu = byId('fundMenu')
  const search = byId<HTMLInputElement>('fundSearch')
  let selectedFund = 0
  let activeOption: HTMLElement | null = null
  let pickerField: FiveYearField = 'dec25FiveYear'
  const listRoot = createRoot(byId('fundList'))

  function updateFundLabel(): void {
    const field = pickerField
    const median = medianFor(field)
    const period = field === 'dec25FiveYear' ? 'Dec 2025' : 'Oct 2026'
    const fund = funds.find(check => check.id === selectedFund)
    const title = fund ? fund.name : selectedFund === 0 ? 'PRS median' : 'Custom PRS'
    byId('fundTitle').textContent = title
    fundButton.title = title
    fundButton.dataset.fundId = String(selectedFund)
    byId('fundHelp').textContent =
      'The median uses the ' +
      median.count +
      ' of ' +
      funds.length +
      ' fund classes with five-year annualised returns through ' +
      period +
      '. Fund returns already reflect management fees. Check the sales charge against your distributor’s quote'
    byId('fundPeriod').textContent = 'Annualised return · 5 years to ' + period
    byId('medianReturn').textContent = annualRate(median.value)
    byId('fundMedian').setAttribute('aria-selected', String(selectedFund === 0))
    const custom = selectedFund === -1
    byId('fundCustom').setAttribute('aria-selected', String(custom))
    const rateInput = byId<HTMLInputElement>('rate')
    byId('rateValue').textContent = annualRate(Number(rateInput.value))
    byId('rateValue').hidden = custom
    byId('customRate').hidden = !custom
    byId('rateEditor').hidden = !custom
    rateInput.disabled = !custom
    const rateLabel = byId<HTMLLabelElement>('rateLabel')
    if (custom) rateLabel.htmlFor = 'rate'
    else rateLabel.removeAttribute('for')
    if (fund) {
      const note = fund.reviewNotes.startsWith('January PPA') ? '' : fund.reviewNotes
      byId('fundHelp').textContent = ['Five-year annualised return through ' + period + ' after fund expenses', note]
        .filter(Boolean)
        .join(' · ')
    } else if (custom) {
      byId('fundHelp').textContent = 'Enter your own annual PRS return after fund expenses'
    }
  }

  function renderList(rows: typeof funds): void {
    flushSync(() => {
      listRoot.render(<FundList rows={rows} selectedFund={selectedFund} field={pickerField} />)
    })
  }

  function highlight(option: HTMLElement | null): void {
    activeOption?.classList.remove('current')
    activeOption = option
    if (!option) {
      search.removeAttribute('aria-activedescendant')
      return
    }
    option.classList.add('current')
    search.setAttribute('aria-activedescendant', option.id)
    option.scrollIntoView({ block: 'nearest' })
  }

  function choose(id: number, field: FiveYearField = pickerField): void {
    const fund = funds.find(check => check.id === id)
    if (id > 0 && (!fund || fund[field] == null)) return
    pickerField = field
    selectedFund = id
    const rateInput = byId<HTMLInputElement>('rate')
    if (id !== -1) {
      const value = fund ? fund[field] : medianFor(field).value
      if (value != null) rateInput.value = String(value)
    }
    byId<HTMLInputElement>('load').value = fund ? String(fund.salesCharge) : '0'
    options.onChosen(
      id === -1
        ? 'Enter your own annual PRS return after fund expenses'
        : (fund ? fund.name : 'PRS median') + ' · ' + (field === 'dec25FiveYear' ? '2021–25' : 'Nov 2021–Oct 2026')
    )
    options.onSelect?.(id, id === -1 ? 'Custom PRS' : fund ? fund.name : 'PRS median')
    updateFundLabel()
    if (menu.matches(':popover-open')) menu.hidePopover()
    if (location.hash === '#funds') location.hash = 'calculator'
    else options.onChange()
    if (id === -1) rateInput.select()
  }

  function listFunds(): void {
    const query = search.value.trim().toLowerCase().split(/\s+/)
    const rows = byProvider.filter(fund => query.every(word => fund.name.toLowerCase().includes(word)))
    renderList(rows)
    byId('fundOptions').scrollTop = 0
    const first = query.includes('custom') ? byId('fundCustom') : byId('fundList').querySelector<HTMLElement>('[aria-disabled=false]')
    if (search.value.trim() && !first) {
      activeOption = null
      search.removeAttribute('aria-activedescendant')
      menu.querySelector('.current')?.classList.remove('current')
    } else {
      const target = search.value.trim()
        ? first
        : (byId('fundOptions').querySelector<HTMLElement>('[aria-selected=true]') ?? byId('fundMedian'))
      highlight(target)
    }
  }

  function positionFunds(event?: ToggleLikeEvent): void {
    if (event?.newState !== 'open' && !menu.matches(':popover-open')) return
    const r = fundButton.getBoundingClientRect()
    const v = window.visualViewport
    const height = v?.height || window.innerHeight
    const top = v?.offsetTop || 0
    const width = Math.min(Math.max(355, r.width), window.innerWidth - 24)
    const below = height + top - r.bottom - 16
    const above = r.top - top - 16
    const up = below < 310 && above > below
    menu.style.width = width + 'px'
    menu.style.left = Math.max(12, Math.min(r.left, window.innerWidth - width - 12)) + 'px'
    const menuHeight = Math.min(435, height - 20, Math.max(285, up ? above : below))
    menu.style.height = menuHeight + 'px'
    menu.style.top = Math.max(top + 10, Math.min(top + height - menuHeight - 10, up ? r.top - menuHeight - 6 : r.bottom + 6)) + 'px'
  }

  // Native toggle fires after the browser can already paint the popover.
  menu.addEventListener('beforetoggle', event => {
    const toggle = event as ToggleLikeEvent
    if (toggle.newState !== 'open') return
    positionFunds(toggle)
    search.value = ''
    listFunds()
  })
  menu.addEventListener('toggle', () => {
    const open = menu.matches(':popover-open')
    fundButton.setAttribute('aria-expanded', String(open))
    if (!open) return
    byId('fundOptions').scrollTop = 0
    activeOption?.scrollIntoView({ block: 'nearest' })
    search.focus({ preventScroll: true })
  })
  search.addEventListener('input', listFunds)
  search.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault()
      if (activeOption) choose(Number(activeOption.dataset.id))
    } else if (['ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault()
      const items = [...menu.querySelectorAll<HTMLElement>('[role=option]:not([aria-disabled=true])')]
      const i = items.indexOf(activeOption as HTMLElement) + (event.key === 'ArrowDown' ? 1 : -1)
      highlight(items[Math.min(items.length - 1, Math.max(0, i))])
    }
  })
  byId('fundOptions').addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-id]') : null
    if (target) choose(Number(target.dataset.id))
  })
  const allFunds = byId<HTMLAnchorElement>('allFunds')
  allFunds.textContent = 'View all ' + funds.length + ' funds & compare →'
  allFunds.addEventListener('click', () => {
    menu.hidePopover()
    for (const id of ['query', 'provider', 'category', 'type']) byId<HTMLInputElement | HTMLSelectElement>(id).value = ''
  })
  menu.addEventListener('focusout', event => {
    const related = event.relatedTarget as Node | null
    if (related && related !== fundButton && !menu.contains(related)) menu.hidePopover()
  })
  window.addEventListener('scroll', positionFunds)
  window.addEventListener('resize', positionFunds)
  window.visualViewport?.addEventListener('resize', positionFunds)
  window.addEventListener('hashchange', () => menu.hidePopover())

  updateFundLabel()

  return {
    choose,
    reset() {
      selectedFund = 0
      pickerField = 'dec25FiveYear'
      updateFundLabel()
    },
    updateLabel: updateFundLabel
  }
}

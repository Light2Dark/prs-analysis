import { createRoot } from 'react-dom/client'
import type { PolicyOption, ProjectInput, YearsOption } from './types.ts'
import { funds } from './generated/funds.ts'
import { etfs, isEtfKey } from './etfs.ts'
import { fsmLondon, PPA_MAINTENANCE_FEE, project, required } from './model.ts'
import { annualRate, money, pct } from './format.ts'
import { byId } from './dom.ts'
import { provider, providerIcons } from './components/providers.tsx'
import { buildFeePanel } from './feeLines.ts'
import { initPickers } from './components/Dropdown.tsx'
import { initFundPicker } from './components/FundPicker.tsx'
import { initHelp } from './help.ts'
import { BalanceChart } from './components/BalanceChart.tsx'
import { Breakdown } from './components/Breakdown.tsx'
import { FeeLines } from './components/FeeLines.tsx'
import { FundTable } from './components/FundTable.tsx'
import { Gains } from './components/Gains.tsx'
import { EtfHistoryTable, Headline, Legend } from './components/Header.tsx'
import { AgeSweep, Policies, StmtNotes } from './components/Outlook.tsx'

const presets: Record<string, number> = {
  EPF: 5.88,
  'EPF Shariah': 5.65,
  FD: 2.17,
  VWRA: etfs.VWRA.rate,
  CSPX: etfs.CSPX.rate,
  Custom: 5
}

const isEPF = (name: string): boolean => name === 'EPF' || name === 'EPF Shariah'
const num = (id: string): number => {
  const field = byId<HTMLInputElement>(id)
  return Math.min(+field.max, Math.max(+field.min, +field.value))
}

function syncAge(): { age: number; end: number; minEnd: number; note: string } {
  const endField = byId<HTMLInputElement>('end')
  const age = Math.round(num('age'))
  const minEnd = Math.max(55, age + 1)
  const maxEnd = +endField.max
  endField.min = String(minEnd)
  const raw = endField.value === '' ? NaN : +endField.value
  const editing = document.activeElement === endField
  const end = Number.isFinite(raw) ? Math.min(maxEnd, Math.max(minEnd, Math.round(raw))) : minEnd
  let note = ''
  if (!Number.isFinite(raw)) {
    if (editing) note = 'Enter a target age from ' + minEnd + ' to ' + maxEnd + '.'
  } else if (raw > maxEnd) {
    note = 'Target age is capped at ' + maxEnd + '.'
  } else if (raw < minEnd) {
    note = editing
      ? 'Target age must be at least ' + minEnd + (minEnd > 55 ? ' (above current age)' : ' · PRS withdrawals normally begin at 55') + '.'
      : 'Target age raised to ' + end + ' to stay above your current age.'
  }
  if (!editing && endField.value !== String(end)) endField.value = String(end)
  return { age, end, minEnd, note }
}

type AppInputs = ProjectInput & { minEnd: number; note: string }

function inputs(): AppInputs {
  const { age, end, minEnd, note } = syncAge()
  const benchmark = byId<HTMLSelectElement>('benchmark').value
  const once = byId<HTMLSelectElement>('frequency').value === 'once'
  const years = once ? 'once' : (byId<HTMLSelectElement>('years').value as YearsOption)
  const last = 2025 + end - age
  const select = byId<HTMLSelectElement>('lastYear')
  if (select.options.length !== last - 2025 || select.dataset.age !== String(age)) {
    select.dataset.age = String(age)
    const previous = Number(select.value) || 2030
    select.replaceChildren(...Array.from({ length: last - 2025 }, (_, i) => new Option(`${2026 + i} (age ${age + i})`, String(2026 + i))))
    select.value = String(Math.min(previous, last))
  }
  byId('untilField').hidden = once
  byId('yearField').hidden = years !== 'custom'
  const amountLabel = byId('amountLabel')
  amountLabel.textContent = once ? 'Contribution amount' : 'Annual contribution'
  document
    .querySelector<HTMLButtonElement>('button[aria-describedby="amountHelp"]')
    ?.setAttribute('aria-label', 'More about ' + (amountLabel.textContent ?? '').toLowerCase())
  const lastYear = Number(select.value)
  const relevant = !once && last > 2030 && (years === 'all' || (years === 'custom' && lastYear > 2030))
  byId('policyField').hidden = !relevant
  const policy = relevant ? (byId<HTMLSelectElement>('policy').value as PolicyOption) : 'current'
  const p: AppInputs = {
    age,
    end,
    minEnd,
    note,
    income: num('income'),
    amount: num('amount'),
    room: num('room'),
    otherRoom: isEPF(benchmark) ? num('otherRoom') : 0,
    rate: num('rate'),
    other: num('other'),
    load: num('load'),
    fee: PPA_MAINTENANCE_FEE,
    years,
    lastYear,
    policy,
    reinvest: byId<HTMLInputElement>('reinvest').checked
  }
  if (isEtfKey(benchmark)) p.costs = fsmLondon
  return p
}

const headlineRoot = createRoot(byId('headline'))
const legendRoot = createRoot(byId('legend'))
const plotRoot = createRoot(byId('plot'))
const gainsRoot = createRoot(byId('gainStories'))
const breakdownRoot = createRoot(byId('breakdown'))
const stmtNotesRoot = createRoot(byId('stmtNotes'))
const policiesRoot = createRoot(byId('policies'))
const sweepRoot = createRoot(byId('sweep'))
const prsFeesRoot = createRoot(byId('prsFees'))
const feeDetailsRoot = createRoot(byId('feeDetails'))
const comparisonFeesRoot = createRoot(byId('comparisonFees'))
const comparisonDetailRoot = createRoot(byId('comparisonDetail'))
const tableRoot = createRoot(byId('fundTableRoot'))
const etfHistoryRoot = createRoot(byId('etfHistory'))

const otherHelpByPreset: Record<string, string> = {
  EPF: 'EPF Conventional 2021–25 geometric mean',
  'EPF Shariah': 'EPF Shariah 2021–25 geometric mean',
  FD: 'BNM October 2026. Assumes 12-month fixed deposits held to maturity and renewed annually at the same rate. Early withdrawals may result in forfeited interest',
  VWRA: 'VWRA 2021–25 annualised return before trading costs',
  CSPX: 'CSPX 2021–25 annualised return before trading costs',
  Custom: 'Illustrative rate'
}

byId<HTMLSelectElement>('provider').append(
  ...Object.keys(providerIcons)
    .sort((a, b) => a.localeCompare(b))
    .map(name => new Option(name, name))
)
for (const option of byId<HTMLSelectElement>('benchmark').options) {
  if (option.value !== 'Custom' && presets[option.value] != null) option.dataset.rate = annualRate(presets[option.value])
}

let chosen = ''
const syncPickers = initPickers()
initHelp()
const fundPicker = initFundPicker({
  onChange: () => render(),
  onChosen: text => {
    chosen = text
  }
})

function render(): void {
  const p = inputs()
  const r = project(p)
  const name = byId<HTMLSelectElement>('benchmark').value
  const span = r.count === 1 ? 'One payment in 2026' : r.count + ' annual payments from 2026 to ' + (2025 + r.count)
  byId('schedule').textContent = span + ' · ' + money(r.paid) + ' contributed to each option'
  const showPolicy = r.count > 5 && r.later > 0
  byId('policyResults').hidden = !showPolicy
  if (showPolicy) policiesRoot.render(<Policies input={p} result={r} name={name} />)
  const excess = p.amount - 3000
  byId('amountNotice').textContent =
    excess > 0 ? 'The ' + money(excess) + ' above the RM3,000 annual limit earns no additional PRS tax relief.' : ''
  byId('rates').textContent =
    'Net annual assumptions · PRS ' +
    pct(p.rate) +
    ' / ' +
    name +
    ' ' +
    pct(p.other) +
    ' · Sales charge ' +
    pct(p.load) +
    (p.costs ? ' · FSMOne standard London order estimates' : '')
  byId('agePreset').hidden = !(p.minEnd === 55 && p.end !== 55)
  byId('ageNotice').textContent = p.note
  byId('epfRoom').style.display = isEPF(name) ? '' : 'none'
  const customInvestment = name === 'Custom'
  byId('customOther').hidden = !customInvestment
  byId('otherEditor').hidden = !customInvestment
  byId<HTMLInputElement>('other').disabled = !customInvestment
  byId('rateHelp').textContent = (chosen || 'PRS 2021–25 median').trimEnd().replace(/\.$/, '')
  byId('otherHelp').textContent =
    'Annual returns in MYR · ' + (p.other === presets[name] ? otherHelpByPreset[name] : 'Custom alternative rate')
  const feePanel = buildFeePanel(p, name, r.count, Number(byId<HTMLButtonElement>('fundButton').dataset.fundId || 0))
  prsFeesRoot.render(<FeeLines lines={feePanel.prs} idPrefix="prsFees" />)
  feeDetailsRoot.render(<FeeLines lines={feePanel.details} idPrefix="feeDetails" />)
  byId('comparisonFeeBox').hidden = !feePanel.comparison
  if (feePanel.comparison) {
    comparisonFeesRoot.render(<FeeLines lines={feePanel.comparison.fees} idPrefix="comparisonFees" />)
    comparisonDetailRoot.render(<FeeLines lines={feePanel.comparison.detail} idPrefix="comparisonDetail" />)
  }
  const totalLabel = p.reinvest && r.rebates > 0 ? 'PRS + tax savings' : 'PRS'
  const altLabel = p.reinvest && (r.altSaving > 0 || (r.count > 1 && r.altLater > 0)) ? name + ' + tax savings' : name
  headlineRoot.render(<Headline result={r} name={name} />)
  legendRoot.render(<Legend totalLabel={totalLabel} total={r.total} altLabel={altLabel} alt={r.alt} />)
  gainsRoot.render(<Gains result={r} reinvest={p.reinvest} name={name} />)
  breakdownRoot.render(<Breakdown input={p} result={r} name={name} span={span} />)
  stmtNotesRoot.render(<StmtNotes span={span} amount={p.amount} name={name} prsReturn={required(p)} />)
  const ages = Array.from({ length: p.end - 18 }, (_, i) => i + 18)
  const gaps = ages.map(age => project({ ...p, age }).gap)
  const winners = ages.filter((_, i) => gaps[i] > 0.5)
  byId('ageNote').textContent = !winners.length
    ? 'No starting age puts PRS ahead.'
    : winners.length === ages.length
      ? 'PRS leads at every starting age.'
      : winners.length === p.end - winners[0]
        ? 'Reconsider PRS from age ' + winners[0] + '.'
        : 'PRS first leads from starting age ' + winners[0] + '.'
  const sample = [...new Set([18, 25, 30, 35, 40, 45, 50, p.age, p.end - 1, ...(winners.length ? [winners[0]] : [])])]
    .filter(a => a < p.end)
    .sort((a, b) => a - b)
  sweepRoot.render(<AgeSweep age={p.age} end={p.end} gaps={gaps} sample={sample} />)
  plotRoot.render(<BalanceChart data={r.path} age={p.age} labels={[totalLabel, altLabel]} width={byId('plot').clientWidth} />)
  syncPickers()
}

function table(): void {
  syncPickers()
  const query = byId<HTMLInputElement>('query').value.toLowerCase()
  const providerValue = byId<HTMLSelectElement>('provider').value
  const category = byId<HTMLSelectElement>('category').value
  const mandate = byId<HTMLSelectElement>('type').value
  const rows = funds.filter(
    fund =>
      fund.name.toLowerCase().includes(query) &&
      (!providerValue || provider(fund) === providerValue) &&
      (!category || fund.category === category) &&
      (!mandate || fund.shariah === (mandate === 'Shariah'))
  )
  tableRoot.render(<FundTable rows={rows} onChoose={(id, field) => fundPicker.choose(id, field)} />)
}

byId<HTMLFormElement>('controls').addEventListener('submit', event => event.preventDefault())
byId<HTMLFormElement>('controls').addEventListener('input', event => {
  const target = event.target as HTMLInputElement | HTMLSelectElement
  if (target.id === 'benchmark') byId<HTMLInputElement>('other').value = String(presets[target.value] ?? 5)
  render()
})
byId<HTMLFormElement>('controls').addEventListener('change', event => {
  const target = event.target as HTMLInputElement
  if (target.type !== 'number') return
  const value = num(target.id)
  target.value = String(target.id === 'age' || target.id === 'end' ? Math.round(value) : value)
  render()
})
byId<HTMLButtonElement>('agePreset').addEventListener('click', () => {
  byId<HTMLInputElement>('end').value = '55'
  render()
  byId<HTMLInputElement>('end').focus()
})
byId<HTMLButtonElement>('resetInputs').addEventListener('click', () => {
  byId<HTMLFormElement>('controls').reset()
  byId<HTMLDetailsElement>('advancedRelief').open = false
  chosen = ''
  fundPicker.reset()
  byId<HTMLSelectElement>('lastYear').replaceChildren()
  const end = byId<HTMLInputElement>('end')
  end.min = '55'
  end.value = '55'
  render()
})
byId('funds').addEventListener('input', table)

function page(): void {
  const current = ['funds', 'research'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'calculator'
  document.querySelectorAll<HTMLElement>('section').forEach(section => (section.hidden = section.id !== current))
  document.querySelectorAll<HTMLAnchorElement>('nav a').forEach(link => link.classList.toggle('active', link.hash === '#' + current))
  if (current === 'calculator') render()
  if (current === 'funds') table()
  window.scrollTo(0, 0)
}
window.addEventListener('hashchange', page)
document.addEventListener('click', event => {
  if (!(event.target instanceof Element)) return
  const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]')
  if (!link) return
  const target = ['funds', 'research'].includes(link.hash.slice(1)) ? link.hash.slice(1) : 'calculator'
  const current = ['funds', 'research'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'calculator'
  if (target === current) event.preventDefault()
})
window.addEventListener('resize', () => {
  if (!byId('calculator').hidden) render()
})

etfHistoryRoot.render(<EtfHistoryTable />)
page()

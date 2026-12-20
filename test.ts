import { ageSummary, money } from './src/format.ts'
import { tenYearReturns } from './src/generated/history.ts'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { FUND_COLUMN_HEADERS, FUND_COLUMN_NAMES } from './src/columns.ts'
import { funds } from './src/generated/funds.ts'
import { feeData } from './src/generated/fee-data.ts'
import { buyOrder, fsmLondon, orderFees, project, required, tax } from './src/model.ts'
import { etfs, annualised, fxEnds } from './src/etfs.ts'
import {
  categoryDispersion,
  featuredBacktest,
  fiveYearDiscrepancies,
  historicalBenchmarks,
  historicalIncomeGaps,
  monthlyRisk,
  periodComparisons,
  universeSummary
} from './src/research.ts'
import type { FeeEntry, FundCategory, FundCosts, NumericFundField, ProjectInput } from './src/types.ts'

const root = path.dirname(fileURLToPath(import.meta.url))

function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i++
        } else quoted = false
      } else field += char
    } else if (char === '"') quoted = true
    else if (char === ',') {
      row.push(field)
      field = ''
    } else if (char === '\n') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
    } else if (char !== '\r') field += char
  }
  if (field !== '' || row.length) {
    row.push(field)
    rows.push(row)
  }
  return rows
}
const readCsv = (name: string): string[][] => parseCsv(readFileSync(path.join(root, name), 'utf8'))

assert.equal(Object.keys(FUND_COLUMN_HEADERS).length, FUND_COLUMN_NAMES.length)
assert.equal(funds.length, 79)
assert.equal(new Set(funds.map(fund => fund.name)).size, 79)
const [fundHeader, ...csvRows] = readCsv('funds.csv')
assert.deepEqual(fundHeader, [...FUND_COLUMN_NAMES])
assert.equal(csvRows.length, 79)
const categories = new Set<FundCategory>(['Aggressive', 'Moderate', 'Cautious', 'Target Date', 'Non-core'])
const numericColumns: NumericFundField[] = [
  'oct26OneYear',
  'oct26ThreeYear',
  'oct26FiveYear',
  'oct26SevenYear',
  'salesCharge',
  'managementFee',
  'oct26ThreeYearCumulative',
  'oct26FiveYearCumulative',
  'oct26SevenYearCumulative',
  'dec25OneYear',
  'dec25ThreeYear',
  'dec25FiveYear',
  'dec25SevenYear',
  'jan26SalesCharge',
  'jan26ManagementFee'
]
const fundFields = Object.keys(FUND_COLUMN_HEADERS) as (keyof typeof FUND_COLUMN_HEADERS)[]
funds.forEach((fund, i) => {
  assert.deepEqual(
    fundFields.map(field => (fund[field] == null ? '' : String(fund[field]))),
    csvRows[i]
  )
  assert.equal(fund.id, i + 1)
  assert.ok(typeof fund.name === 'string' && fund.name.length > 0)
  assert.ok(categories.has(fund.category))
  assert.equal(typeof fund.shariah, 'boolean')
  assert.match(fund.startDate, /^\d{1,2}\/\d{1,2}\/\d{4}$/)
  for (const column of numericColumns) {
    const value = fund[column]
    assert.ok(value === null || Number.isFinite(value), column)
  }
  assert.ok(fund.salesCharge >= 0 && fund.salesCharge <= 3)
  assert.ok(fund.managementFee >= 0 && fund.managementFee <= 3)
  assert.match(fund.feeSource, /^https:\/\//)
  assert.ok(fund.feeEvidence.length > 0)
  assert.equal(typeof fund.reviewNotes, 'string')
  const annual: NumericFundField[] = ['oct26ThreeYear', 'oct26FiveYear', 'oct26SevenYear']
  const cumulative: NumericFundField[] = ['oct26ThreeYearCumulative', 'oct26FiveYearCumulative', 'oct26SevenYearCumulative']
  for (let k = 0; k < 3; k++) {
    const annualValue = fund[annual[k]]
    const cumulativeValue = fund[cumulative[k]]
    if (annualValue == null) assert.equal(cumulativeValue, null)
    else assert.ok(Math.abs(annualValue - 100 * ((1 + (cumulativeValue as number) / 100) ** (1 / (3 + 2 * k)) - 1)) < 0.03)
  }
})
const [feeHeader, ...feeRows] = readCsv('fees/funds.csv')
assert.equal(feeRows.length, 79)
feeRows.forEach((row, i) => {
  const fee = Object.fromEntries(feeHeader.map((key, j) => [key, row[j]])) as Record<string, string>
  const fund = funds[i]
  assert.equal(Number(fee.id), fund.id)
  assert.equal(fee.fund, fund.name)
  assert.equal(Number(fee.sales_pct), fund.salesCharge)
  assert.equal(Number(fee.management_pct_pa), fund.managementFee)
  assert.equal(fee.fee_evidence, fund.feeEvidence)
  assert.equal(fee.source, fund.feeSource)
  assert.match(fee.source, /^https:\/\//)
  if (fee.expense_pct) {
    assert.ok(['TER', 'MER'].includes(fee.expense_metric))
    assert.match(fee.expense_period_end, /^(\d{4}-\d{2}-\d{2}|\d{1,2} [A-Z][a-z]{2} \d{4})$/)
    assert.ok(Number(fee.expense_pct) > 0)
    assert.match(fee.expense_source, /^https:\/\//)
  } else assert.equal(fee.expense_metric + fee.expense_period_end + fee.expense_source, '')
  const generated: FeeEntry = feeData[fee.id]
  assert.equal(generated.fund, fee.fund)
  assert.equal(generated.sales_pct, fee.sales_pct)
  assert.equal(generated.management_pct_pa, fee.management_pct_pa)
  assert.equal(generated.source, fee.source)
  if (fee.expense_pct) assert.equal(generated.expense_pct, fee.expense_pct)
})
assert.equal(Object.keys(feeData).length, 79)
for (const id of [4, 10, 17, 23, 30, 37, 54]) {
  const fee = feeData[id]
  assert.equal(fee.trustee_pct_pa, '0.04')
  assert.equal(fee.trustee_basis, 'maximum')
  assert.equal(fee.redemption, 'Nil')
  assert.equal(fee.provider_transfer, 'Up to RM25 per request')
  assert.match(fee.transaction_source, /^https:\/\/www\.hlam\.com\.my\//)
}
assert.equal(feeData[12].expense_pct, '1.88')
assert.equal(feeData[12].expense_period_end, '2026-08-31')
const [sharedHeader, ...sharedRows] = readCsv('fees/shared.csv')
assert.ok(sharedHeader.includes('source'))
assert.ok(sharedRows.length > 0 && sharedRows.every(row => /^https:\/\//.test(row[sharedHeader.indexOf('source')])))
for (const [field, count, median] of [
  ['oct26FiveYear', 57, 2.73],
  ['dec25OneYear', 77, 4.53],
  ['dec25ThreeYear', 74, 6.255],
  ['dec25FiveYear', 56, 1.965],
  ['dec25SevenYear', 54, 4.66]
] as const) {
  const values = funds
    .map(fund => fund[field])
    .filter((value): value is number => value != null)
    .sort((a, b) => a - b)
  assert.equal(values.length, count)
  assert.ok(Math.abs((values[Math.floor(count / 2)] + values[Math.ceil(count / 2) - 1]) / 2 - median) < 1e-6)
}
assert.equal(tax(35000), 200)
assert.equal(tax(37000), 720)
assert.equal(tax(2000000), 528400)
assert.equal(tax(1000000, true), 247600)
const p: ProjectInput = {
  age: 30,
  end: 55,
  income: 120000,
  room: 3000,
  otherRoom: 0,
  amount: 3000,
  load: 0,
  fee: 8,
  reinvest: true,
  years: 'window',
  rate: 2.73,
  other: 5.88
}
const run = (opts: Partial<ProjectInput> = {}) => project({ ...p, ...opts })
assert.equal(run().rebates, 3630)
assert.equal(Math.round(run().gap), -15361)
assert.ok(run({ age: 44 }).gap < 0 && run({ age: 45 }).gap > 0)
assert.equal(run({ years: 'all' }).rebates, 3630)
assert.equal(run({ policy: 'extend' }).count, 5)
for (const [years, lastYear, count] of [
  ['once', 2030, 1],
  ['window', 2030, 5],
  ['custom', 2034, 9],
  ['custom', 2060, 25],
  ['all', 2030, 25]
] as const) {
  const current = run({ years, lastYear, policy: 'current' })
  const extended = run({ years, lastYear, policy: 'extend' })
  assert.equal(current.paid, 3000 * count)
  assert.equal(extended.paid, current.paid)
  assert.equal(extended.alt, current.alt)
  assert.equal(extended.base, current.base)
  assert.equal(current.rebates, 750 + 720 * (Math.min(count, 5) - 1))
  assert.equal(extended.rebates, 750 + 720 * (count - 1))
}
assert.equal(run({ age: 54 }).count, 1)
assert.equal(run({ income: 0 }).rebates, 0)
assert.equal(run({ income: 37000 }).saving, 550)
assert.ok(Math.abs(run({ rate: 5.88, fee: 0, otherRoom: 3000 }).gap) < 1e-6)
assert.equal(run({ rate: 0, load: 3, amount: 1030, years: 'once' }).base, 1000)
assert.ok(Math.abs(run({ rate: required(p) }).gap) < 1e-5)
console.log('Data, tax, timing and break-even checks passed.')
const matched: ProjectInput = { ...p, rate: 1.965 }
assert.equal(Math.round(project(matched).gap), -19765)
assert.ok(project({ ...matched, age: 46 }).gap < 0 && project({ ...matched, age: 47 }).gap > 0)
assert.equal(funds.filter(fund => fund.salesCharge !== fund.jan26SalesCharge || fund.managementFee !== fund.jan26ManagementFee).length, 9)
assert.equal(funds[33].salesCharge, 0.5)
assert.equal(funds[27].managementFee, 1)
assert.ok(funds.filter(fund => fund.name.startsWith('Kenanga')).every(fund => fund.managementFee === 1))
assert.equal(funds.filter(fund => fund.feeEvidence === 'PPA only').length, 1)
for (const [income, amount] of [
  [70000, 3700],
  [100000, 9100],
  [150000, 21100],
  [400000, 83600],
  [600000, 135600]
])
  assert.equal(tax(income, true), amount)
const annual = [750, 720, 720, 720, 720]
const fv = (xs: number[], rate: number): number => xs.reduce((v, x, i) => v + x * rate ** (25 - i), 0)
assert.ok(Math.abs(project(matched).total - fv([3000, 2992, 2992, 2992, 2992], 1.01965) - fv(annual, 1.0588) / 1.0588) < 1e-6)
assert.ok(
  Math.abs(
    project(matched).alt -
      fv(
        annual.map(() => 3000),
        1.0588
      )
  ) < 1e-6
)

const quotes = readFileSync(path.join(root, 'audit/etf-fx.csv'), 'utf8').trim().split('\n').slice(1)
assert.equal(quotes.length, 6)
quotes.forEach((line, i) => {
  const [date, bid, mid, ask] = line.split(',')
  assert.deepEqual(fxEnds[i], [date, +mid])
  assert.ok(Math.abs((+bid + +ask) / 2 - +mid) < 1e-10)
})
assert.deepEqual(
  etfs.VWRA.usd.map(n => n.toFixed(1)),
  ['18.3', '-18.1', '22.0', '17.2', '22.6']
)
for (const [symbol, usdGrowth, expected] of [
  ['VWRA', 1.6989896216289555, 11.43],
  ['CSPX', 1.934842833855639, 14.36]
] as const) {
  const fund = etfs[symbol]
  assert.equal(fund.rate, expected)
  const endValue = (usdGrowth * 4.061) / 4.017
  assert.ok(Math.abs((1 + annualised(fund.myr) / 100) ** 5 - endValue) < 1e-12)
}
const costs: FundCosts = { commission: 1, minimum: 10, flat: 2, spread: 0.2, conversion: 0.3, custody: 1 }
const example = run({ age: 54, costs, other: 0 })
const beforeSale = (3000 - 30 - 2 - 15) * 0.99
assert.ok(Math.abs(example.alt - (beforeSale * 0.985 - 2)) < 1e-8)
assert.equal(example.refunds, (750 - 12 - 3.75) * 0.995 - 12)
const fixed: FundCosts = { commission: 0, minimum: 10, flat: 0, spread: 0, conversion: 0, custody: 0 }
const once = run({ years: 'once', costs: fixed, other: 0 })
assert.equal(once.alt, 2980)
assert.equal(once.refunds, 730)
assert.equal(once.path.at(-1)![0], once.total)
assert.equal(once.path.at(-1)![1], once.alt)
assert.equal(run({ costs: fixed, amount: 10 }).alt, 0)
assert.equal(run({ costs: fixed, reinvest: false }).refunds, 0)
console.log('ETF currency, annualisation and investor fee checks passed.')
assert.equal(fsmLondon.usdMYR, fxEnds.at(-1)![1])
const near = (a: number, b: number): void => assert.ok(Math.abs(a - b) < 1e-7, a + ' vs ' + b)
near(buyOrder(3000, fsmLondon).fees, 84.22)
near(buyOrder(750, fsmLondon).fees, 82.22)
near(buyOrder(1082.75, fsmLondon).cash, 0.53)
near(orderFees(100000, fsmLondon), 250)
near(orderFees(300000, fsmLondon), 650)
const single = run({ costs: fsmLondon, years: 'once', other: 0 })
near(single.alt, 3000 - 2 * 84.22)
near(single.refunds, 750 - 2 * 82.22)
near(single.path.at(-1)![1], single.alt)
near(run({ costs: fsmLondon, amount: 50, years: 'once' }).alt, 50)
console.log('FSMOne minimum, stamp duty, cash and sale checks passed.')
for (const opts of [
  {},
  { years: 'all', policy: 'extend', otherRoom: 3000 },
  { rate: -10, other: -8, load: 3, otherRoom: 2000, reinvest: false },
  { costs: fsmLondon, load: 1.5, years: 'all' },
  { costs: fsmLondon, amount: 50 },
  { costs, years: 'once' }
] satisfies Partial<ProjectInput>[]) {
  const out = run(opts)
  near(out.paid + out.prsGrowth - out.prsFees + (opts.reinvest === false ? 0 : out.rebates), out.total)
  near(out.paid + out.altGrowth - out.altFees + (opts.reinvest === false ? 0 : out.altRebates), out.alt)
}
near(run().prsFees, 32)
near(run({ years: 'all', otherRoom: 3000 }).altRebates, 18030)
console.log('Projected gain reconciliation passed.')

const expectPeriods = [
  { count: 77, ahead: 28, median: 4.53, epf: 6.15 },
  { count: 74, ahead: 38, median: 6.255, epf: 5.9828 },
  { count: 56, ahead: 3, median: 1.965, epf: 5.8793 },
  { count: 54, ahead: 14, median: 4.66, epf: 5.7206 },
  { count: 36, ahead: 4, median: 3.661572, epf: 5.8788 }
] as const
periodComparisons.forEach((row, i) => {
  const expected = expectPeriods[i]
  assert.equal(row.count, expected.count)
  assert.equal(row.ahead, expected.ahead)
  assert.ok(Math.abs(row.prsMedian - expected.median) < 1e-6)
  assert.ok(Math.abs(row.epf - expected.epf) < 1e-3)
})
assert.equal(
  categoryDispersion.reduce((total, row) => total + row.count, 0),
  56
)
assert.deepEqual(
  categoryDispersion.map(row => [row.category, row.count]),
  [
    ['Aggressive', 11],
    ['Moderate', 11],
    ['Cautious', 10],
    ['Non-core', 24],
    ['Target Date', 0]
  ]
)
assert.deepEqual(
  {
    total: universeSummary.total,
    providers: universeSummary.providers,
    zeroSales: funds.filter(fund => fund.salesCharge === 0).length,
    maxSales: funds.filter(fund => fund.salesCharge === 3).length
  },
  { total: 79, providers: 9, zeroSales: 12, maxSales: 55 }
)
assert.deepEqual(universeSummary.evidence, { provider: 63, factsheet: 11, indexed: 4, ppaOnly: 1 })
assert.equal(funds.filter(fund => fund.oct26FiveYear != null && fund.oct26FiveYear > periodComparisons[2].epf).length, 5)
const fees = Object.values(feeData)
const expenses = fees.filter(row => row.expense_pct)
assert.deepEqual(
  {
    trustee: fees.filter(row => row.trustee_pct_pa).length,
    expenses: expenses.length,
    ter: expenses.filter(row => row.expense_metric === 'TER').length,
    mer: expenses.filter(row => row.expense_metric === 'MER').length
  },
  { trustee: 72, expenses: 14, ter: 11, mer: 3 }
)
assert.deepEqual(
  [38000, 50000, 60000].map(income => [income, tax(income) - tax(income - 3000), tax(income, true) - tax(income - 3000, true)]),
  [
    [38000, 580, 580],
    [50000, 180, 180],
    [60000, 330, 330]
  ]
)
assert.ok(Math.abs(project(matched).total - 36239.82) < 0.01)
assert.ok(Math.abs(required(matched) - 4.706) < 0.001)
assert.ok(Math.abs(run({ rate: 5 }).gap - 2894.33) < 0.01)
assert.ok(Math.abs(project({ ...matched, other: 2.17 }).gap - 4664.55) < 0.01)
assert.ok(Math.abs(annualised(etfs.VWRA.usd) - 11.18) < 0.01 && Math.abs(etfs.VWRA.rate - 11.43) < 0.01)
assert.ok(Math.abs(annualised(etfs.CSPX.usd) - 14.11) < 0.01 && Math.abs(etfs.CSPX.rate - 14.36) < 0.01)

const medianOf = (values: number[]): number => {
  const middle = Math.floor(values.length / 2)
  return values.length % 2 ? values[middle] : (values[middle - 1] + values[middle]) / 2
}
const [summaryHeader, ...summaryRows] = readCsv('results/summary.csv')
const summary = summaryRows.map(row => Object.fromEntries(summaryHeader.map((key, j) => [key, row[j]])))
const summaryGap = (start: number, income: number): number => {
  const row = summary.find(
    r => r.start === String(start) && r.timing === 'Dec' && r.income === String(income) && r.listed_charge.toLowerCase() === 'true'
  )
  assert.ok(row, `Missing summary row for ${start}/${income}`)
  return Math.round(Number(row.median_gap_RM))
}
assert.equal(featuredBacktest.gap, summaryGap(2012, featuredBacktest.income))
for (const row of historicalIncomeGaps) {
  assert.equal(row.gap, summaryGap(2012, row.income))
}
const historicalCohorts = [
  { start: 2012, count: 16, contributed: 42000, gap50: -3239, gap60: 578 },
  { start: 2015, count: 36, contributed: 33000, gap50: -1949, gap60: 512 },
  { start: 2020, count: 56, contributed: 18000, gap50: -126, gap60: 942 },
  { start: 2024, count: 78, contributed: 6000, gap50: 178, gap60: 484 }
]

for (const row of historicalCohorts) {
  assert.equal(row.contributed, (2026 - row.start) * 3000)
  assert.equal(row.gap50, summaryGap(row.start, 50000))
  assert.equal(row.gap60, summaryGap(row.start, featuredBacktest.income))
  const count = summary.find(
    r =>
      r.start === String(row.start) &&
      r.timing === 'Dec' &&
      r.income === String(featuredBacktest.income) &&
      r.listed_charge.toLowerCase() === 'true'
  )?.count
  assert.equal(row.count, Number(count))
}
const [backtestHeader, ...backtestRows] = readCsv('results/backtests.csv')
const listedBacktest = backtestRows
  .map(row => Object.fromEntries(backtestHeader.map((key, j) => [key, row[j]])))
  .filter(r => r.start === '2012' && r.timing === 'Dec' && r.chargeable === String(featuredBacktest.income) && r.load_case === 'listed')
const backtestMedian = (key: string): number => Math.round(medianOf(listedBacktest.map(r => Number(r[key])).sort((a, b) => a - b)))
assert.equal(backtestMedian('vs_EPF_extra_relief_from_2023'), featuredBacktest.gapWithEpfRelief)
for (const [label, key] of [
  ['PRS median', 'PRS'],
  ['PRS + reinvested relief', 'PRS_plus_tax'],
  ['EPF conventional', 'EPF'],
  ['SSAC (MSCI ACWI in MYR)', 'SSAC_MYR'],
  ['ASB base', 'ASB_base'],
  ['ASB headline', 'ASB_headline'],
  ['ASM', 'ASM']
] as const) {
  const row = historicalBenchmarks.find(item => item.label === label)
  assert.ok(row, `Missing benchmark ${label}`)
  assert.equal(row.value, backtestMedian(key))
}

const [, ...reconRows] = readCsv('results/reconciliation.csv')
fiveYearDiscrepancies.forEach(row => {
  const source = reconRows.find(r => r[1] === row.fund.replace('–', '-'))
  assert.ok(source, `Missing reconciliation row for ${row.fund}`)
  assert.ok(Math.abs(Number(source[2]) - row.ppa) < 1e-6)
  assert.ok(Math.abs(Number(source[3]) - row.rebuilt) < 0.006)
  assert.ok(Math.abs(Number(source[4]) - row.difference) < 0.006)
})

const [rollingHeader, ...rollingRows] = readCsv('results/rolling.csv')
const riskRows = rollingRows
  .map(row => Object.fromEntries(rollingHeader.map((key, j) => [key, row[j]])))
  .filter(r => r.id !== 'SSAC' && r.observations_per_year === '12' && r.years === '5' && r.ending === '2025-12')
assert.equal(riskRows.length, monthlyRisk.funds)
const riskValues = (key: string): number[] => riskRows.map(r => Number(r[key])).sort((a, b) => a - b)
const drawdowns = riskValues('max_drawdown_pct')
assert.ok(Math.abs(riskValues('volatility_pa_pct')[0] - 2.1541994) < 1e-6)
assert.ok(Math.abs(riskValues('volatility_pa_pct').at(-1)! - 17.2270158) < 1e-6)
assert.ok(Math.abs(drawdowns[0] - monthlyRisk.drawdownDeep) < 1e-6)
assert.ok(Math.abs(drawdowns.at(-1)! - monthlyRisk.drawdownShallow) < 1e-6)
assert.ok(Math.abs(medianOf(drawdowns) - -21.19038275) < 1e-6)
console.log('Research page data checks passed.')

const labels = ['PRS', 'EPF'] as const
assert.equal(money(-0.5), '−RM1')
assert.equal(money(-0.49), 'RM0')
assert.equal(money(0.5), 'RM1')
assert.equal(ageSummary([0, -0.49, 0.49], labels), 'Both options are even at every starting age.')
assert.equal(ageSummary([-0.5, 0], labels), 'EPF leads at some starting ages and ties at the rest.')
assert.equal(ageSummary([-0.5, 0.5], labels), 'EPF leads through age 18. PRS leads from age 19.')
assert.equal(listedBacktest.length, 16)
assert.ok(listedBacktest.every(row => Number(row.unpaid_claim) === 330))

const annualByFund = new Map<string, Map<number, number>>()
for (const [id, yearText, returnText] of readCsv('results/annual.csv').slice(1)) {
  const year = Number(yearText)
  if (year < 2016 || year > 2025) continue
  const series = annualByFund.get(id) ?? new Map<number, number>()
  assert.ok(!series.has(year), `Duplicate return for fund ${id} in ${year}`)
  assert.ok(returnText.trim() && Number.isFinite(Number(returnText)) && Number(returnText) >= -100)
  series.set(year, Number(returnText))
  annualByFund.set(id, series)
}
const complete = [...annualByFund].filter(([, series]) => series.size === 10)
assert.equal(complete.length, 36)
assert.equal(Object.keys(tenYearReturns).length, complete.length)
for (const [id, series] of complete) {
  const growth = [...series.values()].reduce((value, rate) => value * (1 + rate / 100), 1)
  assert.ok(Math.abs(tenYearReturns[id] - 100 * (growth ** 0.1 - 1)) <= 0.00000051, `Stale ten-year return for fund ${id}`)
}

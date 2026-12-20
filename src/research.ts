import { feeData } from './generated/fee-data.ts'
import { funds } from './generated/funds.ts'
import type { FeeEvidence, FundCategory, FundRow } from './types.ts'
import type { ProjectInput } from './types.ts'
import { PPA_MAINTENANCE_FEE, project, required, tax } from './model.ts'
import { annualised, etfs } from './etfs.ts'

type DecReturnField = 'dec25OneYear' | 'dec25ThreeYear' | 'dec25FiveYear' | 'dec25SevenYear'

const epfDividends = [5.45, 5.2, 6.1, 5.35, 5.5, 6.3, 6.15] as const
const reliefCap = 3000
const categories: FundCategory[] = ['Aggressive', 'Moderate', 'Cautious', 'Non-core', 'Target Date']

const median = (values: readonly number[]): number => {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

const geometricMean = (values: readonly number[]): number =>
  (values.reduce((growth, value) => growth * (1 + value / 100), 1) ** (1 / values.length) - 1) * 100

const present = (value: number | null): value is number => value !== null

export const epfGeometric = {
  oneYear: geometricMean(epfDividends.slice(-1)),
  threeYear: geometricMean(epfDividends.slice(-3)),
  fiveYear: geometricMean(epfDividends.slice(-5)),
  sevenYear: geometricMean(epfDividends.slice(-7))
}

interface PeriodDefinition {
  label: string
  field: DecReturnField
  epf: number
}

const periodDefinitions: PeriodDefinition[] = [
  { label: '2025 · 1 year', field: 'dec25OneYear', epf: epfGeometric.oneYear },
  { label: '2023–25 · 3 years', field: 'dec25ThreeYear', epf: epfGeometric.threeYear },
  { label: '2021–25 · 5 years', field: 'dec25FiveYear', epf: epfGeometric.fiveYear },
  { label: '2019–25 · 7 years', field: 'dec25SevenYear', epf: epfGeometric.sevenYear }
]

export interface PeriodComparison {
  label: string
  prsMedian: number
  epf: number
  ahead: number
  count: number
}

export const periodComparisons: PeriodComparison[] = periodDefinitions.map(({ label, field, epf }) => {
  const values = funds.map(fund => fund[field]).filter(present)
  return {
    label,
    prsMedian: median(values),
    epf,
    ahead: values.filter(value => value > epf).length,
    count: values.length
  }
})

export const octoberSnapshot = (() => {
  const values = funds.map(fund => fund.oct26FiveYear).filter(present)
  return {
    count: values.length,
    total: funds.length,
    median: median(values),
    aboveEpfFiveYear: values.filter(value => value > epfGeometric.fiveYear).length
  }
})()

export interface CategoryDispersion {
  category: FundCategory
  count: number
  median: number | null
  low: number | null
  high: number | null
}

export const categoryDispersion: CategoryDispersion[] = categories.map(category => {
  const values = funds
    .filter(fund => fund.category === category)
    .map(fund => fund.dec25FiveYear)
    .filter(present)
  return {
    category,
    count: values.length,
    median: values.length ? median(values) : null,
    low: values.length ? Math.min(...values) : null,
    high: values.length ? Math.max(...values) : null
  }
})

export const monthlyRisk = {
  funds: 18,
  volatilityLow: 2.1541994,
  volatilityHigh: 17.2270158,
  drawdownShallow: -2.3698959,
  drawdownDeep: -29.9479812,
  drawdownMedian: -21.19038275
}

const evidenceCount = (evidence: FeeEvidence): number => funds.filter(fund => fund.feeEvidence === evidence).length

const salesCharges = funds.map(fund => fund.salesCharge)
const managementFees = funds.map(fund => fund.managementFee)
export const providerName = (fund: FundRow): string => fund.name.match(/^(Hong Leong|Public Mutual|\S+)/)?.[0] ?? ''

export const universeSummary = {
  total: funds.length,
  providers: new Set(funds.map(providerName)).size,
  shariah: funds.filter(fund => fund.shariah).length,
  conventional: funds.filter(fund => !fund.shariah).length,
  salesMin: Math.min(...salesCharges),
  salesMax: Math.max(...salesCharges),
  zeroSales: salesCharges.filter(value => value === 0).length,
  maxSales: salesCharges.filter(value => value === 3).length,
  managementMin: Math.min(...managementFees),
  managementMax: Math.max(...managementFees),
  managementMedian: median(managementFees),
  evidence: {
    provider: evidenceCount('Provider'),
    factsheet: evidenceCount('Hosted factsheet'),
    indexed: evidenceCount('Indexed excerpt'),
    ppaOnly: evidenceCount('PPA only')
  }
}

const feeRows = Object.values(feeData)
const trusteeRates = feeRows
  .map(row => row.trustee_pct_pa)
  .filter(Boolean)
  .map(Number)
const expenseRows = feeRows.filter(row => row.expense_pct).map(row => ({ metric: row.expense_metric, pct: Number(row.expense_pct) }))

export const feeSummary = {
  maintenance: PPA_MAINTENANCE_FEE,
  trusteeCount: trusteeRates.length,
  trusteeMin: Math.min(...trusteeRates),
  trusteeMax: Math.max(...trusteeRates),
  expenseCount: expenseRows.length,
  expenseMin: Math.min(...expenseRows.map(row => row.pct)),
  expenseMax: Math.max(...expenseRows.map(row => row.pct)),
  terCount: expenseRows.filter(row => row.metric === 'TER').length,
  merCount: expenseRows.filter(row => row.metric === 'MER').length
}

const reliefSaving = (income: number, next = false): number => tax(income, next) - tax(Math.max(0, income - reliefCap), next)

export interface ReliefExample {
  income: number
  note: string
  saving2026: number
  savingLater: number
}

export const reliefExamples: ReliefExample[] = [
  { income: 38000, saving2026: reliefSaving(38000), savingLater: reliefSaving(38000, true) },
  { income: 50000, saving2026: reliefSaving(50000), savingLater: reliefSaving(50000, true) },
  { income: 110000, saving2026: reliefSaving(110000), savingLater: reliefSaving(110000, true) }
].map(example => ({
  ...example,
  note:
    example.income === 38000
      ? 'Dropping income to RM35,000 also unlocks the RM400 rebate.'
      : example.income === 50000
        ? 'The whole RM3,000 sits in the 6% band.'
        : 'The band drops from 25% to 24% in 2027.'
}))

const scenarioBase: ProjectInput = {
  age: 30,
  end: 55,
  income: 110000,
  room: reliefCap,
  otherRoom: 0,
  amount: reliefCap,
  load: 0,
  fee: 8,
  reinvest: true,
  years: 'window',
  policy: 'current',
  rate: 1.965,
  other: 5.88
}

const firstLeadingAge = (rate: number): number | null => {
  for (let age = 18; age < scenarioBase.end; age++) {
    if (project({ ...scenarioBase, age, rate }).gap > 0.5) return age
  }
  return null
}

const matched = project(scenarioBase)
const october = project({ ...scenarioBase, rate: 2.73 })
const fivePercent = project({ ...scenarioBase, rate: 5 })
const fixedDeposit = project({ ...scenarioBase, other: 2.17 })

export const modelScenario = {
  matched: {
    rate: scenarioBase.rate,
    total: matched.total,
    benchmark: matched.alt,
    gap: matched.gap,
    breakEvenRate: required(scenarioBase)
  },
  october: { rate: 2.73, total: october.total, gap: october.gap },
  fivePercent: { rate: 5, total: fivePercent.total, gap: fivePercent.gap },
  fixedDeposit: {
    rate: 2.17,
    total: fixedDeposit.total,
    benchmark: fixedDeposit.alt,
    gap: fixedDeposit.gap
  },
  firstLeadAgeMatched: firstLeadingAge(scenarioBase.rate),
  firstLeadAgeOctober: firstLeadingAge(2.73)
}

export interface IncomeGap {
  income: number
  zeroLoad: number
  listedCharge: number
}

export const featuredBacktest: IncomeGap = { income: 60000, zeroLoad: 2196, listedCharge: 578 }

export const historicalIncomeGaps: IncomeGap[] = [
  { income: 0, zeroLoad: -7243, listedCharge: -8861 },
  { income: 35000, zeroLoad: -4508, listedCharge: -6126 },
  { income: 38000, zeroLoad: 6582, listedCharge: 4964 },
  { income: 50000, zeroLoad: -1621, listedCharge: -3239 },
  featuredBacktest,
  { income: 70000, zeroLoad: 2196, listedCharge: 578 },
  { income: 110000, zeroLoad: 7971, listedCharge: 6353 }
]

export interface StartCohort {
  start: number
  count: number
  contributed: number
  gap50Zero: number
  gap50Listed: number
  gap110Zero: number
  gap110Listed: number
}

export const historicalCohorts: StartCohort[] = [
  { start: 2012, count: 16, contributed: 42000, gap50Zero: -1621, gap50Listed: -3239, gap110Zero: 7971, gap110Listed: 6353 },
  { start: 2015, count: 36, contributed: 33000, gap50Zero: -1070, gap50Listed: -1949, gap110Zero: 5924, gap110Listed: 5046 },
  { start: 2020, count: 56, contributed: 18000, gap50Zero: 283, gap50Listed: -126, gap110Zero: 3856, gap110Listed: 3448 },
  { start: 2024, count: 78, contributed: 6000, gap50Zero: 309, gap50Listed: 178, gap110Zero: 1472, gap110Listed: 1341 }
]

export interface BenchmarkOutcome {
  label: string
  value: number
  difference: number
}

export const historicalBenchmarks: BenchmarkOutcome[] = [
  { label: 'PRS median', value: 55417, difference: -7243 },
  { label: 'PRS + reinvested relief', value: 70631, difference: 7971 },
  { label: 'EPF conventional', value: 62660, difference: 0 },
  { label: 'SSAC (MSCI ACWI in MYR)', value: 96714, difference: 34054 },
  { label: 'ASB base', value: 59559, difference: -3101 },
  { label: 'ASB headline', value: 62916, difference: 256 },
  { label: 'ASM', value: 56647, difference: -6014 }
]

export interface FiveYearDiscrepancy {
  fund: string
  ppa: number
  rebuilt: number
  difference: number
}

export const fiveYearDiscrepancies: FiveYearDiscrepancy[] = [
  { fund: 'AmPRS – Growth D', ppa: -0.6, rebuilt: -0.24, difference: 0.36 },
  { fund: 'AmPRS – Moderate D', ppa: -0.19, rebuilt: 0.18, difference: 0.37 },
  { fund: 'AmPRS – Tactical Bond D', ppa: -1.99, rebuilt: -1.67, difference: 0.32 },
  { fund: 'Manulife PRS Asia-Pacific REIT C', ppa: 0.3, rebuilt: -1.66, difference: -1.96 }
]

export const etfSummary = {
  vwra: { usd: annualised(etfs.VWRA.usd), myr: etfs.VWRA.rate },
  cspx: { usd: annualised(etfs.CSPX.usd), myr: etfs.CSPX.rate }
}

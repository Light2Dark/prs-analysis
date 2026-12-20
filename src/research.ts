import { funds } from './generated/funds.ts'
import { tenYearReturns } from './generated/history.ts'
import type { FeeEvidence, FundCategory, FundRow } from './types.ts'
type DecReturnField = 'dec25OneYear' | 'dec25ThreeYear' | 'dec25FiveYear' | 'dec25SevenYear'

const epfDividends = [5.7, 6.9, 6.15, 5.45, 5.2, 6.1, 5.35, 5.5, 6.3, 6.15] as const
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
  sevenYear: geometricMean(epfDividends.slice(-7)),
  tenYear: geometricMean(epfDividends)
}

interface PeriodDefinition {
  label: string
  values: readonly (number | null)[]
  epf: number
}

const fieldValues = (field: DecReturnField): readonly (number | null)[] => funds.map(fund => fund[field])

const periodDefinitions: PeriodDefinition[] = [
  { label: '2025 · 1 year', values: fieldValues('dec25OneYear'), epf: epfGeometric.oneYear },
  { label: '2023–25 · 3 years', values: fieldValues('dec25ThreeYear'), epf: epfGeometric.threeYear },
  { label: '2021–25 · 5 years', values: fieldValues('dec25FiveYear'), epf: epfGeometric.fiveYear },
  { label: '2019–25 · 7 years', values: fieldValues('dec25SevenYear'), epf: epfGeometric.sevenYear },
  {
    label: '2016–25 · 10 years',
    values: funds.map(fund => tenYearReturns[String(fund.id)] ?? null),
    epf: epfGeometric.tenYear
  }
]

export interface PeriodComparison {
  label: string
  prsMedian: number
  epf: number
  ahead: number
  count: number
}

export const periodComparisons: PeriodComparison[] = periodDefinitions.map(({ label, values, epf }) => {
  const available = values.filter(present)
  return {
    label,
    prsMedian: median(available),
    epf,
    ahead: available.filter(value => value > epf).length,
    count: available.length
  }
})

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
  drawdownShallow: -2.3698959,
  drawdownDeep: -29.9479812
}

const evidenceCount = (evidence: FeeEvidence): number => funds.filter(fund => fund.feeEvidence === evidence).length

export const providerName = (fund: FundRow): string => fund.name.match(/^(Hong Leong|Public Mutual|\S+)/)?.[0] ?? ''

export const universeSummary = {
  total: funds.length,
  providers: new Set(funds.map(providerName)).size,
  evidence: {
    provider: evidenceCount('Provider'),
    factsheet: evidenceCount('Hosted factsheet'),
    indexed: evidenceCount('Indexed excerpt'),
    ppaOnly: evidenceCount('PPA only')
  }
}

export interface IncomeGap {
  income: number
  gap: number
}

export const featuredBacktest = { income: 60000, gap: 578, gapWithEpfRelief: -461, extraEpfRelief: 3000, extraEpfReliefFrom: 2023 }

export const historicalIncomeGaps: IncomeGap[] = [
  { income: 0, gap: -8861 },
  { income: 35000, gap: -6126 },
  { income: 38000, gap: 4964 },
  { income: 50000, gap: -3239 },
  featuredBacktest,
  { income: 70000, gap: 578 }
]

export interface BenchmarkOutcome {
  label: string
  value: number
  difference: number
}

export const historicalBenchmarks: BenchmarkOutcome[] = [
  { label: 'PRS median', value: 53799, difference: -8861 },
  { label: 'PRS + reinvested relief', value: 63238, difference: featuredBacktest.gap },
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

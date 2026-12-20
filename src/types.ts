export type FundCategory = 'Aggressive' | 'Moderate' | 'Cautious' | 'Target Date' | 'Non-core'
export type FeeEvidence = 'Hosted factsheet' | 'Provider' | 'Indexed excerpt' | 'PPA only'

export interface FundRow {
  id: number
  name: string
  category: FundCategory
  shariah: boolean
  startDate: string
  oct26OneYear: number | null
  oct26ThreeYear: number | null
  oct26FiveYear: number | null
  oct26SevenYear: number | null
  salesCharge: number
  managementFee: number
  oct26ThreeYearCumulative: number | null
  oct26FiveYearCumulative: number | null
  oct26SevenYearCumulative: number | null
  dec25OneYear: number | null
  dec25ThreeYear: number | null
  dec25FiveYear: number | null
  dec25SevenYear: number | null
  jan26SalesCharge: number
  jan26ManagementFee: number
  feeEvidence: FeeEvidence
  feeSource: string
  reviewNotes: string
}

export type FundField = keyof FundRow
export type NumericFundField =
  | 'oct26OneYear'
  | 'oct26ThreeYear'
  | 'oct26FiveYear'
  | 'oct26SevenYear'
  | 'salesCharge'
  | 'managementFee'
  | 'oct26ThreeYearCumulative'
  | 'oct26FiveYearCumulative'
  | 'oct26SevenYearCumulative'
  | 'dec25OneYear'
  | 'dec25ThreeYear'
  | 'dec25FiveYear'
  | 'dec25SevenYear'
  | 'jan26SalesCharge'
  | 'jan26ManagementFee'
export type ReturnField = NumericFundField
export type FiveYearField = 'oct26FiveYear' | 'dec25FiveYear'

export interface FeeEntry {
  id: string
  fund: string
  sales_pct: string
  management_pct_pa: string
  trustee_pct_pa: string
  trustee_basis: string
  trustee_min_RM_fund_pa: string
  trustee_max_RM_fund_pa: string
  redemption: string
  switching: string
  provider_transfer: string
  transaction_source: string
  notes: string
  fee_evidence: string
  source: string
  expense_metric: string
  expense_pct: string
  expense_period_end: string
  expense_source: string
}

export interface FsmLondonCosts {
  commission: number
  minimumUSD: number
  usdMYR: number
  stampCap: number
}

export interface FundCosts {
  commission: number
  minimum: number
  flat: number
  spread: number
  conversion: number
  custody: number
}

export type TradeCosts = FsmLondonCosts | FundCosts
export type YearsOption = 'once' | 'window' | 'all' | 'custom'
export type PolicyOption = 'current' | 'extend'

export interface ProjectInput {
  age: number
  end: number
  income: number
  amount: number
  room: number
  otherRoom: number
  rate: number
  other: number
  load: number
  reinvest: boolean
  years: YearsOption
  lastYear?: number
  policy?: PolicyOption
  costs?: TradeCosts | null
  fee?: number
}

export interface ProjectResult {
  prsFees: number
  altFees: number
  prsGrowth: number
  altGrowth: number
  altRebates: number
  path: [number, number][]
  base: number
  refunds: number
  alt: number
  paid: number
  rebates: number
  saving: number
  later: number
  altSaving: number
  altLater: number
  count: number
  total: number
  gap: number
}

export interface OrderResult {
  unitsValue: number
  fees: number
  cash: number
}

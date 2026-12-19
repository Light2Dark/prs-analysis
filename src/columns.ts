import type { FundField } from './types.ts'

export const FUND_COLUMN_HEADERS = {
  id: 'PPA_ID',
  name: 'Fund',
  category: 'Allocation',
  shariah: 'Shariah',
  startDate: 'Start_DMY',
  oct26OneYear: 'Oct26_1y_pct',
  oct26ThreeYear: 'Oct26_3y_pa_pct',
  oct26FiveYear: 'Oct26_5y_pa_pct',
  oct26SevenYear: 'Oct26_7y_pa_pct',
  salesCharge: 'Reviewed_sales_pct',
  managementFee: 'Reviewed_management_pa_pct',
  oct26ThreeYearCumulative: 'Oct26_3y_cumulative_pct',
  oct26FiveYearCumulative: 'Oct26_5y_cumulative_pct',
  oct26SevenYearCumulative: 'Oct26_7y_cumulative_pct',
  dec25OneYear: 'Dec25_1y_pct',
  dec25ThreeYear: 'Dec25_3y_pa_pct',
  dec25FiveYear: 'Dec25_5y_pa_pct',
  dec25SevenYear: 'Dec25_7y_pa_pct',
  jan26SalesCharge: 'Jan26_sales_pct',
  jan26ManagementFee: 'Jan26_management_pa_pct',
  feeEvidence: 'Fee_evidence',
  feeSource: 'Fee_source',
  reviewNotes: 'Review_notes'
} as const satisfies Record<FundField, string>

export const FUND_COLUMN_ORDER = Object.keys(FUND_COLUMN_HEADERS) as FundField[]
export const FUND_COLUMN_NAMES = FUND_COLUMN_ORDER.map(field => FUND_COLUMN_HEADERS[field])

import type { FeeEntry, ProjectInput } from './types.ts'
import { feeData } from './generated/fee-data.ts'
import { funds } from './generated/funds.ts'
import { etfs, isEtfKey } from './etfs.ts'
import { buyOrder, tax } from './model.ts'

export type FeeLink = [label: string, url: string]

export type FeeLine =
  | { kind: 'heading'; text: string }
  | { kind: 'note'; text: string }
  | { kind: 'links'; items: FeeLink[] }
  | { kind: 'row'; label: string; value: string; tip?: string; muted: boolean }

export interface FeePanelModel {
  prs: FeeLine[]
  details: FeeLine[]
  comparison: { fees: FeeLine[]; detail: FeeLine[] } | null
}

const heading = (text: string): FeeLine => ({ kind: 'heading', text })
const note = (text: string): FeeLine => ({ kind: 'note', text })
const links = (items: FeeLink[]): FeeLine => ({ kind: 'links', items })
const row = (label: string, value: string, tip?: string): FeeLine => ({
  kind: 'row',
  label,
  value,
  tip,
  muted: ['Waived', 'Varies', 'Unverified'].includes(value)
})

export function buildFeePanel(p: ProjectInput, name: string, count: number, fundId: number): FeePanelModel {
  const id = fundId
  const f: FeeEntry | undefined = feeData[String(id)]
  const cash = (n: number): string => 'RM' + n.toLocaleString('en-US', { maximumFractionDigits: 2 })
  const rate = (n: number | string): string => Number(n) + '%'
  const annual = (n: number | string): string => rate(n) + ' p.a.'
  const prs: FeeLine[] = [
    heading('Applicable fees'),
    row('Sales charge', rate(p.load), 'Rate used on each contribution. Published charges may be maximums. Check your distributor’s quote'),
    row(
      'PPA maintenance fee',
      count === 1 ? 'RM0' : cash(p.fee ?? 8) + '/yr',
      'RM8 per provider in years with contributions, starting in year two. The opening year is free'
    )
  ]
  if (f && p.load !== Number(f.sales_pct)) prs.push(row('Published sales charge', rate(f.sales_pct)))
  const ratio = f?.expense_pct
  const metric = f?.expense_metric ?? ''
  const period = f?.expense_period_end ?? ''
  const ratioHelp = ratio
    ? 'Reported for the period ending ' +
      period +
      '. Fund expenses are already reflected in net returns. The ratio may include other costs and overlaps with the fees below'
    : ''
  prs.push(heading('Annual fund expenses'))
  if (ratio) {
    const date = period.includes('-') ? period.split('-').reverse().join('/') : period
    prs.push(
      row(metric === 'TER' ? 'Total expense ratio' : 'Expense ratio (MER)', rate(ratio), ratioHelp),
      note(metric + ' · Period ended ' + date)
    )
  } else if (f) {
    prs.push(
      row(
        'Management fee',
        annual(f.management_pct_pa),
        'The management fee is already reflected in net returns. A verified expense ratio is unavailable for this fund'
      )
    )
  } else if (id === 0) {
    prs.push(row('Fund expenses', 'Varies', 'Fund expenses vary and are already reflected in the net returns used for the median'))
  }
  if (f?.fee_evidence === 'PPA only')
    prs.push(note('Sales and management rates come from the January 2026 PPA extract. Current provider rates remain unverified.'))
  if (id === -1) prs.push(note('Enter a return after fund expenses.'))

  const detail: FeeLine[] = [
    heading('Annual fund expenses'),
    row(
      'Management fee',
      f ? annual(f.management_pct_pa) : 'Varies',
      'Annual fund management charge on net asset value. Already reflected in reported returns'
    ),
    row(
      'Trustee fee',
      !f ? 'Varies' : f.trustee_pct_pa ? (f.trustee_basis === 'maximum' ? 'Up to ' : '') + annual(f.trustee_pct_pa) : 'Unverified',
      'Annual charge against fund assets. Any minimum or maximum applies to the whole fund'
    ),
    row('PPA administration', '0.04% p.a.', 'Paid by the fund on its net asset value. No additional deduction from your account')
  ]
  if (f) {
    for (const [label, key] of [
      ['Published trustee minimum', 'trustee_min_RM_fund_pa'],
      ['Trustee maximum', 'trustee_max_RM_fund_pa']
    ] as const) {
      if (f[key]) detail.push(row(label, cash(+f[key]) + '/fund/yr'))
    }
    if (ratio) {
      detail.push(
        heading('Reported ratio'),
        row(metric === 'TER' ? 'Total expense ratio' : 'Management expense ratio', rate(ratio), ratioHelp)
      )
    }
  }
  detail.push(
    heading('Currently waived by PPA'),
    row('Account opening', 'Waived', 'Normally RM10 when opening an account'),
    row('Transfer', 'Waived', 'Normally RM25 per transfer. A provider may charge separately'),
    row('Early withdrawal', 'Waived', 'Normally RM25 per request. This waiver does not cover any tax penalty')
  )
  const sources: FeeLink[] = [['PPA fee schedule', 'https://www.ppa.my/about-prs/important-information/']]
  if (f) {
    detail.push(heading('Outside the projection'))
    for (const [label, key] of [
      ['Redemption', 'redemption'],
      ['Switching', 'switching'],
      ['Provider transfer', 'provider_transfer']
    ] as const) {
      const value = f[key] || 'Unverified'
      detail.push(value.length > 24 ? row(label, 'See terms', value) : row(label, value))
    }
    if (f.notes) detail.push(note(f.notes))
    const reviewNotes = funds.find(fund => fund.id === id)?.reviewNotes ?? ''
    if (reviewNotes.startsWith('January PPA')) detail.push(note(reviewNotes))
    sources.unshift(['Fund fee disclosure', f.source])
    if (f.transaction_source) sources.push(['Transaction fee terms', f.transaction_source])
    if (f.expense_source) sources.push(['Expense report', f.expense_source])
  }
  detail.push(links(sources))

  let comparison: FeePanelModel['comparison'] = null
  const c = p.costs
  if (c && 'minimumUSD' in c) {
    const buy = buyOrder(p.amount, c)
    const estimate = (n: number): string => 'RM' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    const minimum = estimate(c.minimumUSD * c.usdMYR)
    const fees: FeeLine[] = [
      heading('FSMOne · Standard LSE order'),
      row(
        'Purchase fees',
        buy.unitsValue ? estimate(buy.fees) : 'Held in cash',
        'Estimated processing fee and stamp duty per contribution. Assumes fractional units. Standard orders may require whole units'
      ),
      row('Fund expenses', isEtfKey(name) ? etfs[name].charge : '', 'Annual fund charge already reflected in historical returns'),
      ...(!buy.unitsValue ? [note('This contribution does not cover the minimum order fees.')] : [])
    ]
    const detailLines: FeeLine[] = [
      heading('Per purchase or sale'),
      row('Processing fee', rate(c.commission), 'Standard London orders. Monthly savings plan pricing differs'),
      row(
        'Minimum',
        'US$' + c.minimumUSD + ' · ' + minimum,
        'Estimated at RM' + c.usdMYR + ' per USD using the December 2025 reference rate'
      ),
      row('Stamp duty estimate', 'RM1 / RM1,000', 'Each RM1,000 or part thereof. Assumed RM200 cap per trade, unconfirmed for this broker')
    ]
    if (p.reinvest) {
      const saving = tax(p.income) - tax(p.income - Math.min(p.amount, p.room))
      if (saving > 0) {
        const order = buyOrder(saving, c)
        detailLines.push(
          heading('PRS tax savings · 2026'),
          row(
            'Purchase fees',
            order.unitsValue ? estimate(order.fees) : 'Held in cash',
            'The same order minimum applies when investing the tax savings in this ETF'
          )
        )
      }
    }
    detailLines.push(
      note('FX costs and spreads excluded. Assumes fractional units.'),
      links([
        [
          'FSMOne London pricing',
          'https://www.fsmone.com.my/funds/research/article-details/327302/london-stock-exchange-lse-is-now-available-on-fsmone'
        ],
        ['Monthly savings plan', 'https://connect.fsmone.com.my/lp-etf-rsp']
      ])
    )
    comparison = { fees, detail: detailLines }
  }
  return { prs, details: detail, comparison }
}

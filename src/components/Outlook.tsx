import type { PolicyOption, ProjectResult } from '../types.ts'
import { money, pct } from '../format.ts'

interface PoliciesProps {
  extended: ProjectResult
  through: ProjectResult
  selected: PolicyOption
  reinvest: boolean
  labels: [string, string]
}

export function Policies({ extended, through, selected, reinvest, labels }: PoliciesProps) {
  const tie = (gap: number): boolean => Math.abs(gap) < 0.5
  const outcome = (policy: PolicyOption, title: string, result: ProjectResult) => {
    const tone = tie(result.gap) ? 'is-even' : result.gap > 0 ? 'gain' : 'loss'
    const lead = tie(result.gap) ? 'Even' : (result.gap > 0 ? labels[0] : labels[1]) + ' leads by ' + money(Math.abs(result.gap))
    return (
      <div className={'policy-card' + (policy === selected ? ' is-selected' : '')} key={policy}>
        <div className="policy-top">
          <span className="policy-name">{title}</span>
          {policy === selected ? <span className="policy-badge">Selected</span> : null}
        </div>
        <b className={'policy-lead ' + tone}>{lead}</b>
        <small className="policy-meta">
          Tax savings {money(result.rebates)} · {reinvest ? 'reinvested' : 'spent'}
        </small>
      </div>
    )
  }
  const difference = extended.gap - through.gap
  const extraSavings = extended.rebates - through.rebates

  return (
    <>
      <div className="policies">
        {outcome('extend', 'Relief extended', extended)}
        {outcome('current', 'Relief through 2030', through)}
      </div>
      <p className="policy-summary">
        {reinvest ? (
          <>
            Extending relief adds <b>{money(difference)}</b> to PRS and saves <b>{money(extraSavings)}</b> more tax.
          </>
        ) : (
          'Tax savings are spent, so the extension leaves both balances unchanged.'
        )}
      </p>
    </>
  )
}

interface StmtNotesProps {
  count: number
  amount: number
  room: number
  name: string
  prsRate: number
  otherRate: number
  reinvest: boolean
  salesCharge: number
  tradingCosts: boolean
}

export function StmtNotes({ count, amount, room, name, prsRate, otherRate, reinvest, salesCharge, tradingCosts }: StmtNotesProps) {
  const excess = Math.max(0, amount - room)
  const contributions =
    count === 1 ? money(amount) + ' once in 2026' : money(amount) + ' × ' + count + ' years (2026–' + (2025 + count) + ')'
  const returns = 'Net of fund fees' + (reinvest ? ', including reinvested tax savings' : '')
  const taxSavings = reinvest ? 'Reinvested in ' + name + ' each year-end' : 'Spent, excluded from both balances'

  return (
    <>
      <div className="assumption-rates">
        <div className="rate-card">
          <span>PRS net p.a.</span>
          <b>{pct(prsRate)}</b>
        </div>
        <div className="rate-card">
          <span>{name} net p.a.</span>
          <b>{pct(otherRate)}</b>
        </div>
      </div>
      <p className="note-disclaimer">Historical returns do not guarantee future outcomes.</p>
      <dl className="note-list">
        <div className="note-row">
          <dt>Contributions</dt>
          <dd>{contributions}</dd>
        </div>
        <div className="note-row">
          <dt>Tax savings</dt>
          <dd>{taxSavings}</dd>
        </div>
        <div className="note-row">
          <dt>Returns</dt>
          <dd>{returns}</dd>
        </div>
        <div className="note-row">
          <dt>Fees</dt>
          <dd>
            {pct(salesCharge)} sales charge{tradingCosts ? ' · FSMOne London costs' : ''}
          </dd>
        </div>
      </dl>
      {excess > 0.5 && (
        <p className="note-alert">{money(excess)} above your relief room earns no tax relief but is invested in both options.</p>
      )}
    </>
  )
}

interface AgeSweepProps {
  age: number
  end: number
  gaps: number[]
  sample: number[]
  labels: [string, string]
}

export function AgeSweep({ age, end, gaps, sample, labels }: AgeSweepProps) {
  const max = Math.max(1, ...gaps.map(Math.abs))
  let firstLead = -1
  let lastLoss = -1
  gaps.forEach((gap, i) => {
    if (gap > 0.5 && firstLead < 0) firstLead = i
    if (gap < -0.5) lastLoss = i
  })
  const sweepNote =
    firstLead < 0 ? (
      labels[1] + ' leads at every starting age, so you should reconsider starting PRS.'
    ) : lastLoss < 0 ? (
      labels[0] + ' never trails, so no starting age calls for reconsidering.'
    ) : lastLoss < firstLead ? (
      <>
        You should reconsider PRS by <strong>age {lastLoss + 18}</strong>.
      </>
    ) : (
      'You should reconsider when ' + labels[1] + ' leads at your starting age.'
    )
  return (
    <>
      <p className="sweep-note">{sweepNote}</p>
      <div className="sweep-legend">
        <span className="gain">
          <i />
          {labels[0]} ahead
        </span>
        <span className="loss">
          <i />
          {labels[1]} ahead
        </span>
      </div>
      {sample
        .filter(a => a < end)
        .map(a => {
          const gap = gaps[a - 18]
          const even = Math.abs(gap) < 0.5
          const tone = even ? 'is-even' : gap > 0 ? 'gain' : 'loss'
          const value = even ? 'Even' : (gap > 0 ? '+' : '') + money(gap)
          return (
            <div className={'row ' + tone + (a === age ? ' is-current' : '')} key={a}>
              <span className="sweep-age">Age {a}</span>
              <div className="bar">
                <i style={{ width: (100 * Math.abs(gap)) / max + '%' }} />
              </div>
              <b>{value}</b>
            </div>
          )
        })}
      <small className="insight-caption">Each row starts a new account at that age.</small>
    </>
  )
}

import { Fragment } from 'react'
import type { ProjectInput, ProjectResult } from '../types.ts'
import { annualRate, money } from '../format.ts'
import { project } from '../model.ts'

interface PoliciesProps {
  input: ProjectInput
  result: ProjectResult
  name: string
}

export function Policies({ input: p, result: r, name }: PoliciesProps) {
  const tie = (gap: number): boolean => Math.abs(gap) < 0.5
  const winner = (gap: number): string => (gap > 0 ? 'PRS' : name)
  const outcome = (policy: 'current' | 'extend', title: string) => {
    const result = policy === p.policy ? r : project({ ...p, policy })
    const lead = tie(result.gap) ? 'Even' : winner(result.gap) + ' by ' + money(Math.abs(result.gap))
    return (
      <Fragment key={policy}>
        <div className="row">
          <span>
            {title}
            {policy === p.policy ? ' (selected)' : ''}
          </span>
          <b>{lead}</b>
        </div>
        <small>{money(result.rebates)} tax savings</small>
      </Fragment>
    )
  }
  const scenarios: ['current' | 'extend', string][] =
    p.policy === 'extend'
      ? [
          ['extend', 'Relief extended'],
          ['current', 'Relief through 2030']
        ]
      : [
          ['current', 'Relief through 2030'],
          ['extend', 'Relief extended']
        ]
  let summary
  if (p.reinvest) {
    const through = p.policy === 'current' ? r : project({ ...p, policy: 'current' })
    const extended = p.policy === 'extend' ? r : project({ ...p, policy: 'extend' })
    summary =
      'Extended relief saves ' +
      money(extended.rebates - through.rebates) +
      ' more tax and adds ' +
      money(extended.gap - through.gap) +
      ' for PRS.'
  } else summary = 'Tax savings are spent, so both balances stay the same.'

  return (
    <>
      {scenarios.map(([policy, title]) => outcome(policy, title))}
      <p>{summary}</p>
    </>
  )
}

interface StmtNotesProps {
  span: string
  amount: number
  name: string
  prsReturn: number
}

export function StmtNotes({ span, amount, name, prsReturn }: StmtNotesProps) {
  return (
    <>
      <div className="stmt-note">
        {span} · {money(amount)} each
      </div>
      <div className="stmt-note">
        PRS return needed to match {name} · {annualRate(prsReturn)}
      </div>
      <div className="stmt-note">Growth is net of fund expenses and includes growth on reinvested tax savings.</div>
    </>
  )
}

interface AgeSweepProps {
  age: number
  end: number
  gaps: number[]
  sample: number[]
}

export function AgeSweep({ age, end, gaps, sample }: AgeSweepProps) {
  const max = Math.max(1, ...gaps.map(Math.abs))
  return (
    <>
      {sample
        .filter(a => a < end)
        .map(a => (
          <div className={'row ' + (gaps[a - 18] >= 0 ? 'gain' : 'loss')} key={a}>
            <span>
              Age {a}
              {a === age ? ' · you' : ''}
            </span>
            <div className="bar">
              <i style={{ width: (100 * Math.abs(gaps[a - 18])) / max + '%' }} />
            </div>
            <b>{money(gaps[a - 18])}</b>
          </div>
        ))}
    </>
  )
}

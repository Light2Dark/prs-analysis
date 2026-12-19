import type { ProjectInput, ProjectResult } from '../types.ts'
import { money } from '../format.ts'
import { project, tax } from '../model.ts'
import { HelpButton, HelpLabel } from './HelpButton.tsx'

interface BreakdownProps {
  input: ProjectInput
  result: ProjectResult
  name: string
  span: string
  labels: [string, string]
  prsTip?: string
}

export function Breakdown({ input: p, result: r, name, span, labels, prsTip }: BreakdownProps) {
  const tie = (gap: number): boolean => Math.abs(gap) < 0.5
  const winner = (gap: number): string => (gap > 0 ? labels[0] : labels[1])
  const signed = (v: number): string => (v > 0.5 ? '+' : '') + money(v)
  let tipId = 0

  const stmtRow = (label: string, value: string, tip?: string) => (
    <div className="stmt-row">
      <span>
        {tip ? (
          <span className="stmt-help label-help">
            <HelpLabel label={label} tip={tip} id={'stmtTip' + ++tipId} />
          </span>
        ) : (
          label
        )}
      </span>
      <b>{value}</b>
    </div>
  )
  const spentRow = (
    <div className="stmt-row">
      <span>Tax savings</span>
      <b className="stmt-spent">Spent</b>
    </div>
  )
  const taxNote =
    money(r.saving) +
    ' in 2026 (tax ' +
    money(tax(p.income)) +
    ' → ' +
    money(tax(p.income) - r.saving) +
    ')' +
    (r.count > 1 ? ' · ' + money(r.later) + ' a year while eligible' : '')
  const gross = p.costs ? project({ ...p, costs: null }) : null
  const prsCost = gross ? gross.refunds - r.refunds : 0
  const altCost = gross ? gross.alt - r.alt : 0
  const growthTip = (cost: number, where: string): string | undefined =>
    cost > 0.5
      ? 'Net of fund expenses and includes growth on reinvested tax savings. Investor costs and lost growth ' +
        where +
        ': ' +
        money(cost) +
        '.'
      : undefined
  const prsFeeTip = 'PPA annual maintenance fee and sales charge' + (p.costs ? ', plus ' + name + ' trading costs' : '') + '.'
  const altFeeTip = 'FSMOne trading costs for ' + name + '.'
  const prsTax = r.rebates > 0.5 ? (p.reinvest ? stmtRow('Tax savings', signed(r.rebates), taxNote) : spentRow) : null
  const altTax =
    r.altRebates > 0.5
      ? p.reinvest
        ? stmtRow(
            'Tax savings',
            signed(r.altRebates),
            money(r.altSaving) + ' in 2026' + (r.count > 1 ? ' · ' + money(r.altLater) + ' a year while eligible' : '')
          )
        : spentRow
      : null

  return (
    <>
      <div className="stmt">
        <div className="stmt-side stmt-prs">
          <h4>
            {labels[0]}
            {prsTip ? (
              <span className="stmt-help">
                <HelpButton label={labels[0]} tip={prsTip} id="prsSideTip" />
              </span>
            ) : null}
          </h4>
          {stmtRow('Contributions', money(r.paid), span + ' · ' + money(p.amount) + ' each')}
          {stmtRow('Investment growth', signed(r.prsGrowth), growthTip(prsCost, 'on the savings'))}
          {r.prsFees > 0.5 ? stmtRow('Direct fees', signed(-r.prsFees), prsFeeTip) : null}
          {prsTax}
          <div className="stmt-sum">
            <b>{money(r.total)}</b>
          </div>
        </div>
        <div className="stmt-side stmt-alt">
          <h4>{labels[1]}</h4>
          {stmtRow('Contributions', money(r.paid), span + ' · ' + money(p.amount) + ' each')}
          {stmtRow('Investment growth', signed(r.altGrowth), growthTip(altCost, 'on ' + name))}
          {r.altFees > 0.5 ? stmtRow('Direct fees', signed(-r.altFees), altFeeTip) : null}
          {altTax}
          <div className="stmt-sum">
            <b>{money(r.alt)}</b>
          </div>
        </div>
      </div>
      {tie(r.gap) ? (
        <div className="stmt-diff is-even">Even to the nearest RM</div>
      ) : (
        <div className={'stmt-diff ' + (r.gap > 0 ? 'is-prs' : 'is-alt')}>
          <span>{winner(r.gap)} ahead by</span>
          <b>{money(Math.abs(r.gap))}</b>
        </div>
      )}
    </>
  )
}

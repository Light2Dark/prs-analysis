import type { ProjectResult } from '../types.ts'
import { money } from '../format.ts'

interface GainsProps {
  result: ProjectResult
  reinvest: boolean
  name: string
}

function GainCells({ value, label, isAlt, min, range }: { value: number; label: string; isAlt: boolean; min: number; range: number }) {
  const left = (((Math.min(0, value) - min) / range) * 100).toFixed(3)
  const width = ((Math.abs(value) / range) * 100).toFixed(3)
  return (
    <>
      <span className={'gain-name' + (isAlt ? ' alt-bar' : '')}>{label}</span>
      <span className="gain-track" aria-hidden="true">
        <i className={isAlt ? 'alt-bar' : undefined} style={{ left: left + '%', width: width + '%' }} />
      </span>
      <span className="gain-number" data-negative={value <= -0.5}>
        {money(value)}
      </span>
    </>
  )
}

export function Gains({ result, reinvest, name }: GainsProps) {
  const metrics: [string, number, number][] = [
    ['Growth', result.prsGrowth, result.altGrowth],
    [reinvest ? 'Tax saved' : 'Tax saved (spent)', result.rebates, result.altRebates],
    ['Direct fees', result.prsFees, result.altFees]
  ]
  return (
    <>
      {metrics.map(([title, prs, alt]) => {
        const min = Math.min(0, prs, alt)
        const range = Math.max(1, Math.max(0, prs, alt) - min)
        return (
          <div className="gain-metric" key={title}>
            <h3>{title}</h3>
            <GainCells value={prs} label="PRS" isAlt={false} min={min} range={range} />
            <GainCells value={alt} label={name} isAlt min={min} range={range} />
          </div>
        )
      })}
      {!reinvest && result.rebates > 0.5 && (
        <p className="gain-note">{money(result.rebates)} in PRS tax savings was spent, so it adds nothing to the PRS final balance.</p>
      )}
    </>
  )
}

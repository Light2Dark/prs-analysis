import { etfs, fxEnds, annualised } from '../etfs.ts'
import { money } from '../format.ts'
import type { ProjectResult } from '../types.ts'

export function Headline({ result, labels }: { result: ProjectResult; labels: [string, string] }) {
  const tie = Math.abs(result.gap) < 0.5
  const winner = result.gap > 0 ? labels[0] : labels[1]
  return (
    <h2 className="big">
      {tie ? (
        'Even to the nearest RM'
      ) : (
        <>
          {winner} leads by <span className={result.gap > 0 ? 'gain' : 'loss'}>{money(Math.abs(result.gap))}</span>
        </>
      )}
    </h2>
  )
}

export function Legend({ totalLabel, total, altLabel, alt }: { totalLabel: string; total: number; altLabel: string; alt: number }) {
  return (
    <>
      <div>
        <span className="legend-label">{totalLabel}</span>
        <b>{money(total)}</b>
      </div>
      <div>
        <span className="legend-label">{altLabel}</span>
        <b>{money(alt)}</b>
      </div>
    </>
  )
}

const returnCell = (n: number | null | undefined): string => (n == null ? '—' : n.toFixed(2) + '%')
const series = [etfs.VWRA.usd, etfs.VWRA.myr, etfs.CSPX.usd, etfs.CSPX.myr]

export function EtfHistoryTable() {
  return (
    <table>
      <thead>
        <tr>
          <th scope="col">FX date</th>
          <th scope="col">MYR/USD</th>
          <th scope="col">VWRA USD</th>
          <th scope="col">VWRA MYR</th>
          <th scope="col">CSPX USD</th>
          <th scope="col">CSPX MYR</th>
        </tr>
      </thead>
      <tbody>
        {fxEnds.map(([date, fx], i) => (
          <tr key={date}>
            <td>{date}</td>
            <td>{fx.toFixed(4)}</td>
            {series.map((values, column) => (
              <td key={column}>{returnCell(values[i - 1])}</td>
            ))}
          </tr>
        ))}
        <tr>
          <td>Annualised</td>
          <td>—</td>
          {series.map((values, column) => (
            <td key={column}>{returnCell(annualised(values))}</td>
          ))}
        </tr>
      </tbody>
    </table>
  )
}

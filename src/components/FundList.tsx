import type { FiveYearField, FundRow } from '../types.ts'
import { annualRate } from '../format.ts'
import { provider, ProviderIcon, shortName } from './providers.tsx'

interface FundListProps {
  rows: FundRow[]
  selectedFund: number
  field: FiveYearField
}

export function FundList({ rows, selectedFund, field }: FundListProps) {
  if (!rows.length) return <p role="status">No matching funds</p>
  const groups: { name: string; funds: FundRow[] }[] = []
  for (const fund of rows) {
    const name = provider(fund)
    const previous = groups.at(-1)
    if (previous?.name === name) previous.funds.push(fund)
    else groups.push({ name, funds: [fund] })
  }
  return (
    <>
      {groups.map(group => (
        <div className="fund-group" role="group" aria-label={group.name} key={group.name}>
          <div className="provider" aria-hidden="true">
            <ProviderIcon name={group.name} />
            {group.name}
          </div>
          {group.funds.map(fund => {
            const value = fund[field]
            const result = value == null ? 'No five-year return' : annualRate(value)
            return (
              <div
                title={fund.name + ' · ' + result}
                aria-label={fund.name + ', ' + result}
                className="fund-option"
                role="option"
                id={'prsOption' + fund.id}
                data-id={fund.id}
                aria-selected={selectedFund === fund.id}
                aria-disabled={value == null}
                key={fund.id}
              >
                <span>{shortName(fund)}</span>
                <b>{value == null ? '—' : result}</b>
              </div>
            )
          })}
        </div>
      ))}
    </>
  )
}

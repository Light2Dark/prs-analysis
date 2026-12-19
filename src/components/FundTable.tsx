import { useState } from 'react'
import type { FiveYearField, FundRow, NumericFundField } from '../types.ts'
import { pct } from '../format.ts'
import { provider, ProviderIcon } from './providers.tsx'

type SortField = 'name' | 'category' | NumericFundField

const headers: { label: string; field: SortField }[] = [
  { label: 'Fund', field: 'name' },
  { label: 'Category', field: 'category' },
  { label: '1 yr', field: 'dec25OneYear' },
  { label: '3 yr', field: 'dec25ThreeYear' },
  { label: '5 yr', field: 'dec25FiveYear' },
  { label: '7 yr', field: 'dec25SevenYear' },
  { label: 'Sales', field: 'salesCharge' },
  { label: 'Mgmt', field: 'managementFee' }
]

const returnFields: NumericFundField[] = [
  'dec25OneYear',
  'dec25ThreeYear',
  'dec25FiveYear',
  'dec25SevenYear',
  'salesCharge',
  'managementFee'
]

interface FundTableProps {
  rows: FundRow[]
  onChoose: (id: number, field: FiveYearField) => void
}

export function FundTable({ rows, onChoose }: FundTableProps) {
  const [sort, setSort] = useState<{ field: SortField; dir: 1 | -1 }>({ field: 'name', dir: 1 })
  const textColumns = new Set<SortField>(['name', 'category'])

  const chooseSort = (field: SortField): void => {
    setSort(previous => ({
      field,
      dir: previous.field === field ? (-previous.dir as 1 | -1) : textColumns.has(field) ? 1 : -1
    }))
  }

  const sortedRows = [...rows].sort((a, b) => {
    const aValue = a[sort.field]
    const bValue = b[sort.field]
    if (aValue == null) return bValue == null ? 0 : 1
    if (bValue == null) return -1
    const order = typeof aValue === 'string' && typeof bValue === 'string' ? aValue.localeCompare(bValue) : Number(aValue) - Number(bValue)
    return sort.dir * order
  })

  return (
    <table>
      <thead id="head">
        <tr>
          {headers.map(({ label, field }) => (
            <th key={field}>
              <button type="button" data-sort={field} onClick={() => chooseSort(field)}>
                {label}
                {sort.field === field ? (sort.dir === 1 ? ' ↑' : ' ↓') : ''}
              </button>
            </th>
          ))}
        </tr>
      </thead>
      <tbody id="body">
        {sortedRows.map(fund => (
          <tr key={fund.id}>
            <td>
              <div className="fund-line">
                <button
                  type="button"
                  data-fund={fund.id}
                  disabled={fund.dec25FiveYear == null}
                  onClick={() => onChoose(fund.id, 'dec25FiveYear')}
                >
                  <ProviderIcon name={provider(fund)} />
                  {fund.name}
                </button>
                <span className="fund-sep" aria-hidden="true">
                  ·
                </span>
                <a href={fund.feeSource} target="_blank" rel="noopener noreferrer">
                  {fund.feeEvidence === 'Hosted factsheet' ? 'Factsheet' : fund.feeEvidence} ↗
                </a>
              </div>
              {fund.reviewNotes ? <small className="loss">{fund.reviewNotes}</small> : null}
            </td>
            <td>
              {fund.category}
              {fund.shariah ? ' · Shariah' : ''}
            </td>
            {returnFields.map(field => {
              const value = fund[field]
              return (
                <td key={field} className={value != null && value < 0 ? 'loss' : undefined}>
                  {pct(value)}
                </td>
              )
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

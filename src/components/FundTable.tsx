import { useState } from 'react'
import type { FiveYearField, FundRow, NumericFundField } from '../types.ts'
import { pct } from '../format.ts'
import { PickerSelect } from './Dropdown.tsx'
import { provider, ProviderIcon } from './providers.tsx'

type SortField = 'name' | NumericFundField

const metricColumns: { label: string; field: NumericFundField }[] = [
  { label: '1 year', field: 'dec25OneYear' },
  { label: '3 year', field: 'dec25ThreeYear' },
  { label: '5 year', field: 'dec25FiveYear' },
  { label: '7 year', field: 'dec25SevenYear' },
  { label: 'Sales fee', field: 'salesCharge' },
  { label: 'Management fee', field: 'managementFee' }
]

const headers: { label: string; field: SortField }[] = [{ label: 'Fund', field: 'name' }, ...metricColumns]
const sortOptions = headers.map(({ label, field }) => ({ value: field, label }))
const flipped = (dir: 1 | -1): 1 | -1 => (dir === 1 ? -1 : 1)
const defaultDirection = (field: SortField): 1 | -1 => (field === 'name' ? 1 : -1)

interface FundTableProps {
  rows: FundRow[]
  onChoose: (id: number, field: FiveYearField) => void
}

export function FundTable({ rows, onChoose }: FundTableProps) {
  const [sort, setSort] = useState<{ field: SortField; dir: 1 | -1 }>({ field: 'name', dir: 1 })

  const chooseSort = (field: SortField): void => {
    setSort(previous => ({
      field,
      dir: previous.field === field ? flipped(previous.dir) : defaultDirection(field)
    }))
  }

  const changeSortField = (field: SortField): void => {
    setSort({ field, dir: defaultDirection(field) })
  }

  const toggleSortDirection = (): void => {
    setSort(previous => ({ ...previous, dir: flipped(previous.dir) }))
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
    <div className="fund-table">
      <div className="fund-sort-bar">
        <span className="fund-sort-label" aria-hidden="true">
          Sort
        </span>
        <PickerSelect
          id="fundSortPicker"
          className="fund-sort-picker"
          label="Sort funds"
          value={sort.field}
          options={sortOptions}
          onValueChange={value => {
            const field = headers.find(header => header.field === value)?.field
            if (field) changeSortField(field)
          }}
        />
        <button
          type="button"
          className="fund-sort-dir"
          aria-label={sort.dir === 1 ? 'Sort ascending' : 'Sort descending'}
          title={sort.dir === 1 ? 'Ascending' : 'Descending'}
          onClick={toggleSortDirection}
        >
          {sort.dir === 1 ? '↑' : '↓'}
        </button>
      </div>
      <div className="scroll">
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
              <tr key={fund.id} className={'fund-row' + (fund.dec25FiveYear == null ? ' is-unavailable' : '')}>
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
                {metricColumns.map(({ label, field }) => {
                  const value = fund[field]
                  return (
                    <td
                      key={field}
                      data-label={label}
                      className={
                        'metric-cell' + (field === 'dec25FiveYear' ? ' metric-key' : '') + (value != null && value < 0 ? ' loss' : '')
                      }
                    >
                      <span className="metric-label">{label}</span>
                      {pct(value)}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

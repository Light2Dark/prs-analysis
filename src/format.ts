export const money = (x: number): string => (x <= -0.5 ? '−' : '') + 'RM' + Math.round(Math.abs(x)).toLocaleString('en-US')

export const pct = (x: number | null | undefined): string =>
  x == null
    ? '—'
    : x.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: Math.abs(x * 1000 - Math.round(x * 1000)) < 1e-8 ? 3 : 2
      }) + '%'

export const annualRate = (value: number): string => pct(value) + ' p.a.'

export function ageSummary(gaps: readonly number[], [prs, alternative]: readonly [string, string]): string {
  const firstLead = gaps.findIndex(gap => gap >= 0.5)
  const lastLoss = gaps.map(gap => gap <= -0.5).lastIndexOf(true)
  const tied = gaps.some(gap => Math.abs(gap) < 0.5)
  if (firstLead < 0 && lastLoss < 0) return 'Both options are even at every starting age.'
  if (firstLead < 0)
    return tied ? `${alternative} leads at some starting ages and ties at the rest.` : `${alternative} leads at every starting age.`
  if (lastLoss < 0) return tied ? `${prs} leads at some starting ages and ties at the rest.` : `${prs} leads at every starting age.`
  if (!tied && lastLoss < firstLead) return `${alternative} leads through age ${lastLoss + 18}. ${prs} leads from age ${firstLead + 18}.`
  return 'The leading option depends on your starting age.'
}

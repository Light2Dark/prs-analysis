export const money = (x: number): string => (x < -0.5 ? '−' : '') + 'RM' + Math.round(Math.abs(x)).toLocaleString('en-US')

export const pct = (x: number | null | undefined): string =>
  x == null
    ? '—'
    : x.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: Math.abs(x * 1000 - Math.round(x * 1000)) < 1e-8 ? 3 : 2
      }) + '%'

export const annualRate = (value: number): string => pct(value) + ' p.a.'

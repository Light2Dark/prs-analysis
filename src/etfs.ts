// Last available December BNM 17:00 middle MYR per USD, starting December 2020.
export const fxEnds: [string, number][] = [
  ['2020-12-31', 4.017],
  ['2021-12-31', 4.165],
  ['2022-12-30', 4.39],
  ['2023-12-29', 4.59],
  ['2024-12-31', 4.4755],
  ['2025-12-31', 4.061]
]

export interface Etf {
  isin: string
  charge: string
  usd: number[]
  myr: number[]
  rate: number
}

export function annualised(series: number[]): number {
  return 100 * (series.reduce((v, r) => v * (1 + r / 100), 1) ** (1 / series.length) - 1)
}

function buildEtf(definition: { isin: string; charge: string; usd: number[] }): Etf {
  const myr = definition.usd.map((r, i) => ((100 + r) * fxEnds[i + 1][1]) / fxEnds[i][1] - 100)
  return { ...definition, myr, rate: Number(annualised(myr).toFixed(2)) }
}

// Calendar-year USD total returns (%) starting 2021. Sources linked in Research.
export const etfs = {
  VWRA: buildEtf({ isin: 'IE00BK5BQT80', charge: '0.14% OCF', usd: [18.33, -18.08, 22.03, 17.19, 22.56] }),
  CSPX: buildEtf({ isin: 'IE00B5BMR087', charge: '0.07% TER', usd: [28.36, -18.35, 25.92, 24.69, 17.58] })
}

export type EtfKey = keyof typeof etfs

export function isEtfKey(name: string): name is EtfKey {
  return name in etfs
}

import type { FundRow } from '../types.ts'
import { funds } from '../generated/funds.ts'

export const providerIcons: Record<string, string> = {
  AHAM: 'assets/providers/aham.ico',
  AIA: 'assets/providers/aia.ico',
  AmPRS: 'assets/providers/aminvest.png',
  'Hong Leong': 'assets/providers/hong-leong.png',
  Kenanga: 'assets/providers/kenanga.ico',
  Manulife: 'assets/providers/manulife.svg',
  Principal: 'assets/providers/principal.ico',
  'Public Mutual': 'assets/providers/public-mutual.ico',
  RHB: 'assets/providers/rhb.ico'
}

export const provider = (fund: FundRow): string => fund.name.match(/^(Hong Leong|Public Mutual|\S+)/)?.[0] ?? ''
export const shortName = (fund: FundRow): string =>
  fund.name
    .slice(provider(fund).length)
    .trim()
    .replace(/^[- ]+|\bPRS\b[- ]*/g, '')
    .trim()
export const byProvider = [...funds].sort((a, b) => provider(a).localeCompare(provider(b)) || a.name.localeCompare(b.name))

export function ProviderIcon({ name }: { name: string }) {
  const source = providerIcons[name]
  return source ? <img className="provider-icon" data-brand={name} alt="" width={16} height={16} src={source} /> : null
}

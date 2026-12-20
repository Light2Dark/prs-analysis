import type { FundRow } from '../types.ts'
import { funds } from '../generated/funds.ts'
import { providerName as provider } from '../research.ts'

export { provider }

export const providerIcons: Record<string, string> = {
  AHAM: 'assets/providers/aham.svg',
  AIA: 'assets/providers/aia.svg',
  AmPRS: 'assets/providers/aminvest.svg',
  'Hong Leong': 'assets/providers/hong-leong.svg',
  Kenanga: 'assets/providers/kenanga.png',
  Manulife: 'assets/providers/manulife.svg',
  Principal: 'assets/providers/principal.svg',
  'Public Mutual': 'assets/providers/public-mutual.png',
  RHB: 'assets/providers/rhb.svg'
}

export const shortName = (fund: FundRow): string =>
  fund.name
    .slice(provider(fund).length)
    .trim()
    .replace(/^[- ]+|\bPRS\b[- ]*/g, '')
    .trim()
export const byProvider = [...funds].sort((a, b) => provider(a).localeCompare(provider(b)) || a.name.localeCompare(b.name))

export function ProviderIcon({ name }: { name: string }) {
  const source = providerIcons[name]
  return source ? <img className="provider-icon" alt="" width={16} height={16} src={source} /> : null
}

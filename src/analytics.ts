export type PageSection = 'calculator' | 'funds' | 'research'

interface CountOptions {
  path?: string
  title?: string
  event?: boolean
  no_session?: boolean
}

interface GoatCounter {
  count?: (options?: CountOptions) => void
  no_onload?: boolean
}

declare global {
  interface Window {
    goatcounter?: GoatCounter
  }
}

// Leave empty to disable analytics.
const GOATCOUNTER_COUNT_URL: string = 'https://shahmir.goatcounter.com/count'

const PAGE_TITLES: Record<PageSection, string> = {
  calculator: 'PRS calculator',
  funds: 'Fund explorer',
  research: 'Research'
}

const enabled = GOATCOUNTER_COUNT_URL !== '' && location.protocol === 'https:'
const queue: CountOptions[] = []
let state: 'pending' | 'ready' | 'failed' = 'pending'

function send(options: CountOptions): void {
  if (!enabled || state === 'failed') return
  if (state === 'ready') window.goatcounter?.count?.(options)
  else queue.push(options)
}

export function initAnalytics(): void {
  if (!enabled) return
  window.goatcounter = {
    no_onload: true,
    count: options => {
      if (state === 'pending') queue.push(options ?? {})
    }
  }
  const script = document.createElement('script')
  script.async = true
  script.src = 'https://gc.zgo.at/count.js'
  script.dataset.goatcounter = GOATCOUNTER_COUNT_URL
  script.addEventListener('load', () => {
    state = 'ready'
    for (const options of queue.splice(0)) window.goatcounter?.count?.(options)
  })
  script.addEventListener('error', () => {
    state = 'failed'
    queue.length = 0
  })
  document.head.append(script)
}

export function trackPage(section: PageSection): void {
  send({ path: '/' + section, title: PAGE_TITLES[section] })
}

export function trackCalculatorUsed(): void {
  send({ path: 'calculate', title: 'Adjusted calculator inputs', event: true })
}

export function trackFundSelected(id: number, name: string): void {
  const key = id > 0 ? String(id) : id === 0 ? 'median' : 'custom'
  send({ path: 'fund-selected-' + key, title: name, event: true })
}

export function trackBenchmarkSelected(name: string): void {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  send({ path: 'benchmark-selected-' + slug, title: name, event: true })
}

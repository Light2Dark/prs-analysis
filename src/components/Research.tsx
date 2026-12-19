import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { money } from '../format.ts'
import {
  categoryDispersion,
  etfSummary,
  feeSummary,
  fiveYearDiscrepancies,
  historicalBenchmarks,
  historicalCohorts,
  historicalIncomeGaps,
  modelScenario,
  monthlyRisk,
  octoberSnapshot,
  periodComparisons,
  reliefExamples,
  universeSummary
} from '../research.ts'
import { EtfHistoryTable } from './Header.tsx'

const contents = [
  { id: 'trade-off', number: '01', title: 'The trade-off' },
  { id: 'returns', number: '02', title: 'PRS vs EPF' },
  { id: 'history', number: '03', title: 'Historical backtest' },
  { id: 'model', number: '04', title: 'Calculator model' },
  { id: 'benchmarks', number: '05', title: 'Benchmarks & costs' },
  { id: 'audit', number: '06', title: 'Data audit' },
  { id: 'sources', number: '07', title: 'Sources' }
] as const

const fixed = (value: number, digits = 2): string => {
  const factor = 10 ** digits
  const rounded = Math.round((Math.abs(value) + Number.EPSILON) * factor) / factor
  return (value < 0 ? -rounded : rounded).toFixed(digits)
}

const signed = (value: number, digits = 2): string => fixed(value, digits).replace('-', '−')
const percent = (value: number, digits = 2): string => signed(value, digits) + '%'
const compactPercent = (value: number): string => signed(value, 3).replace(/\.?0+$/, '') + '%'
const deltaMoney = (value: number): string => (value > 0 ? '+' : '') + money(value)
const deltaClass = (value: number): string => (value > 0 ? 'delta-pos' : value < 0 ? 'delta-neg' : '')
const signedPp = (value: number): string => `${value > 0 ? '+' : ''}${signed(value)} pp`
const reliefIncome = (income: number): string => 'RM' + income.toLocaleString('en-US')

function ReportTable({ title, note, children }: { title: string; note?: ReactNode; children: ReactNode }) {
  return (
    <figure className="report-figure">
      <figcaption className="table-title">{title}</figcaption>
      <div className="table-wrap">{children}</div>
      {note && <p className="table-caption">{note}</p>}
    </figure>
  )
}

export function Research() {
  const [activeSection, setActiveSection] = useState<string>(contents[0].id)
  const pendingSection = useRef<string | null>(null)

  useEffect(() => {
    let frame = 0
    const update = (): void => {
      frame = 0
      if (document.getElementById('research')?.hidden) {
        pendingSection.current = null
        return
      }
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      const pending = pendingSection.current
      if (pending) {
        const target = document.getElementById(pending)
        const top = target?.getBoundingClientRect().top
        const reached = pending === contents[contents.length - 1].id ? atBottom : top == null || (top >= -2 && top <= 32)
        if (!reached) return
        pendingSection.current = null
      }
      const marker = Math.min(240, window.innerHeight * 0.3)
      let current: string = contents[0].id
      for (const item of contents) {
        const section = document.getElementById(item.id)
        if (section && section.getBoundingClientRect().top <= marker) current = item.id
      }
      if (atBottom) current = contents[contents.length - 1].id
      setActiveSection(current)
    }
    const schedule = (): void => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const cancelPending = (): void => {
      pendingSection.current = null
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    window.addEventListener('hashchange', schedule)
    window.addEventListener('wheel', cancelPending, { passive: true })
    window.addEventListener('touchstart', cancelPending, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('hashchange', schedule)
      window.removeEventListener('wheel', cancelPending)
      window.removeEventListener('touchstart', cancelPending)
    }
  }, [])

  const jumpTo = (id: string): void => {
    setActiveSection(id)
    const target = document.getElementById(id)
    if (!target) return
    const behavior: ScrollBehavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    if (behavior === 'smooth') {
      const top = target.getBoundingClientRect().top
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      const reached = id === contents[contents.length - 1].id ? atBottom : top >= -2 && top <= 32
      pendingSection.current = reached ? null : id
    } else {
      pendingSection.current = null
    }
    target.scrollIntoView({ behavior, block: 'start' })
  }

  const indexed = periodComparisons[2]
  const topIncomeGap = historicalIncomeGaps.find(row => row.income === 110000) ?? historicalIncomeGaps[historicalIncomeGaps.length - 1]
  const fiveYearExceptions = [
    ['RHB Retirement Series – Islamic Balanced', 8.21],
    ['Public Mutual PRS Equity', 7.59],
    ['Principal PRS Plus Equity A', 6.39]
  ] as const

  const findings = [
    {
      label: 'Tax relief',
      value: 'RM0–RM900',
      body: 'Annual value of the RM3,000 cap across resident tax bands. At RM110,000 it is RM750 in 2026 and RM720 from 2027.'
    },
    {
      label: 'Five-year median',
      value: percent(indexed.prsMedian),
      body: `Median PRS return through December 2025, against ${percent(indexed.epf)} for EPF. Only ${indexed.ahead} of ${indexed.count} classes beat EPF.`
    },
    {
      label: 'Backtest · RM110k income',
      value: deltaMoney(topIncomeGap.zeroLoad),
      body: `Median 2012–2025 advantage of PRS plus reinvested relief over EPF with zero sales charge; ${deltaMoney(topIncomeGap.listedCharge)} at listed charges.`
    },
    {
      label: 'Risk spread',
      value: percent(monthlyRisk.drawdownDeep, 1),
      body: `Deepest five-year peak-to-trough loss among ${monthlyRisk.funds} funds with complete monthly histories to December 2025; the shallowest was ${percent(monthlyRisk.drawdownShallow, 1)}.`
    }
  ]

  return (
    <>
      <div className="research-head">
        <h1>
          Behind <em>the numbers</em>
        </h1>
        <p className="lede">
          PRS pairs a fixed annual tax relief with an investment return you choose. Whether it pays off depends less on age than on three
          things: your tax band, the fund’s net return, and the alternative you would realistically hold. This note brings together the
          market evidence, a 2012–2025 backtest and the assumptions behind the calculator.
        </p>
        <div className="research-meta" aria-label="Scope">
          <span>
            <b>{universeSummary.total}</b> reporting classes
          </span>
          <span>
            <b>2012–2025</b> backtests
          </span>
          <span>
            <b>Dec 2025</b> &amp; Oct 2026 PPA snapshots
          </span>
        </div>
      </div>

      <section className="findings" aria-label="Key findings">
        {findings.map(finding => (
          <article className="finding" key={finding.label}>
            <div className="finding-label">{finding.label}</div>
            <div className="finding-value">{finding.value}</div>
            <p>{finding.body}</p>
          </article>
        ))}
      </section>

      <div className="research-layout">
        <aside className="research-toc">
          <nav aria-label="Research contents">
            <div className="toc-title">Contents</div>
            <ol>
              {contents.map(item => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={activeSection === item.id ? 'active' : undefined}
                    aria-current={activeSection === item.id ? 'location' : undefined}
                    onClick={() => jumpTo(item.id)}
                  >
                    <span>{item.number}</span>
                    {item.title}
                  </button>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        <div className="research-main">
          <article className="card report" id="notes">
            <section className="report-section" id="trade-off">
              <div className="section-kicker">01 · The trade-off</div>
              <h2>A capped saving against compounding returns</h2>
              <p className="section-lede">
                Tax relief is credited once per contribution. A return gap compounds for as long as the money stays invested. The question
                is whether the relief is large enough to make up for a lower net return.
              </p>
              <p>
                The <strong>RM3,000 annual cap</strong> is shared between PRS contributions and eligible deferred annuity premiums. Relief
                is worth the difference between tax before and after the deduction, so its value follows your marginal band rather than a
                flat percentage. It runs through YA 2030 under current policy; the calculator assumes further extensions by default and lets
                you switch that off.
              </p>
              <div className="relief-grid" aria-label="Examples of relief value">
                {reliefExamples.map(example => (
                  <div className="relief-example" key={example.income}>
                    <span>{reliefIncome(example.income)} chargeable income</span>
                    <b>
                      {example.saving2026 === example.savingLater
                        ? `${money(example.saving2026)} a year`
                        : `${money(example.saving2026)} → ${money(example.savingLater)}`}
                    </b>
                    <small>{example.note}</small>
                  </div>
                ))}
              </div>
              <p>
                At the top of the resident schedule, relief reaches <strong>RM900 a year</strong>; with no chargeable income it is worth
                nothing. The calculator applies the LHDN resident schedule, including the RM400 individual rebate at or below RM35,000, and
                uses the 2027 payroll-specification rates from 2027 onward.
              </p>
              <div className="callout">
                <h3>Illustrative break-even</h3>
                <p>
                  A 30-year-old with RM110,000 chargeable income contributes RM3,000 a year for five years (2026–2030), pays no sales charge
                  and reinvests each year’s tax saving at the comparison return. At the December 2025 five-year medians —{' '}
                  {fixed(indexed.prsMedian, 3)}% for PRS against {percent(indexed.epf)} for EPF — PRS plus relief reaches{' '}
                  {money(modelScenario.matched.total)} against {money(modelScenario.matched.benchmark)}. PRS would need to earn{' '}
                  <strong>{fixed(modelScenario.matched.breakEvenRate)}% p.a.</strong> to draw level.
                </p>
                <div className="stat-strip">
                  <div className="stat">
                    <b>{deltaMoney(modelScenario.fivePercent.gap)}</b>
                    <span>Lead if PRS earns {percent(modelScenario.fivePercent.rate, 2)}; relief reinvested</span>
                  </div>
                  <div className="stat">
                    <b>{deltaMoney(modelScenario.fixedDeposit.gap)}</b>
                    <span>
                      Lead at {fixed(indexed.prsMedian, 3)}% PRS against a {percent(modelScenario.fixedDeposit.rate)} fixed deposit
                    </span>
                  </div>
                  <div className="stat">
                    <b>
                      {modelScenario.firstLeadAgeMatched} · {modelScenario.firstLeadAgeOctober}
                    </b>
                    <span>
                      Starting age where PRS first leads at {fixed(indexed.prsMedian, 3)}% · {percent(2.73)}
                    </span>
                  </div>
                </div>
                <p>
                  These crossovers belong to the constant-rate projection, not to a rule about who should invest. They reflect how long a
                  lower return has to compound: with the same five contributions and target age 55, PRS first leads at starting age{' '}
                  {modelScenario.firstLeadAgeMatched}, or {modelScenario.firstLeadAgeOctober} using the October 2026 median of{' '}
                  {percent(2.73)}.
                </p>
              </div>
              <p>
                Unchecking <strong>Reinvest tax savings</strong> treats the relief as spent and removes it from both balances. What that
                spending is worth is outside this comparison.
              </p>
            </section>

            <section className="report-section" id="returns">
              <div className="section-kicker">02 · Market evidence</div>
              <h2>Same dates, different answers</h2>
              <p className="section-lede">
                PRS returns vary by fund and window. EPF’s comparison rate is a single annual dividend, compounded over the same calendar
                years.
              </p>
              <ReportTable
                title="PRS against EPF through 31 December 2025"
                note={
                  <>
                    Lump-sum annualised returns. Each reporting class counts once; blanks are excluded. Comparison excludes personal tax
                    relief, distributor charges and account fees. Sources: PPA/Morningstar reports{' '}
                    <a href="https://www.ppa.my/wp-content/uploads/2026/01/All-PRS-Funds-by-category.pdf">by category</a> and{' '}
                    <a href="https://www.ppa.my/wp-content/uploads/2026/01/All-PRS-Funds.pdf">by provider</a>; KWSP{' '}
                    <a href="https://www.kwsp.gov.my/en/others/resource-centre/dividend">dividend history</a>.
                  </>
                }
              >
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Period</th>
                      <th scope="col">PRS median</th>
                      <th scope="col">EPF geometric mean</th>
                      <th scope="col">Ahead of EPF</th>
                    </tr>
                  </thead>
                  <tbody>
                    {periodComparisons.map(row => (
                      <tr key={row.label}>
                        <td>{row.label}</td>
                        <td className="num">{percent(row.prsMedian)}</td>
                        <td className="num">{percent(row.epf)}</td>
                        <td className="num">
                          {row.ahead} of {row.count}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </ReportTable>
              <p>
                The five-year row is the outlier: only three of {indexed.count} classes beat EPF’s {percent(indexed.epf)} geometric mean —{' '}
                {fiveYearExceptions.map(([name, value], index) => (
                  <span key={name}>
                    {index === 2 ? ' and ' : index === 1 ? ', ' : ''}
                    {name} ({percent(value)})
                  </span>
                ))}
                . Over three years, {periodComparisons[1].ahead} of {periodComparisons[1].count} classes beat EPF’s{' '}
                {percent(periodComparisons[1].epf)}; over seven years, {periodComparisons[3].ahead} of {periodComparisons[3].count} beat{' '}
                {percent(periodComparisons[3].epf)}. The windows overlap and the mix of funds with long enough histories changes, so these
                are not independent draws.
              </p>
              <p>
                The later <strong>October 2026</strong> snapshot is a separate cut: {octoberSnapshot.count} of {octoberSnapshot.total}{' '}
                classes report a five-year return, with a median of {percent(octoberSnapshot.median)}. It is not a matched-period EPF
                comparison, but it shows how much a few months and a slightly wider sample can move the headline.{' '}
                {octoberSnapshot.aboveEpfFiveYear} of the {octoberSnapshot.count} exceed EPF’s {percent(indexed.epf)} five-year geometric
                mean.
              </p>
              <ReportTable
                title="Five-year returns by fund category · December 2025"
                note={
                  <>
                    Annualised returns for classes with a five-year history. Target-date funds launched in September 2022 and have no
                    five-year history yet. Category labels are broad: non-core covers bond, REIT and equity mandates.
                  </>
                }
              >
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Category</th>
                      <th scope="col">Classes</th>
                      <th scope="col">Median</th>
                      <th scope="col">Range</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categoryDispersion.map(row => (
                      <tr key={row.category}>
                        <td>{row.category}</td>
                        <td className="num">{row.count || '—'}</td>
                        <td className="num">{row.median == null ? '—' : percent(row.median)}</td>
                        <td className="num">{row.low == null || row.high == null ? '—' : `${percent(row.low)} to ${percent(row.high)}`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </ReportTable>
              <p>
                Risk is not visible in a median return. Among the {monthlyRisk.funds} funds with complete monthly histories through December
                2025, annualised volatility ranged {percent(monthlyRisk.volatilityLow, 1)}–{percent(monthlyRisk.volatilityHigh, 1)} and
                peak-to-trough losses ranged {percent(monthlyRisk.drawdownShallow, 1)} to {percent(monthlyRisk.drawdownDeep, 1)} (median{' '}
                {percent(monthlyRisk.drawdownMedian, 1)}). Compare mandates and holdings, not just the headline return.
              </p>
            </section>

            <section className="report-section" id="history">
              <div className="section-kicker">03 · Historical backtest</div>
              <h2>What RM3,000 a year actually produced</h2>
              <p className="section-lede">
                The calculator projects constant rates. As a reality check, the project replays RM3,000 annual contributions through 2025
                across every fund with a complete history, starting from 2012 or a later cohort, with and without the listed sales charge.
              </p>
              <p>
                Payments are made each December; a monthly variant is also tested. Each year’s tax saving is credited in April of the
                following year at the conventional EPF rate, with the final year’s claim counted at face value. The benchmark is a new EPF
                account receiving the same RM3,000 a year and credited with the actual conventional dividends.
              </p>
              <ReportTable
                title="Median gap against EPF after reinvested tax relief · 2012–2025"
                note={
                  <>
                    16 reporting classes; RM42,000 contributed over 14 payments. Positive values favour PRS. The listed-charge column
                    applies each fund’s reviewed sales rate for the full period as a sensitivity. At RM38,000 the relief also restores the
                    RM400 individual rebate by bringing income to RM35,000; the jump is not a smooth marginal-rate effect.
                  </>
                }
              >
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Chargeable income</th>
                      <th scope="col">Zero sales charge</th>
                      <th scope="col">Listed sales charge</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historicalIncomeGaps.map(row => (
                      <tr key={row.income}>
                        <td>{row.income === 0 ? 'RM0' : reliefIncome(row.income)}</td>
                        <td className={`num ${deltaClass(row.zeroLoad)}`}>{deltaMoney(row.zeroLoad)}</td>
                        <td className={`num ${deltaClass(row.listedCharge)}`}>{deltaMoney(row.listedCharge)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </ReportTable>
              <p>
                At RM50,000 the median fund still trails EPF after reinvested relief; at RM110,000, 15 of 16 classes finish ahead with zero
                sales charge. Tax relief is decisive mainly where the marginal rate is high enough relative to the return shortfall.
              </p>
              <ReportTable
                title="Median gap against EPF by start year · RM, zero vs listed sales charge"
                note={
                  <>
                    Later cohorts have fewer growth years and include more funds; the smaller gaps should not be read as an improvement in
                    PRS performance. The 2012 sample covers 16 classes from Public Mutual and Principal, while the 2024 sample covers 78
                    classes over two payments.
                  </>
                }
              >
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Start</th>
                      <th scope="col">Classes</th>
                      <th scope="col">Contributed</th>
                      <th scope="col">RM50k · zero</th>
                      <th scope="col">RM50k · listed</th>
                      <th scope="col">RM110k · zero</th>
                      <th scope="col">RM110k · listed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historicalCohorts.map(row => (
                      <tr key={row.start}>
                        <td>{row.start}</td>
                        <td className="num">{row.count}</td>
                        <td className="num">{money(row.contributed)}</td>
                        <td className={`num ${deltaClass(row.gap50Zero)}`}>{deltaMoney(row.gap50Zero)}</td>
                        <td className={`num ${deltaClass(row.gap50Listed)}`}>{deltaMoney(row.gap50Listed)}</td>
                        <td className={`num ${deltaClass(row.gap110Zero)}`}>{deltaMoney(row.gap110Zero)}</td>
                        <td className={`num ${deltaClass(row.gap110Listed)}`}>{deltaMoney(row.gap110Listed)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </ReportTable>
              <p>
                Payment timing is not the main driver: switching from December to month-end purchases moves the 2015 median gap at RM110,000
                from +RM5,924 to +RM6,236, and the 2020 figure from +RM3,856 to +RM3,907.
              </p>
              <ReportTable
                title="Where PRS sat among alternatives · 2012–2025, RM110,000 income, zero sales charge"
                note={
                  <>
                    Median ending balance after RM42,000 contributed. PRS plus relief includes reinvested savings and the final RM750 claim
                    at face value. SSAC is the MSCI ACWI USD performance index translated to ringgit at BNM noon rates, before brokerage or
                    FX spread. ASB base excludes separate bonuses; the headline assumes all bonus rates on the whole average. Historic bonus
                    rules and eligibility differ, so ASB and ASM are sensitivities.
                  </>
                }
              >
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Option</th>
                      <th scope="col">Median ending balance</th>
                      <th scope="col">Difference vs EPF</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historicalBenchmarks.map(row => (
                      <tr key={row.label}>
                        <td>{row.label}</td>
                        <td className="num">{money(row.value)}</td>
                        <td className={`num ${row.difference === 0 ? '' : deltaClass(row.difference)}`}>
                          {row.difference === 0 ? '—' : deltaMoney(row.difference)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </ReportTable>
              <h3>What the backtest does not prove</h3>
              <ul className="limits">
                <li>
                  <b>Survivorship.</b> The sample is drawn from reporting classes still present in the latest PPA reports. One closed fund
                  is kept as a check — AmPRS Islamic Fixed Income D, which returned −41.57% in 2021 and wound up in April 2023 — but the
                  archive is not a complete closure or merger register.
                </li>
                <li>
                  <b>Changing cohorts.</b> Only 16 classes have a full 2012–2025 history, and overlapping windows are not independent
                  observations. Historical outcomes do not establish an age cut-off; the age-47 crossover belongs to the constant-rate
                  projection.
                </li>
                <li>
                  <b>What is outside the comparison.</b> No forced liquidation, exit penalty, inflation or future FX path is modelled. PRS’s
                  70/30 retirement allocation, the 8% tax penalty on general early withdrawals from Scheme B, and platform-specific minimums
                  are not priced into a positive balance difference.
                </li>
              </ul>
            </section>

            <section className="report-section" id="model">
              <div className="section-kicker">04 · The calculator</div>
              <h2>Assumptions, stated plainly</h2>
              <p className="section-lede">
                The calculator is deterministic: it compares two constant-rate paths with identical contributions. It does not forecast
                returns, inflation or currency.
              </p>
              <div className="assumptions">
                <div className="assumption">
                  <h3>Cash flows</h3>
                  <p>
                    Both sides start at zero. The same amount is contributed at the start of each annual period from 2026; the first period
                    ends one year from today. Each year’s tax saving arrives at period end and is reinvested at the comparison return,
                    including any trading costs, with no further relief on that saving. Target age is the end of the last growth period.
                    Early withdrawals, employer matching, inflation, future FX paths and automatic allocation changes are excluded.
                  </p>
                </div>
                <div className="assumption">
                  <h3>Tax</h3>
                  <p>
                    Enter annual chargeable income after other reliefs, before the incremental contribution. The calculator uses LHDN’s
                    resident schedule for 2026, applies the RM400 individual rebate at or below RM35,000, and holds the 2027
                    payroll-specification rates from 2027 onward. No spouse rebate, joint assessment, zakat, other credits or filing
                    rounding is applied. The RM3,000 cap is shared with eligible deferred annuities; the published extension runs through YA
                    2030, and the default assumes it continues. The alternative gets no incremental relief unless you enter remaining EPF
                    relief room.
                  </p>
                </div>
                <div className="assumption">
                  <h3>Costs &amp; returns</h3>
                  <p>
                    Amount invested is contribution divided by one plus the sales rate, less the RM8 annual PPA maintenance fee in later
                    contribution years. One provider and no opening charge are assumed. The 0.04% PPA administration fee, management,
                    trustee and other fund costs are already embedded in reported net returns under Morningstar’s total-return convention;
                    do not subtract them twice. Transfers, switching and exit fees are excluded. Enter rates after fund expenses.
                  </p>
                </div>
              </div>
              <ReportTable
                title="Costs across the 79 reporting classes"
                note={
                  <>
                    Published sales figures are often ceilings and actual quotes depend on the channel and class. Trustee fees are charged
                    against fund assets, not your account. TER and MER observations cover only {feeSummary.expenseCount} funds (
                    {feeSummary.terCount} TER, {feeSummary.merCount} MER) with different dates and definitions; they may overlap with the
                    management fee and are shown for reference only.
                  </>
                }
              >
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Charge</th>
                      <th scope="col" className="text">
                        Observed in the sample
                      </th>
                      <th scope="col" className="text">
                        Treatment in the model
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Sales charge</td>
                      <td className="text">
                        {compactPercent(universeSummary.salesMin)}–{compactPercent(universeSummary.salesMax)}; {universeSummary.maxSales} at
                        3%, {universeSummary.zeroSales} at 0%
                      </td>
                      <td className="text">Deducted at the rate you enter; published figures are often ceilings</td>
                    </tr>
                    <tr>
                      <td>Management fee</td>
                      <td className="text">
                        {compactPercent(universeSummary.managementMin)}–{compactPercent(universeSummary.managementMax)} p.a.; median{' '}
                        {compactPercent(universeSummary.managementMedian)}
                      </td>
                      <td className="text">Already reflected in net returns</td>
                    </tr>
                    <tr>
                      <td>Trustee fee</td>
                      <td className="text">
                        {compactPercent(feeSummary.trusteeMin)}–{compactPercent(feeSummary.trusteeMax)} p.a.; stated for{' '}
                        {feeSummary.trusteeCount} of {universeSummary.total} classes
                      </td>
                      <td className="text">Already reflected; some rates are maxima and fund-level minimums apply</td>
                    </tr>
                    <tr>
                      <td>PPA administration</td>
                      <td className="text">0.04% of NAV p.a.</td>
                      <td className="text">Already reflected in net returns</td>
                    </tr>
                    <tr>
                      <td>PPA maintenance</td>
                      <td className="text">{money(feeSummary.maintenance)} per provider in each later contribution year</td>
                      <td className="text">Deducted from the PRS balance; opening year is free</td>
                    </tr>
                    <tr>
                      <td>Reported TER / MER</td>
                      <td className="text">
                        {percent(feeSummary.expenseMin)}–{percent(feeSummary.expenseMax)} across {feeSummary.expenseCount} dated
                        observations
                      </td>
                      <td className="text">Reference only; do not deduct again from reported net returns</td>
                    </tr>
                  </tbody>
                </table>
              </ReportTable>
            </section>

            <section className="report-section" id="benchmarks">
              <div className="section-kicker">05 · Benchmarks &amp; costs</div>
              <h2>What PRS is measured against</h2>
              <p className="section-lede">
                Comparisons are only as meaningful as the benchmark. Each preset uses a documented source and a constant-rate projection;
                the numbers are reference points, not promises.
              </p>
              <div className="assumptions two">
                <div className="assumption">
                  <h3>EPF</h3>
                  <p>
                    Preset rates are the geometric means of{' '}
                    <a href="https://www.kwsp.gov.my/en/others/resource-centre/dividend">2021–2025 dividends</a>: 5.88% for conventional EPF
                    and 5.65% for Shariah. Actual annual dividends vary, and your credited return depends on deposit timing, withdrawals and
                    eligibility. The model treats EPF as a constant annual rate proxy and does not replicate its monthly accrual.
                  </p>
                </div>
                <div className="assumption">
                  <h3>Fixed deposit</h3>
                  <p>
                    The preset uses <a href="https://data.bnm.gov.my/nsdp/interest-rates.html">BNM’s October 2026</a> commercial-bank
                    12-month rate of 2.17%, held constant for the whole projection. Actual renewal rates change, and early withdrawal can
                    forfeit interest.
                  </p>
                </div>
              </div>
              <h3>VWRA and CSPX in ringgit</h3>
              <p>
                Both ETF presets use accumulating USD share classes: Vanguard FTSE All-World UCITS ETF (VWRA, IE00BK5BQT80, 0.14% OCF) and
                iShares Core S&amp;P 500 UCITS ETF (CSPX, IE00B5BMR087, 0.07% TER). Each calendar year’s USD return is translated into
                ringgit using the last available December BNM 5pm midpoint, then the annual factors are compounded over five years. The
                reference time differs from the fund valuation time.
              </p>
              <ReportTable
                title="Calendar-year total returns in USD and MYR · 2021–2025"
                note={
                  <>
                    USD returns agree with Morningstar and Vanguard for VWRA, and with iShares share-class returns for CSPX, to rounding.
                    These returns include reinvested income and fund costs and withholding inside each fund; do not subtract today’s expense
                    ratios again.
                  </>
                }
              >
                <EtfHistoryTable />
              </ReportTable>
              <p>
                Currency matters in both directions. In 2022 a weaker ringgit cushioned USD losses; in 2025 a stronger ringgit cut CSPX’s
                USD return of 17.58% to 6.69% in ringgit. Over the full five years the MYR annualised returns are{' '}
                {percent(etfSummary.vwra.myr)} for VWRA ({percent(etfSummary.vwra.usd)} in USD) and {percent(etfSummary.cspx.myr)} for CSPX
                ({percent(etfSummary.cspx.usd)} in USD).
              </p>
              <h3>Trading costs and frictions</h3>
              <p>
                Standard{' '}
                <a href="https://www.fsmone.com.my/funds/research/article-details/327302/london-stock-exchange-lse-is-now-available-on-fsmone">
                  FSMOne London orders
                </a>{' '}
                cost 0.15% of trade value with a US$20 minimum — RM81.22 at the December 2025 reference rate of 4.061 — plus estimated stamp
                duty of RM1 per RM1,000 or part thereof, capped at RM200 (an assumption from a foreign-ETF schedule not confirmed for FSMOne
                London trades). Every annual purchase, reinvested tax saving and final sale pays these costs; fractional units are assumed,
                and orders too small to cover the minimum stay in cash without interest. A RM750 tax-saving order costs about RM82.22. The
                zero-fee <a href="https://connect.fsmone.com.my/lp-etf-rsp">monthly savings plan</a> advertised by FSMOne is outside this
                scenario. FX conversion, bid–ask spreads, platform fees and other levies are excluded; this is an estimate, not a broker
                quote.
              </p>
              <h3>Risk and liquidity</h3>
              <p>
                PRS normally allocates <a href="https://www.ppa.my/withdrawals">70% to Scheme A and 30% to Scheme B</a>. General early
                withdrawals from B incur an 8% tax penalty on the withdrawn amount, with specific exceptions; normal retirement access
                begins at 55. A cautious bond fund and an equity fund can have very different drawdowns, and a higher projected balance does
                not price lost flexibility or risk.
              </p>
            </section>

            <section className="report-section" id="audit">
              <div className="section-kicker">06 · Evidence &amp; audit</div>
              <h2>What is checked, and what remains uncertain</h2>
              <p className="section-lede">
                The evidence base is transcribed from PPA/Morningstar reports, provider disclosures and archived factsheets. Where a second
                source exists, figures are reconciled; unresolved differences stay visible.
              </p>
              <div className="audit-stats">
                <div className="audit-stat">
                  <b>894</b>
                  <span>
                    populated return fields agree between the December 2025 and October 2026 category and provider reports; 212 blanks agree
                    as missing.
                  </span>
                </div>
                <div className="audit-stat">
                  <b>23</b>
                  <span>
                    factsheet reconstructions checked; all one- and three-year results pass, while four five-year differences keep PPA’s
                    figure.
                  </span>
                </div>
                <div className="audit-stat">
                  <b>{universeSummary.total}</b>
                  <span>
                    fee entries: {universeSummary.evidence.provider} provider-hosted, {universeSummary.evidence.factsheet} external
                    factsheets, {universeSummary.evidence.indexed} indexed excerpts and {universeSummary.evidence.ppaOnly} PPA-only.
                  </span>
                </div>
                <div className="audit-stat">
                  <b>300</b>
                  <span>
                    fund-year checks of monthly series against calendar returns; one 2.46 pp conflict (Principal Growth A, 2021) is excluded
                    from monthly paths.
                  </span>
                </div>
              </div>
              <h3>Where sources disagree</h3>
              <p>
                Four of the 23 five-year reconstructions differ by more than 0.02 percentage points. All four keep PPA’s figure for
                consistency. Substituting the independently compounded values would leave the five-year median at 1.965% and three of 56
                ahead of EPF unchanged.
              </p>
              <ReportTable
                title="Unresolved five-year differences · December 2025"
                note="Rebuilt values compound manager calendar returns for 2021–25. Difference is rebuilt minus PPA."
              >
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Fund</th>
                      <th scope="col">PPA 5y</th>
                      <th scope="col">Rebuilt 5y</th>
                      <th scope="col">Difference</th>
                      <th scope="col" className="text">
                        Treatment
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {fiveYearDiscrepancies.map(row => (
                      <tr key={row.fund}>
                        <td>{row.fund}</td>
                        <td className="num">{percent(row.ppa)}</td>
                        <td className="num">{percent(row.rebuilt)}</td>
                        <td className="num">{signedPp(row.difference)}</td>
                        <td className="text">Retain PPA</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </ReportTable>
              <p>
                October 2026 spot checks also disagree in places: AmInvest reports five-year Growth D and Moderate D at 2.40% and 2.25%
                against 1.88% and 1.76% in PPA; Principal RetireEasy 2040 A shows 6.92% for one year against 6.89%; RHB Growth and Moderate
                disclose three-year annualisations 0.01 points below PPA despite matching cumulative figures. These remain unresolved and
                are flagged in the fund explorer.
              </p>
              <h3>Fee revisions</h3>
              <p>
                Where a product disclosure superseded the January 2026 PPA fee table, the fund explorer applies the newer figure while
                preserving the January values. Nine entries changed: seven Kenanga funds cut management fees from 1.55% to 1.00% from 1 May
                2026; <a href="https://www.aia-prs.com.my/en/our-product/aia-prs/fees-charges.html">AIA PAM-Conservative</a> lists 1.00%
                management against 1.50% in January; and{' '}
                <a href="https://www.fundsupermart.com.my/fsmone/admin/buy/factsheet/factsheetMYRHBRS01.pdf">
                  RHB Retirement Series – Conservative
                </a>{' '}
                lists a maximum 0.50% sales charge against 1.00% in January.
              </p>
              <h3>Known gaps</h3>
              <ul className="limits">
                <li>
                  <b>Blank means unverified, not zero.</b> The fee register preserves that distinction. Only {feeSummary.expenseCount} funds
                  have dated TER or MER observations, and their dates, definitions and share-class coverage differ.
                </li>
                <li>
                  <b>Returns share one upstream source.</b> Both PPA layouts use Morningstar; matching them checks transcription and
                  coverage, not underlying valuations. The October and December reports are distinct snapshots, not revisions of one
                  dataset.
                </li>
                <li>
                  <b>Historical data are uneven.</b> Monthly histories cover a subset of funds; manager factsheets take priority over
                  reconstructed NAV; missing months are not interpolated; the sample is not random and survivorship bias remains. ASB and
                  ASM results depend on eligibility and changing bonus rules.
                </li>
                <li>
                  <b>Links age.</b> PPA reports and provider factsheets may be replaced or return errors; the preserved extracts are the
                  audit trail. Check the current PPA report and the provider’s latest disclosure before investing. Projections are
                  illustrative, not financial advice.
                </li>
              </ul>
            </section>

            <section className="report-section" id="sources">
              <div className="section-kicker">07 · References</div>
              <h2>Sources &amp; reproducibility</h2>
              <div className="sources-grid">
                <div className="source-group">
                  <h3>Official &amp; tax</h3>
                  <ul>
                    <li>
                      LHDN — <a href="https://www.hasil.gov.my/en/individu/kadar-cukai/">resident tax rates</a>,{' '}
                      <a href="https://www.hasil.gov.my/media/ld2lnn23/pr-3-2023-taxation-of-a-resident-individual-part-iii-computation-of-income-tax-and-tax-payable.pdf">
                        resident individual guidance
                      </a>
                      ,{' '}
                      <a href="https://www.hasil.gov.my/wp-content/uploads/Spesifikasi-Kaedah-Pengiraan-Berkomputer-PCB-2027.pdf">
                        2027 payroll specification
                      </a>
                      ,{' '}
                      <a href="https://www.hasil.gov.my/media/i1lcd0wn/bi-explanatory-notes-for-from-tp1-2026.pdf">
                        BT explanatory notes 2026
                      </a>
                    </li>
                    <li>
                      PwC — <a href="https://www.pwc.com/my/en/publications/mtb/personal-income-tax.html">YA 2026 personal tax table</a>
                    </li>
                    <li>
                      PPA — <a href="https://www.ppa.my/joining-prs/prs-tax-relief/">PRS tax relief</a>,{' '}
                      <a href="https://www.ppa.my/contributions">contributions</a>, <a href="https://www.ppa.my/withdrawals">withdrawals</a>
                      , <a href="https://www.ppa.my/about-prs/important-information/">fee schedule</a>
                    </li>
                    <li>
                      KWSP — <a href="https://www.kwsp.gov.my/en/member/overview/benefits">EPF relief</a>,{' '}
                      <a href="https://www.kwsp.gov.my/en/others/resource-centre/dividend">dividend history</a>
                    </li>
                  </ul>
                </div>
                <div className="source-group">
                  <h3>Fund performance &amp; fees</h3>
                  <ul>
                    <li>
                      PPA/Morningstar —{' '}
                      <a href="https://www.ppa.my/wp-content/uploads/2026/01/All-PRS-Funds-by-category.pdf">Dec 2025 by category</a>,{' '}
                      <a href="https://www.ppa.my/wp-content/uploads/2026/01/All-PRS-Funds.pdf">by provider</a>,{' '}
                      <a href="https://www.ppa.my/wp-content/uploads/2026/11/ALL-PRS-FUNDS-BY-CATEGORY.pdf">Oct 2026 by category</a>,{' '}
                      <a href="https://www.ppa.my/wp-content/uploads/2026/11/ALL-PRS-FUNDS-BY-PROVIDER.pdf">by provider</a>,{' '}
                      <a href="https://www.ppa.my/wp-content/uploads/2026/01/Fund-Fees-Table-2.pdf">Jan 2026 fee table</a>
                    </li>
                    <li>
                      <a href="https://www.ppa.my/fund-performance">PPA fund performance page</a>; fund-level fee and factsheet links are
                      attached to each row in the fund explorer’s downloadable CSV.
                    </li>
                    <li>
                      <a href="https://gladmainnew.morningstar.com/directhelp/Glossary/Performance/Total_Return.htm">
                        Morningstar total return convention
                      </a>
                      ; <a href="https://www.kenangainvestors.com.my/kenanga-oneprs-growth">Kenanga OnePRS Growth</a> fee disclosure
                    </li>
                  </ul>
                </div>
                <div className="source-group">
                  <h3>Benchmarks &amp; markets</h3>
                  <ul>
                    <li>
                      BNM — <a href="https://data.bnm.gov.my/nsdp/interest-rates.html">fixed deposit rates</a>;{' '}
                      <a href="https://data.gov.my/data-catalogue/exchangerates_daily_1700">December 5pm exchange rates</a> (and{' '}
                      <a href="https://data.gov.my/data-catalogue/exchangerates_daily_1200">noon series</a> for the historical backtest)
                    </li>
                    <li>
                      <a href="https://www.ishares.com/uk/individual/en/products/251850/ishares-msci-acwi">iShares MSCI ACWI (SSAC)</a>;{' '}
                      <a href="https://storage.dosm.gov.my/cpi/cpi_2d.csv">DOSM CPI</a>;{' '}
                      <a href="https://www.asnb.com.my/">ASNB — ASB and ASM distribution histories</a>
                    </li>
                    <li>
                      <a href="https://www.kwsp.gov.my/en/others/resource-centre/dividend">EPF conventional and Shariah dividends</a>
                    </li>
                  </ul>
                </div>
                <div className="source-group">
                  <h3>ETFs &amp; trading costs</h3>
                  <ul>
                    <li>
                      VWRA —{' '}
                      <a href="https://lt.morningstar.com/1c6qh1t6k9/etfreport/default.aspx?1=1&amp;ClientFund=0&amp;CurrencyId=USD&amp;Id=0P0001I3EL&amp;SecurityToken=0P0001I3EL%5D22%5D0%5DETEXG%24XLON&amp;tab=1">
                        Morningstar USD returns
                      </a>
                      , <a href="https://fund-docs.vanguard.com/ie00bk5bqt80-en.pdf">Vanguard chart</a>
                    </li>
                    <li>
                      CSPX —{' '}
                      <a href="https://www.ishares.com/gls-download/literature/fact-sheet/cspx-ishares-core-s-p-500-ucits-etf-fund-fact-sheet-en-gb.pdf?siteEntryPassthrough=true&amp;switchLocale=y">
                        iShares factsheet
                      </a>
                      , <a href="https://www.indmoney.com/learn/ucits/ucits-etfs-vs-us-listed-etfs">independent comparison</a>
                    </li>
                    <li>
                      FSMOne —{' '}
                      <a href="https://www.fsmone.com.my/funds/research/article-details/327302/london-stock-exchange-lse-is-now-available-on-fsmone">
                        London pricing
                      </a>
                      , <a href="https://connect.fsmone.com.my/lp-etf-rsp">monthly savings plan</a>,{' '}
                      <a href="https://www.fsmone.com.my/etfs/ISHRS-CORE-S-P-500-UCITS-ETF-USD--ACC-/LSE-CSPX">CSPX order example</a>;{' '}
                      <a href="https://www.moomoo.com/my/support/topic9_136?lang=en-us">foreign ETF stamp duty schedule</a>
                    </li>
                  </ul>
                </div>
              </div>
              <div className="callout repro">
                <h3>Reproducibility</h3>
                <p>
                  Methodology and source notes live in <code>audit/README.md</code>, <code>fees/README.md</code> and{' '}
                  <code>history/README.md</code>. From the project root, <code>npm run verify</code> checks formatting, types, tests and
                  generated data; <code>npm run history</code> regenerates the backtests in <code>results/</code>; <code>npm run fees</code>{' '}
                  rebuilds the fee register; and <code>npm run audit</code> regenerates the explorer data. The fund explorer’s CSV export
                  comes from the same reconciled table.
                </p>
              </div>
            </section>
          </article>
        </div>
      </div>
    </>
  )
}

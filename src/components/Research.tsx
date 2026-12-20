import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { money } from '../format.ts'
import {
  categoryDispersion,
  etfSummary,
  feeSummary,
  featuredBacktest,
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
  { id: 'what-is-prs', number: '01', title: 'What is PRS?' },
  { id: 'trade-off', number: '02', title: 'The trade-off' },
  { id: 'returns', number: '03', title: 'Market evidence' },
  { id: 'history', number: '04', title: 'Historical backtest' },
  { id: 'model', number: '05', title: 'The calculator' },
  { id: 'benchmarks', number: '06', title: 'Benchmarks and costs' },
  { id: 'audit', number: '07', title: 'Data audit' },
  { id: 'sources', number: '08', title: 'Sources' }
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

  const fiveYear = periodComparisons[2]
  const threeYear = periodComparisons[1]
  const sevenYear = periodComparisons[3]
  const fiveYearExceptions = [
    'RHB Retirement Series – Islamic Balanced',
    'Public Mutual PRS Equity',
    'Principal PRS Plus Equity A'
  ] as const
  const exceptionValues = [8.21, 7.59, 6.39] as const

  const findings = [
    {
      label: 'Tax relief',
      value: 'RM0–RM900',
      body: 'At the highest tax bracket, you can save RM900 p.a'
    },
    {
      label: 'Coverage',
      value: `${universeSummary.total} funds`,
      body: `Across ${universeSummary.providers} providers.`
    },
    {
      label: `Backtest at ${reliefIncome(featuredBacktest.income)}`,
      value: deltaMoney(featuredBacktest.zeroLoad),
      body: `Median 2012–2025 gap against EPF with reinvested relief and no sales charge. Listed charges cut it to ${deltaMoney(featuredBacktest.listedCharge)}.`
    },
    {
      label: 'Risk spread',
      value: percent(monthlyRisk.drawdownDeep, 1),
      body: `Deepest five-year drawdown across ${monthlyRisk.funds} funds with monthly data to 2025. The shallowest was ${percent(monthlyRisk.drawdownShallow, 1)}.`
    }
  ]

  return (
    <>
      <div className="research-head">
        <h1>
          Behind <em>the numbers</em>
        </h1>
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
            <section className="report-section research-intro" id="what-is-prs">
              <h2>What is PRS?</h2>
              <p className="section-lede">
                The Private Retirement Scheme (PRS) is a voluntary retirement investment scheme regulated by Securities Commission Malaysia.
                Eligible contributions qualify for up to RM3,000 in annual tax relief through YA 2030.{' '}
                <a href="https://www.ppa.my/about-prs">PPA overview</a>
              </p>

              <figure className="prs-split">
                <figcaption>How each contribution is split</figcaption>
                <div className="prs-split-bar" aria-hidden="true">
                  <span />
                  <span />
                </div>
                <div className="prs-intro-grid">
                  <div>
                    <h3>70% · Sub-Account A</h3>
                    <p>
                      Generally locked until 55, with exceptions for death, permanent departure, and qualifying disability or serious
                      illness.
                    </p>
                  </div>
                  <div>
                    <h3>30% · Sub-Account B</h3>
                    <p>
                      After one year of membership, general withdrawals before 55 are allowed once per calendar year per provider with an 8%
                      tax penalty. Qualifying housing and healthcare withdrawals are exempt.{' '}
                      <a href="https://www.ppa.my/withdrawals">Withdrawal rules</a>
                    </p>
                  </div>
                </div>
              </figure>

              <p>
                Choose conventional, Shariah-compliant, or available target-date funds. PRS investments can lose value, carry no PIDM
                protection, and can be transferred between providers under PPA rules. <a href="https://www.ppa.my/faqs">PPA FAQs</a>
                {' · '}
                <a href="https://www.cimb.com.my/en/personal/wealth-management/investments/investment-products/private-retirement-scheme.html">
                  PIDM disclosure
                </a>
              </p>

              <div className="prs-scale">
                <dl>
                  <div>
                    <dt>Members</dt>
                    <dd>719,000+</dd>
                  </div>
                  <div>
                    <dt>Assets under administration</dt>
                    <dd>RM9.7B</dd>
                  </div>
                  <div>
                    <dt>Licensed providers</dt>
                    <dd>9</dd>
                  </div>
                  <div>
                    <dt>Approved funds, including classes</dt>
                    <dd>133</dd>
                  </div>
                </dl>
                <p>
                  Industry figures as of 7 December 2026. <a href="https://www.ppa.my/about-prs">PPA snapshot</a>
                </p>
              </div>

              <p>
                Can tax savings make up for fees and lower returns? In 2025, 79% of active U.S. large-cap equity funds trailed the S&amp;P
                500. The sections below use Malaysian PRS data to compare outcomes with EPF.{' '}
                <a href="https://www.spglobal.com/spdji/en/spiva/article/spiva-us-year-end-2025/">SPIVA scorecard</a>
              </p>
            </section>

            <section className="report-section" id="trade-off">
              <div className="section-kicker">02 · The trade-off</div>
              <h2>Relief is capped, the return gap compounds</h2>
              <p className="section-lede">
                Relief arrives once per contribution. A return gap repeats every year the money stays invested. The whole question is which
                one wins.
              </p>
              <ul className="limits">
                <li>The cap is RM3,000 a year, shared with eligible deferred annuity premiums.</li>
                <li>Relief equals your tax before the deduction minus your tax after it, so its value follows your marginal band.</li>
                <li>Current policy runs through YA 2030. The calculator assumes it continues, and you can switch that off.</li>
              </ul>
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
                Relief tops out at <strong>RM900 a year</strong> in the top band. The calculator applies the LHDN resident schedule, the
                RM400 rebate at or below RM35,000, and the 2027 payroll rates from 2027 on.
              </p>
              <div className="callout">
                <h3>Worked example</h3>
                <p>
                  Take a 30-year-old on RM110,000 chargeable income. They pay RM3,000 a year from 2026 to 2030, with no sales charge, and
                  reinvest each year’s tax saving at the benchmark return.
                </p>
                <p>
                  At the December 2025 medians, PRS earns {fixed(fiveYear.prsMedian, 3)}% against {percent(fiveYear.epf)} for EPF. PRS plus
                  relief ends at {money(modelScenario.matched.total)} against {money(modelScenario.matched.benchmark)}. It needs{' '}
                  <strong>{fixed(modelScenario.matched.breakEvenRate)}% a year</strong> to draw level.
                </p>
                <div className="stat-strip">
                  <div className="stat">
                    <b>{deltaMoney(modelScenario.fivePercent.gap)}</b>
                    <span>Lead if PRS earns {percent(modelScenario.fivePercent.rate, 2)} instead</span>
                  </div>
                  <div className="stat">
                    <b>{deltaMoney(modelScenario.fixedDeposit.gap)}</b>
                    <span>Lead against a {percent(modelScenario.fixedDeposit.rate)} fixed deposit</span>
                  </div>
                  <div className="stat">
                    <b>
                      {modelScenario.firstLeadAgeMatched} · {modelScenario.firstLeadAgeOctober}
                    </b>
                    <span>
                      First starting age where PRS leads, at {fixed(fiveYear.prsMedian, 3)}% and at {percent(2.73)}
                    </span>
                  </div>
                </div>
                <p>
                  The crossover moves with age because the gap compounds for fewer years. With the same five contributions, PRS first leads
                  from starting age {modelScenario.firstLeadAgeMatched}, or age {modelScenario.firstLeadAgeOctober} at the October 2026
                  median. That is a projection result, not a rule about who should invest.
                </p>
              </div>
              <p>
                Turning off <strong>Reinvest tax savings</strong> drops both balances by the savings. What you spend the refund on is
                outside the comparison.
              </p>
            </section>

            <section className="report-section" id="returns">
              <div className="section-kicker">03 · Market evidence</div>
              <h2>The window changes the answer</h2>
              <p className="section-lede">
                Over three years, {threeYear.ahead} of {threeYear.count} classes beat EPF. Over five, only {fiveYear.ahead} of{' '}
                {fiveYear.count} clear the same bar. The window decides the answer.
              </p>
              <ReportTable
                title="PRS against EPF through 31 December 2025"
                note={
                  <>
                    Annualised lump-sum returns. Each class counts once, and blanks are excluded. Personal relief, sales charges and account
                    fees are outside the table. Sources: PPA and Morningstar reports{' '}
                    <a href="https://www.ppa.my/wp-content/uploads/2026/01/All-PRS-Funds-by-category.pdf">by category</a> and{' '}
                    <a href="https://www.ppa.my/wp-content/uploads/2026/01/All-PRS-Funds.pdf">by provider</a>, plus the KWSP{' '}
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
                Only {fiveYear.ahead} of {fiveYear.count} classes clear EPF’s {percent(fiveYear.epf)} mean over 2021–25. They are{' '}
                {fiveYearExceptions.map((name, index) => (
                  <span key={name}>
                    {index > 0 && (index === fiveYearExceptions.length - 1 ? ' and ' : ', ')}
                    {name} ({percent(exceptionValues[index])})
                  </span>
                ))}
                . Over seven years, {sevenYear.ahead} of {sevenYear.count} clear {percent(sevenYear.epf)}. The windows share market events,
                so none of these counts predicts the future.
              </p>
              <p>
                The <strong>October 2026</strong> snapshot lifts the five-year median from {fixed(fiveYear.prsMedian, 3)}% to{' '}
                {percent(octoberSnapshot.median)} in ten months. {octoberSnapshot.count} of {octoberSnapshot.total} classes report a figure,
                and {octoberSnapshot.aboveEpfFiveYear} beat {percent(fiveYear.epf)}. A headline that moves this much deserves caution.
              </p>
              <ReportTable
                title="Five-year returns by fund category, December 2025"
                note={
                  <>
                    Classes with five-year histories. Target-date funds started in September 2022, so they have none yet. Non-core mixes
                    bond, REIT and equity mandates.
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
                A median hides risk. Across the {monthlyRisk.funds} funds with complete monthly data, annualised volatility ranged{' '}
                {percent(monthlyRisk.volatilityLow, 1)} to {percent(monthlyRisk.volatilityHigh, 1)}. Peak-to-trough losses ranged{' '}
                {percent(monthlyRisk.drawdownShallow, 1)} to {percent(monthlyRisk.drawdownDeep, 1)}, with a median of{' '}
                {percent(monthlyRisk.drawdownMedian, 1)}. Compare mandates, not headline returns.
              </p>
            </section>

            <section className="report-section" id="history">
              <div className="section-kicker">04 · Historical backtest</div>
              <h2>What RM3,000 a year actually produced</h2>
              <p className="section-lede">
                The calculator projects constant rates. The backtest replays real fund returns instead, from each start year through 2025,
                with and without the listed sales charge.
              </p>
              <ul className="limits">
                <li>Payments run each December, with a month-end variant as a check.</li>
                <li>Each year’s tax saving is invested at the conventional EPF rate in April of the next year.</li>
                <li>The final year’s claim counts at face value.</li>
                <li>The benchmark is a new EPF account with the same payments and the actual dividends.</li>
              </ul>
              <ReportTable
                title="Median gap against EPF after reinvested relief, 2012–2025"
                note={
                  <>
                    16 classes and RM42,000 paid in, from 2012. Positive values favour PRS. The listed column applies each fund’s published
                    sales rate.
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
                        <td>{reliefIncome(row.income)}</td>
                        <td className={`num ${deltaClass(row.zeroLoad)}`}>{deltaMoney(row.zeroLoad)}</td>
                        <td className={`num ${deltaClass(row.listedCharge)}`}>{deltaMoney(row.listedCharge)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </ReportTable>
              <p>
                Relief decides this window. At RM110,000, {historicalCohorts[0].count - 1} of {historicalCohorts[0].count} classes finish
                ahead of EPF with no sales charge. At RM50,000 the median class still trails. The RM38,000 row jumps because the deduction
                unlocks the RM400 rebate.
              </p>
              <ReportTable
                title="Median gap against EPF by start year"
                note={
                  <>
                    Later cohorts cover fewer growth years and include more funds. Read the shrinking gaps as shorter horizons, not
                    improving performance.
                  </>
                }
              >
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Start</th>
                      <th scope="col">Classes</th>
                      <th scope="col">Paid in</th>
                      <th scope="col">RM50,000, zero</th>
                      <th scope="col">RM50,000, listed</th>
                      <th scope="col">RM110,000, zero</th>
                      <th scope="col">RM110,000, listed</th>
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
                Payment timing moves little. Monthly purchases lift the 2015 gap from +RM5,924 to +RM6,236, and the 2020 gap from +RM3,856
                to +RM3,907.
              </p>
              <ReportTable
                title="Where the money ended, 2012–2025"
                note={
                  <>
                    RM110,000 income, no sales charge, RM42,000 paid in. The PRS row adds reinvested savings and the final RM750 claim. SSAC
                    is the MSCI ACWI index converted to ringgit before costs. ASB and ASM assume past bonus rules and eligibility, so treat
                    them as sensitivities.
                  </>
                }
              >
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Option</th>
                      <th scope="col">Median ending balance</th>
                      <th scope="col">Difference from EPF</th>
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
                  <b>Survivorship.</b> The sample holds classes that still report to PPA. One closed fund stays as a check: AmPRS Islamic
                  Fixed Income D returned −41.57% in 2021 and wound up in April 2023. There is no full closure register.
                </li>
                <li>
                  <b>Cohorts.</b> Only 16 classes have a full 2012–2025 history, and the windows overlap. The backtest does not set an age
                  cut-off. The age-47 crossover is a projection result.
                </li>
                <li>
                  <b>Trade-offs.</b> The model ignores exit penalties, inflation and currency paths. A positive gap does not price the
                  lock-in.
                </li>
              </ul>
            </section>

            <section className="report-section" id="model">
              <div className="section-kicker">05 · The calculator</div>
              <h2>What the calculator assumes</h2>
              <p className="section-lede">
                The model compares two constant-rate paths with identical contributions. It does not forecast returns, inflation or
                currency.
              </p>
              <div className="assumptions">
                <div className="assumption">
                  <h3>Cash flows</h3>
                  <ul>
                    <li>Both sides start at zero and pay the same amount each year from 2026.</li>
                    <li>Each tax saving arrives at the period end and is reinvested at the benchmark return, trading costs included.</li>
                    <li>A reinvested saving claims no further relief.</li>
                    <li>The target age ends the last growth period.</li>
                  </ul>
                </div>
                <div className="assumption">
                  <h3>Tax</h3>
                  <ul>
                    <li>Income means chargeable income after other reliefs, before the new contributions.</li>
                    <li>2026 uses the LHDN resident schedule and the RM400 rebate at or below RM35,000.</li>
                    <li>From 2027 the payroll-specification rates hold constant.</li>
                    <li>The alternative side claims no relief unless you enter remaining EPF room.</li>
                  </ul>
                </div>
                <div className="assumption">
                  <h3>Costs and returns</h3>
                  <ul>
                    <li>A deposit loses the sales charge, then the RM8 PPA maintenance fee from the second contribution year.</li>
                    <li>Fund costs are already inside reported net returns. Do not subtract them again.</li>
                    <li>Transfers, switching and exit fees are excluded.</li>
                    <li>The rate you enter should be net of fund expenses.</li>
                  </ul>
                </div>
              </div>
              <p>
                Excluded from both sides: early withdrawals, employer matching, inflation, future currency paths and automatic allocation
                changes. Spouse relief, joint assessment, zakat and other credits are outside the tax model.
              </p>
              <ReportTable
                title={`Costs across the ${universeSummary.total} reporting classes`}
                note={
                  <>
                    Published sales figures are often ceilings, and quotes depend on channel and class. Trustee fees are charged to the
                    fund, not to your account. TER means total expense ratio and MER means management expense ratio. Only{' '}
                    {feeSummary.expenseCount} funds ({feeSummary.terCount} TER, {feeSummary.merCount} MER) have dated expense ratios, and
                    their dates and definitions differ.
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
                        {compactPercent(universeSummary.salesMin)} to {compactPercent(universeSummary.salesMax)}; {universeSummary.maxSales}{' '}
                        at 3%, {universeSummary.zeroSales} at 0%
                      </td>
                      <td className="text">Deducted at the rate you enter</td>
                    </tr>
                    <tr>
                      <td>Management fee</td>
                      <td className="text">
                        {compactPercent(universeSummary.managementMin)} to {compactPercent(universeSummary.managementMax)} a year; median{' '}
                        {compactPercent(universeSummary.managementMedian)}
                      </td>
                      <td className="text">Already in net returns</td>
                    </tr>
                    <tr>
                      <td>Trustee fee</td>
                      <td className="text">
                        {compactPercent(feeSummary.trusteeMin)} to {compactPercent(feeSummary.trusteeMax)} a year; stated for{' '}
                        {feeSummary.trusteeCount} of {universeSummary.total} classes
                      </td>
                      <td className="text">Already in net returns, and some rates are ceilings</td>
                    </tr>
                    <tr>
                      <td>PPA administration</td>
                      <td className="text">0.04% of fund value a year</td>
                      <td className="text">Already in net returns</td>
                    </tr>
                    <tr>
                      <td>PPA maintenance</td>
                      <td className="text">{money(feeSummary.maintenance)} per provider in each later contribution year</td>
                      <td className="text">Deducted from the PRS balance, free in the opening year</td>
                    </tr>
                    <tr>
                      <td>Reported TER or MER</td>
                      <td className="text">
                        {percent(feeSummary.expenseMin)} to {percent(feeSummary.expenseMax)} across {feeSummary.expenseCount} dated
                        observations
                      </td>
                      <td className="text">Reference only</td>
                    </tr>
                  </tbody>
                </table>
              </ReportTable>
            </section>

            <section className="report-section" id="benchmarks">
              <div className="section-kicker">06 · Benchmarks and costs</div>
              <h2>What PRS is measured against</h2>
              <p className="section-lede">
                Each preset comes from a published source and is applied as a constant rate. The numbers are reference points, not promises.
              </p>
              <div className="assumptions two">
                <div className="assumption">
                  <h3>EPF</h3>
                  <p>
                    The preset is the geometric mean of the{' '}
                    <a href="https://www.kwsp.gov.my/en/others/resource-centre/dividend">2021–2025 dividends</a>: 5.88% conventional and
                    5.65% Shariah. Actual dividends vary, and your credit depends on deposit timing and eligibility. The model ignores
                    monthly accrual.
                  </p>
                </div>
                <div className="assumption">
                  <h3>Fixed deposit</h3>
                  <p>
                    The preset is <a href="https://data.bnm.gov.my/nsdp/interest-rates.html">BNM’s October 2026</a> 12-month commercial-bank
                    rate, 2.17%, held constant. Renewal rates change, and early withdrawal can forfeit interest.
                  </p>
                </div>
              </div>
              <h3>VWRA and CSPX in ringgit</h3>
              <p>
                Both presets use accumulating USD share classes: Vanguard FTSE All-World (VWRA, IE00BK5BQT80, fund charge 0.14% a year) and
                iShares Core S&amp;P 500 (CSPX, IE00B5BMR087, fund charge 0.07% a year). Each year’s USD return is converted at the December
                BNM 5pm midpoint, then the five years are compounded. The FX timestamp differs from the fund valuation time.
              </p>
              <ReportTable
                title="Calendar-year total returns, USD and MYR, 2021–2025"
                note={
                  <>
                    USD returns agree with Morningstar and Vanguard for VWRA, and with iShares for CSPX, within rounding. The figures
                    already include reinvested income, fund costs and withholding.
                  </>
                }
              >
                <EtfHistoryTable />
              </ReportTable>
              <p>
                Currency cuts both ways. The weaker ringgit cushioned the 2022 losses. In 2025 CSPX earned 17.58% in dollars but 6.69% in
                ringgit. Over the five years VWRA returns {percent(etfSummary.vwra.myr)} a year in ringgit, and CSPX{' '}
                {percent(etfSummary.cspx.myr)}.
              </p>
              <h3>Trading costs</h3>
              <p>The model charges standard FSMOne London prices to every purchase, to each reinvested saving, and to the final sale.</p>
              <ul className="limits">
                <li>
                  <b>Commission:</b> 0.15% of trade value, with a US$20 minimum, about RM81.22 at the 4.061 reference rate.
                </li>
                <li>
                  <b>Stamp duty:</b> an estimated RM1 per RM1,000 or part, capped at RM200. The cap follows a{' '}
                  <a href="https://www.moomoo.com/my/support/topic9_136?lang=en-us">published foreign-ETF schedule</a> and is unconfirmed
                  for this broker.
                </li>
                <li>
                  <b>Small orders:</b> a RM750 saving costs about RM82.22 to invest, and orders that cannot cover the fees stay in cash
                  without interest.
                </li>
                <li>
                  <b>Excluded:</b> the{' '}
                  <a href="https://www.fsmone.com.my/funds/research/article-details/327302/london-stock-exchange-lse-is-now-available-on-fsmone">
                    zero-fee monthly savings plan
                  </a>
                  , currency conversion, spreads, platform fees and other levies.
                </li>
              </ul>
              <p>Fractional units are assumed, although standard orders may need whole units. Treat these as estimates, not quotes.</p>
              <h3>Lock-in and liquidity</h3>
              <p>
                At retirement PRS splits into <a href="https://www.ppa.my/withdrawals">70% Scheme A and 30% Scheme B</a>. Early withdrawals
                from Scheme B pay an 8% tax on the amount, with limited exceptions. Access begins at 55. A higher projected balance does not
                price that lock-in.
              </p>
            </section>

            <section className="report-section" id="audit">
              <div className="section-kicker">07 · Data audit</div>
              <h2>What the audit checks</h2>
              <p className="section-lede">
                Figures come from PPA and Morningstar reports, provider disclosures and archived factsheets. Where a second source exists,
                the numbers are reconciled. Unresolved differences stay visible.
              </p>
              <div className="audit-stats">
                <div className="audit-stat">
                  <b>894</b>
                  <span>return fields agree between the category and provider reports. The 212 blanks match too.</span>
                </div>
                <div className="audit-stat">
                  <b>23</b>
                  <span>factsheet reconstructions. One- and three-year checks pass. Four five-year figures keep PPA’s value.</span>
                </div>
                <div className="audit-stat">
                  <b>{universeSummary.total}</b>
                  <span>
                    fee rows: {universeSummary.evidence.provider} provider pages, {universeSummary.evidence.factsheet} hosted factsheets,{' '}
                    {universeSummary.evidence.indexed} indexed excerpts, {universeSummary.evidence.ppaOnly} PPA-only.
                  </span>
                </div>
                <div className="audit-stat">
                  <b>300</b>
                  <span>fund-year checks of monthly against calendar returns. One 2.46-point conflict is excluded.</span>
                </div>
              </div>
              <h3>Where sources disagree</h3>
              <p>
                Four rebuilt five-year figures differ from PPA by more than 0.02 points. The table keeps PPA’s values for consistency.
                Substituting the rebuilt values leaves the {fixed(fiveYear.prsMedian, 3)}% median and the {fiveYear.ahead}-of-
                {fiveYear.count} count unchanged.
              </p>
              <ReportTable
                title="Unresolved five-year differences, December 2025"
                note="Rebuilt values compound the manager’s 2021–2025 calendar returns. The difference is the rebuilt figure minus the PPA figure."
              >
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Fund</th>
                      <th scope="col">PPA 5-year</th>
                      <th scope="col">Rebuilt 5-year</th>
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
              <p>October 2026 spot checks found more conflicts. All are unresolved and flagged in the fund explorer:</p>
              <ul className="limits">
                <li>AmInvest reports Growth D and Moderate D at 2.40% and 2.25% against 1.88% and 1.76% in PPA.</li>
                <li>Principal RetireEasy 2040 A reports 6.92% for one year against 6.89%.</li>
                <li>RHB Growth and Moderate disclose three-year rates 0.01 points below PPA, with matching cumulative figures.</li>
              </ul>
              <h3>Fee revisions</h3>
              <p>
                Nine fee figures changed after the January 2026 PPA table. The explorer applies the newer disclosure and keeps January
                values in the CSV:
              </p>
              <ul className="limits">
                <li>Seven Kenanga funds cut the management fee from 1.55% to 1.00% on 1 May 2026.</li>
                <li>
                  <a href="https://www.aia-prs.com.my/en/our-product/aia-prs/fees-charges.html">AIA PAM-Conservative</a> lists 1.00%
                  management against 1.50% in January.
                </li>
                <li>
                  <a href="https://www.fundsupermart.com.my/fsmone/admin/buy/factsheet/factsheetMYRHBRS01.pdf">
                    RHB Retirement Series – Conservative
                  </a>{' '}
                  lists a 0.50% ceiling on sales against 1.00%.
                </li>
              </ul>
              <h3>Known gaps</h3>
              <ul className="limits">
                <li>
                  <b>Blank means unverified, never zero.</b> The fee register keeps that rule.
                </li>
                <li>
                  <b>One upstream source.</b> Both PPA layouts come from Morningstar. Matching them checks transcription, not valuations.
                </li>
                <li>
                  <b>Uneven histories.</b> Monthly data covers a subset of funds, and no month is interpolated. ASB and ASM results assume
                  past bonus rules and eligibility.
                </li>
                <li>
                  <b>Links age.</b> Reports get replaced and old URLs fail. Check the current PPA report and each provider’s latest
                  disclosure before investing.
                </li>
                <li>
                  <b>Not advice.</b> The projections are illustrative and assume constant rates. They are not financial advice.
                </li>
              </ul>
            </section>

            <section className="report-section" id="sources">
              <div className="section-kicker">08 · References</div>
              <h2>Sources and reproducibility</h2>
              <div className="sources-grid">
                <div className="source-group">
                  <h3>Official and tax</h3>
                  <ul>
                    <li>
                      LHDN: <a href="https://www.hasil.gov.my/en/individu/kadar-cukai/">resident tax rates</a>,{' '}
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
                      PwC: <a href="https://www.pwc.com/my/en/publications/mtb/personal-income-tax.html">YA 2026 personal tax table</a>
                    </li>
                    <li>
                      PPA: <a href="https://www.ppa.my/joining-prs/prs-tax-relief/">PRS tax relief</a>,{' '}
                      <a href="https://www.ppa.my/contributions">contributions</a>, <a href="https://www.ppa.my/withdrawals">withdrawals</a>
                      , <a href="https://www.ppa.my/about-prs/important-information/">fee schedule</a>
                    </li>
                    <li>
                      KWSP: <a href="https://www.kwsp.gov.my/en/member/overview/benefits">EPF relief</a>,{' '}
                      <a href="https://www.kwsp.gov.my/en/others/resource-centre/dividend">dividend history</a>
                    </li>
                  </ul>
                </div>
                <div className="source-group">
                  <h3>Fund performance and fees</h3>
                  <ul>
                    <li>
                      PPA and Morningstar:{' '}
                      <a href="https://www.ppa.my/wp-content/uploads/2026/01/All-PRS-Funds-by-category.pdf">Dec 2025 by category</a>,{' '}
                      <a href="https://www.ppa.my/wp-content/uploads/2026/01/All-PRS-Funds.pdf">by provider</a>,{' '}
                      <a href="https://www.ppa.my/wp-content/uploads/2026/11/ALL-PRS-FUNDS-BY-CATEGORY.pdf">Oct 2026 by category</a>,{' '}
                      <a href="https://www.ppa.my/wp-content/uploads/2026/11/ALL-PRS-FUNDS-BY-PROVIDER.pdf">by provider</a>,{' '}
                      <a href="https://www.ppa.my/wp-content/uploads/2026/01/Fund-Fees-Table-2.pdf">Jan 2026 fee table</a>
                    </li>
                    <li>
                      <a href="https://www.ppa.my/fund-performance">PPA fund performance page</a>. Fund-level fee and factsheet links sit on
                      each row of the fund explorer CSV.
                    </li>
                    <li>
                      <a href="https://gladmainnew.morningstar.com/directhelp/Glossary/Performance/Total_Return.htm">
                        Morningstar total return convention
                      </a>
                      . <a href="https://www.kenangainvestors.com.my/kenanga-oneprs-growth">Kenanga OnePRS Growth</a> fee disclosure.
                    </li>
                  </ul>
                </div>
                <div className="source-group">
                  <h3>Benchmarks and markets</h3>
                  <ul>
                    <li>
                      BNM: <a href="https://data.bnm.gov.my/nsdp/interest-rates.html">fixed deposit rates</a>, the{' '}
                      <a href="https://data.gov.my/data-catalogue/exchangerates_daily_1700">December 5pm exchange series</a>, and the{' '}
                      <a href="https://data.gov.my/data-catalogue/exchangerates_daily_1200">noon series</a> used by the backtest.
                    </li>
                    <li>
                      <a href="https://www.ishares.com/uk/individual/en/products/251850/ishares-msci-acwi">iShares MSCI ACWI index</a> and{' '}
                      <a href="https://storage.dosm.gov.my/cpi/cpi_2d.csv">DOSM CPI</a>.
                    </li>
                    <li>
                      <a href="https://www.asnb.com.my/">ASNB</a> for ASB and ASM distributions.{' '}
                      <a href="https://www.kwsp.gov.my/en/others/resource-centre/dividend">EPF dividends</a>.
                    </li>
                  </ul>
                </div>
                <div className="source-group">
                  <h3>ETFs and trading costs</h3>
                  <ul>
                    <li>
                      VWRA:{' '}
                      <a href="https://lt.morningstar.com/1c6qh1t6k9/etfreport/default.aspx?1=1&amp;ClientFund=0&amp;CurrencyId=USD&amp;Id=0P0001I3EL&amp;SecurityToken=0P0001I3EL%5D22%5D0%5DETEXG%24XLON&amp;tab=1">
                        Morningstar USD returns
                      </a>{' '}
                      and the <a href="https://fund-docs.vanguard.com/ie00bk5bqt80-en.pdf">Vanguard chart</a>.
                    </li>
                    <li>
                      CSPX: the{' '}
                      <a href="https://www.ishares.com/gls-download/literature/fact-sheet/cspx-ishares-core-s-p-500-ucits-etf-fund-fact-sheet-en-gb.pdf?siteEntryPassthrough=true&amp;switchLocale=y">
                        iShares factsheet
                      </a>{' '}
                      and an <a href="https://www.indmoney.com/learn/ucits/ucits-etfs-vs-us-listed-etfs">independent comparison</a>.
                    </li>
                    <li>
                      FSMOne:{' '}
                      <a href="https://www.fsmone.com.my/funds/research/article-details/327302/london-stock-exchange-lse-is-now-available-on-fsmone">
                        London pricing
                      </a>
                      , <a href="https://connect.fsmone.com.my/lp-etf-rsp">monthly savings plan</a>, and a{' '}
                      <a href="https://www.fsmone.com.my/etfs/ISHRS-CORE-S-P-500-UCITS-ETF-USD--ACC-/LSE-CSPX">CSPX order example</a>.
                    </li>
                    <li>
                      <a href="https://www.moomoo.com/my/support/topic9_136?lang=en-us">Foreign ETF stamp duty schedule</a>.
                    </li>
                  </ul>
                </div>
              </div>
              <div className="callout repro">
                <h3>Reproducibility</h3>
                <p>
                  Method notes live in <code>audit/README.md</code>, <code>fees/README.md</code> and <code>history/README.md</code>. From
                  the project root, <code>npm run verify</code> checks formatting, types, tests and generated data.{' '}
                  <code>npm run history</code> regenerates the backtests in <code>results/</code>, <code>npm run fees</code> rebuilds the
                  fee register, and <code>npm run audit</code> rebuilds the explorer data.
                </p>
              </div>
            </section>
          </article>
        </div>
      </div>
    </>
  )
}

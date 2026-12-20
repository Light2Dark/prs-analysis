import { etfs } from '../etfs.ts'
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { money } from '../format.ts'
import {
  categoryDispersion,
  featuredBacktest,
  fiveYearDiscrepancies,
  historicalBenchmarks,
  historicalIncomeGaps,
  monthlyRisk,
  periodComparisons,
  universeSummary
} from '../research.ts'
import { EtfHistoryTable } from './Header.tsx'
import { HelpButton } from './HelpButton.tsx'

const contents = [
  { id: 'what-is-prs', number: '01', title: 'What is PRS?' },
  { id: 'returns', number: '02', title: 'Comparing to EPF' },
  { id: 'history', number: '03', title: 'Historical backtest' },
  { id: 'benchmarks', number: '04', title: 'Costs of alternatives' },
  { id: 'audit', number: '05', title: 'Data audit' },
  { id: 'sources', number: '06', title: 'Sources' }
] as const

const fixed = (value: number, digits = 2): string => {
  const factor = 10 ** digits
  const rounded = Math.round((Math.abs(value) + Number.EPSILON) * factor) / factor
  return (value < 0 ? -rounded : rounded).toFixed(digits)
}

const signed = (value: number, digits = 2): string => fixed(value, digits).replace('-', '−')
const percent = (value: number, digits = 2): string => signed(value, digits) + '%'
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
  const tenYear = periodComparisons[4]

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
      value: deltaMoney(featuredBacktest.gap),
      body: 'Median 2012–2025 gap with listed charges, reinvested PRS relief and no extra EPF relief.'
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
        <p className="research-subtitle">This research is for information only and is not financial advice.</p>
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
                The Private Retirement Scheme (PRS) is a popular retirement investment scheme regulated by Securities Commission Malaysia.
                Eligible contributions qualify for up to RM3,000 in annual{' '}
                <a href="https://www.ppa.my/joining-prs/prs-tax-relief/">tax relief</a>. See more in the{' '}
                <a href="https://www.ppa.my/about-prs">PPA overview</a>.
              </p>
            </section>

            <section className="report-section" id="returns">
              <h2>Comparing to EPF</h2>
              <p className="section-lede">
                Over five years, we found that only {fiveYear.ahead} of {fiveYear.count} PRS funds beat out EPF.
              </p>
              <ReportTable
                title="PRS against EPF through 31 December 2025 (annualised returns)"
                note={
                  <>
                    Sources: PPA <a href="https://www.ppa.my/wp-content/uploads/2026/01/All-PRS-Funds-by-category.pdf">by category</a> and{' '}
                    <a href="https://www.ppa.my/wp-content/uploads/2026/01/All-PRS-Funds.pdf">by provider</a>, plus KWSP{' '}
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
                        <td>
                          {row.label}
                          {row === tenYear && (
                            <span className="stmt-help">
                              <HelpButton
                                label="ten-year returns"
                                tip={`Reconstructed returns for the ${tenYear.count} classes with complete 2016–25 history.`}
                                id="tenYearTip"
                              />
                            </span>
                          )}
                        </td>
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
              <ReportTable title="Five-year returns by fund category, December 2025">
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
                        <td>
                          {row.category}
                          {row.category === 'Target Date' && (
                            <span className="stmt-help">
                              <HelpButton
                                label="target-date funds"
                                tip="Target-date funds started in September 2022, so they have none yet."
                                id="targetDateTip"
                              />
                            </span>
                          )}
                          {row.category === 'Non-core' && (
                            <span className="stmt-help">
                              <HelpButton label="non-core funds" tip="Non-core mixes bond, REIT and equity mandates." id="nonCoreTip" />
                            </span>
                          )}
                        </td>
                        <td className="num">{row.count || '—'}</td>
                        <td className="num">{row.median == null ? '—' : percent(row.median)}</td>
                        <td className="num">{row.low == null || row.high == null ? '—' : `${percent(row.low)} to ${percent(row.high)}`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </ReportTable>
            </section>

            <section className="report-section" id="history">
              <h2>Historical backtest</h2>
              <p className="section-lede">
                The <a href="#calculator">calculator</a> assumes that PRS returns a constant rate year by year. For a deeper look, we can
                backtest our financial model against historical returns. If you were to invest RM3,000 from 2012 to 2025 into PRS + EPF
                versus only EPF, how would the results compare?
              </p>
              <ul className="limits">
                <li>
                  The model applies each fund’s reviewed sales charge throughout the backtest. It deducts the RM8 PPA maintenance fee and
                  uses returns after fund expenses.
                </li>
                <li>
                  The backtest assumes April reinvestment the following year. The calculator assumes reinvestment at the end of the
                  contribution year. Backtest totals include the outstanding 2025 claim.
                </li>
                <li>
                  The EPF benchmark uses the same deposits and published dividend rates. It approximates accrual in whole months, assigning
                  December deposits zero growth in the deposit year.
                </li>
              </ul>
              <ReportTable
                title="Median gap against EPF after reinvested relief, 2012–2025"
                note="One RM3,000 payment each December from 2012. Assumes no extra EPF tax relief."
              >
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Chargeable income</th>
                      <th scope="col">Gap against EPF</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historicalIncomeGaps.map(row => (
                      <tr key={row.income}>
                        <td>{reliefIncome(row.income)}</td>
                        <td className={`num ${deltaClass(row.gap)}`}>{deltaMoney(row.gap)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </ReportTable>
              <p>
                At {reliefIncome(featuredBacktest.income)} annual chargeable income, the median gap goes from{' '}
                {deltaMoney(featuredBacktest.gap)} to {deltaMoney(featuredBacktest.gapWithEpfRelief)} if the investor can claim{' '}
                {money(featuredBacktest.extraEpfRelief)} in additional EPF relief each year from {featuredBacktest.extraEpfReliefFrom}.
                Available relief depends on the investor’s eligibility and existing claims.{' '}
                <a href="https://www.kwsp.gov.my/en/member/overview/benefits">KWSP tax relief rules</a>
              </p>
              <ReportTable
                title="Where the money ended, 2012–2025"
                note={`${reliefIncome(featuredBacktest.income)} annual chargeable income, RM42,000 paid in, net of listed fees. The PRS total with relief includes the outstanding RM330 claim. SSAC is an MSCI ACWI ETF measured in ringgit before trading costs.`}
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
                  <b>Survivorship.</b> The sample only includes funds that still report to PPA. For example, AmPRS Islamic Fixed Income D
                  returned −41.57% in 2021 and wound up in April 2023. There is no full closure register so there may be other funds like
                  this.
                </li>
                <li>
                  <b>Coverage.</b> The December 2012 cohort has 16 classes from Public Mutual and Principal, each with complete returns
                  after the first deposit.
                </li>
                <li>
                  <b>Trade-offs.</b> The figures exclude exit penalties and inflation. SSAC returns include exchange rate movements. Funds
                  are also locked-in.
                </li>
              </ul>
            </section>

            <section className="report-section" id="benchmarks">
              <h2>Costs of alternatives</h2>
              <p>
                The EPF preset is the geometric mean of the{' '}
                <a href="https://www.kwsp.gov.my/en/others/resource-centre/dividend">2021–2025 dividends</a>: 5.88% conventional and 5.65%
                Shariah. Actual dividends vary by timing and eligibility. The fixed deposit preset is{' '}
                <a href="https://data.bnm.gov.my/nsdp/interest-rates.html">BNM’s October 2026</a> 12-month commercial-bank rate, 2.17%, held
                constant.
              </p>
              <p>
                VWRA and CSPX use accumulating USD share classes: Vanguard FTSE All-World (fund charge 0.14% a year) and iShares Core
                S&amp;P 500 (0.07% a year). Each year’s USD return is converted at the December BNM 5pm midpoint and compounded over five
                years.
              </p>
              <ReportTable
                title="Calendar-year total returns, USD and MYR, 2021–2025"
                note="USD returns match Morningstar, Vanguard and iShares within rounding. Figures include reinvested income, fund costs and withholding."
              >
                <EtfHistoryTable />
              </ReportTable>
              <p>
                Over five years, VWRA returns {percent(etfs.VWRA.rate)} a year in ringgit and CSPX {percent(etfs.CSPX.rate)}. In 2025 CSPX
                earned 17.58% in dollars but 6.69% in ringgit.
              </p>
              <p>The model charges standard FSMOne London prices on every purchase, each reinvested saving and the final sale.</p>
              <ul className="limits">
                <li>
                  <b>Commission:</b> 0.15% of trade value, with a US$20 minimum, about RM81.22 at the 4.061 reference rate.
                </li>
                <li>
                  <b>Stamp duty:</b> an estimated RM1 per RM1,000 or part, capped at RM200, following a{' '}
                  <a href="https://www.moomoo.com/my/support/topic9_136?lang=en-us">published foreign-ETF schedule</a>; unconfirmed for this
                  broker.
                </li>
                <li>
                  <b>Small orders:</b> a RM750 saving costs about RM82.22 to invest; orders that cannot cover fees stay in cash.
                </li>
                <li>
                  <b>Excluded:</b> the{' '}
                  <a href="https://www.fsmone.com.my/funds/research/article-details/327302/london-stock-exchange-lse-is-now-available-on-fsmone">
                    zero-fee monthly savings plan
                  </a>
                  , currency conversion, spreads, platform fees and other levies.
                </li>
              </ul>
            </section>

            <section className="report-section" id="audit">
              <h2>Data audit</h2>
              <div className="audit-stats">
                <div className="audit-stat">
                  <b>894</b>
                  <span>return fields match between the category and provider reports, along with 212 blanks.</span>
                </div>
                <div className="audit-stat">
                  <b>23</b>
                  <span>factsheet reconstructions. One- and three-year checks pass; four five-year figures keep PPA’s value.</span>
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
                  <span>fund-year monthly checks; one 2.46-point conflict is excluded.</span>
                </div>
              </div>
              <p>
                Four rebuilt five-year figures differ from PPA by more than 0.02 points. The table keeps PPA’s values, leaving the{' '}
                {fixed(fiveYear.prsMedian, 3)}% median and the {fiveYear.ahead}-of-{fiveYear.count} count unchanged.
              </p>
              <ReportTable
                title="Unresolved five-year differences, December 2025"
                note="Rebuilt values compound the manager’s 2021–2025 calendar returns; the difference is rebuilt minus PPA."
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
              <ReportTable
                title="Annualised returns, October 2026"
                note="The fund explorer flags all five differences. Both RHB funds reported the same cumulative returns as PPA."
              >
                <table className="audit-comparison">
                  <thead>
                    <tr>
                      <th scope="col">Fund</th>
                      <th scope="col">Period</th>
                      <th scope="col">PPA</th>
                      <th scope="col">Provider</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>AmPRS Growth D</td>
                      <td>5 years</td>
                      <td className="num">1.88%</td>
                      <td className="num">2.40%</td>
                    </tr>
                    <tr>
                      <td>AmPRS Moderate D</td>
                      <td>5 years</td>
                      <td className="num">1.76%</td>
                      <td className="num">2.25%</td>
                    </tr>
                    <tr>
                      <td>RHB Growth</td>
                      <td>3 years</td>
                      <td className="num">14.18%</td>
                      <td className="num">14.17%</td>
                    </tr>
                    <tr>
                      <td>RHB Moderate</td>
                      <td>3 years</td>
                      <td className="num">10.79%</td>
                      <td className="num">10.78%</td>
                    </tr>
                    <tr>
                      <td>Principal RetireEasy 2040 A</td>
                      <td>1 year</td>
                      <td className="num">6.89%</td>
                      <td className="num">6.92%</td>
                    </tr>
                  </tbody>
                </table>
              </ReportTable>
              <ReportTable
                title="Fee changes since January 2026"
                note="Kenanga reduced its fees on 1 May 2026. The fund explorer shows updated fees. The CSV also includes the January figures."
              >
                <table className="audit-comparison">
                  <thead>
                    <tr>
                      <th scope="col">Fund</th>
                      <th scope="col">Fee</th>
                      <th scope="col">Jan 2026</th>
                      <th scope="col">Updated</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>7 Kenanga funds</td>
                      <td>Management</td>
                      <td className="num">1.55%</td>
                      <td className="num">1.00%</td>
                    </tr>
                    <tr>
                      <td>
                        <a href="https://www.aia-prs.com.my/en/our-product/aia-prs/fees-charges.html">AIA PAM-Conservative</a>
                      </td>
                      <td>Management</td>
                      <td className="num">1.50%</td>
                      <td className="num">1.00%</td>
                    </tr>
                    <tr>
                      <td>
                        <a href="https://www.fundsupermart.com.my/fsmone/admin/buy/factsheet/factsheetMYRHBRS01.pdf">
                          RHB Retirement Series – Conservative
                        </a>
                      </td>
                      <td>Maximum sales charge</td>
                      <td className="num">1.00%</td>
                      <td className="num">0.50%</td>
                    </tr>
                  </tbody>
                </table>
              </ReportTable>
              <h3>Data notes</h3>
              <ul className="limits">
                <li>
                  <b>Missing values.</b> We leave unverified figures blank and don’t estimate missing monthly returns.
                </li>
                <li>
                  <b>PPA reports.</b> Both reports use Morningstar data, so comparing them only checks for copying errors.
                </li>
                <li>
                  <b>ASB and ASM.</b> The backtest assumes you qualified for the bonuses in each year.
                </li>
              </ul>
            </section>

            <section className="report-section" id="sources">
              <h2>Sources</h2>
              <p>
                The projection starts in 2026 with fixed annual chargeable income. It uses the announced 2027 resident tax bands for later
                years. By default, it assumes PRS relief continues beyond 2030. Select the confirmed-policy option to stop PRS relief after
                2030. <a href="https://www.ppa.my/joining-prs/prs-tax-relief/">PPA tax relief</a>
              </p>
              <div className="sources-grid">
                <div className="source-group">
                  <h3>Official and tax</h3>
                  <ul>
                    <li>
                      <strong>LHDN</strong>: <a href="https://www.hasil.gov.my/en/individu/kadar-cukai/">resident tax rates</a>,{' '}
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
                      <strong>PwC</strong>:{' '}
                      <a href="https://www.pwc.com/my/en/publications/mtb/personal-income-tax.html">YA 2026 personal tax table</a>
                    </li>
                    <li>
                      <strong>PPA</strong>: <a href="https://www.ppa.my/joining-prs/prs-tax-relief/">PRS tax relief</a>,{' '}
                      <a href="https://www.ppa.my/contributions">contributions</a>, <a href="https://www.ppa.my/withdrawals">withdrawals</a>
                      , <a href="https://www.ppa.my/about-prs/important-information/">fee schedule</a>
                    </li>
                    <li>
                      <strong>KWSP</strong>: <a href="https://www.kwsp.gov.my/en/member/overview/benefits">EPF relief</a>,{' '}
                      <a href="https://www.kwsp.gov.my/en/others/resource-centre/dividend">dividend history</a>
                    </li>
                  </ul>
                </div>
                <div className="source-group">
                  <h3>Fund performance and fees</h3>
                  <ul>
                    <li>
                      <strong>PPA and Morningstar</strong>:{' '}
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
                      <strong>BNM</strong>: <a href="https://data.bnm.gov.my/nsdp/interest-rates.html">fixed deposit rates</a>, the{' '}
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
                      <strong>VWRA</strong>: the{' '}
                      <a href="https://fund-docs.vanguard.com/FTSE_All-World_UCITS_ETF_USD_Accumulating_9679_INT_OFF_ETF_EN.pdf">
                        Vanguard factsheet
                      </a>{' '}
                      and <a href="https://fund-docs.vanguard.com/ie00bk5bqt80-en.pdf">KIID</a>.
                    </li>
                    <li>
                      <strong>CSPX</strong>: the{' '}
                      <a href="https://www.ishares.com/gls-download/literature/fact-sheet/cspx-ishares-core-s-p-500-ucits-etf-fund-fact-sheet-en-gb.pdf?siteEntryPassthrough=true&amp;switchLocale=y">
                        iShares factsheet
                      </a>{' '}
                      and an <a href="https://www.indmoney.com/learn/ucits/ucits-etfs-vs-us-listed-etfs">independent comparison</a>.
                    </li>
                    <li>
                      <strong>FSMOne</strong>:{' '}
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
                <div className="source-group">
                  <h3>Commentary</h3>
                  <ul>
                    <li>
                      <strong>The Wealth Meta</strong>:{' '}
                      <a href="https://thewealthmeta.com/one-step-closer-to-mastering-compound-interest/">
                        One step closer to mastering compound interest
                      </a>
                      . Argues that long-term compounding and fee drag outweigh PRS tax relief when compared with index funds.
                    </li>
                  </ul>
                </div>
              </div>
              <p className="source-contact">
                Results and method notes are on{' '}
                <a href="https://github.com/Light2Dark/prs-analysis" target="_blank" rel="noopener noreferrer">
                  GitHub
                </a>
                . Feel free to contact me at <a href="mailto:sham9871@gmail.com">sham9871@gmail.com</a>.
              </p>
            </section>
          </article>
        </div>
      </div>
    </>
  )
}

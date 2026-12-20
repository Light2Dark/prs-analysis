# PRS data quality review · 21 December 2026

## What changes the conclusion

For the same 16 surviving classes, December deposits of RM3,000 from 2012 through 2025 and listed charges, the median result changes when unused EPF relief is available. Positive values favour PRS. Both scenarios assume full PRS relief room and reinvestment of tax savings.

| Annual chargeable income | No incremental EPF relief | RM3,000 eligible EPF relief each year from 2023 |
| --- | ---: | ---: |
| RM60,000 | +RM578 | −RM461 |

These are medians of the two gap columns in [backtests.csv](../results/backtests.csv), rounded after aggregation. The EPF sensitivity assumes unused room shared with life insurance and family takaful. Eligibility and actual room matter. [KWSP member benefits](https://www.kwsp.gov.my/en/member/overview/benefits)

The research page shows both RM60,000 scenarios and identifies the zero-extra-EPF-relief assumption on its headline figure. Only Public Mutual and Principal appear in the earliest cohort. The cohort starts at December 2012 and requires 13 subsequent full years of growth. The first payment earns no 2012 return. It cannot establish outcomes for closed classes or investors choosing from the entire 2012 market. The listed charges are a scenario using reviewed charges throughout, without evidence that every investor paid them historically.

## Evidence and unresolved items

- [PPA and manager returns](ppa-review.md) covers the two reporting dates. Four five-year figures remain disputed. Across all 56 classes the reconstructed median is 1.96458% and three beat EPF, consistent with the published series at displayed precision. The individual differences still matter for fund selection.
- [Fee review](fees-review.md) distinguishes provider terms, unreachable links and incomplete evidence. A successful download alone does not establish that a charge applied to a particular class or date.
- [Tax and EPF review](tax-review.md) covers the dividend history, tax schedules and timing. The calculator assumes year-end saving reinvestment and defaults to assuming relief continues beyond 2030. The confirmed-policy option stops relief after 2030. [PPA](https://www.ppa.my/joining-prs/prs-tax-relief/) confirms relief through YA 2030. The historical model assumes April reinvestment, values the final claim at face value and uses whole-month EPF accrual.
- [Annual returns](../results/annual.csv) identify the method for each of 634 class-years. Treat 102 Principal NAV estimates and 11 linked or mixed observations as estimates. The remaining manager, chart and PPA observations retain their recorded attribution. This review did not re-download every historical distribution or factsheet. The [monthly reconciliation](../results/month_check.csv) excludes class 59 in 2021 because −3.126% compounded differs from −0.67% annual. The annual series remains in use.

## Market data

| Input | Source check |
| --- | --- |
| Historical MYR per USD | All 179 dates and values in [monthly.csv](../history/monthly.csv) match the final available monthly [BNM noon midpoint](https://storage.data.gov.my/finsector/exr/daily_1200.csv) from January 2012 through November 2026. |
| ETF conversion | All 18 buying, middle and selling quotes for six December dates match [BNM 17:00 data](https://storage.data.gov.my/finsector/exr/daily_1700.csv). The two FX conventions differ by design. December 2025 uses 4.057 at noon and 4.061 at 17:00. |
| Inflation | All 179 monthly observations match [DOSM overall CPI](https://storage.dosm.gov.my/cpi/cpi_2d.csv). Headline comparisons are nominal. |
| SSAC | All 179 USD growth points and 179 NAVs matched the [BlackRock chart](https://www.ishares.com/uk/individual/en/products/251850/ishares-msci-acwi) on their recorded dates within 0.000001. The simulated balance omits investor trading and FX costs. |
| VWRA | All five 2021–25 USD returns match the [Morningstar USD table](https://lt.morningstar.com/1c6qh1t6k9/etfreport/default.aspx?1=1&ClientFund=0&CurrencyId=USD&Id=0P0001I3EL&SecurityToken=0P0001I3EL%5D22%5D0%5DETEXG%24XLON&tab=1). [Vanguard](https://www.vanguard.co.uk/professional/product/etf/equity/9679/ftse-all-world-ucits-etf-usd-accumulating) displays a current 0.14% charge. |
| CSPX | All five USD returns match the [iShares share-class factsheet](https://www.ishares.com/gls-download/literature/fact-sheet/cspx-ishares-core-s-p-500-ucits-etf-fund-fact-sheet-en-gb.pdf?siteEntryPassthrough=true&switchLocale=y). The 0.07% TER is already reflected in fund performance. |
| Brokerage | [FSMOne Malaysia](https://www.fsmone.com.my/funds/research/article-details/327302/london-stock-exchange-lse-is-now-available-on-fsmone) supports 0.15% with a USD20 minimum for standard London USD orders. Stamp duty remains an estimate based on [another broker](https://www.moomoo.com/my/support/topic9_136?lang=en-us). FX spread, execution prices and other levies remain unverified. |
| Fixed deposits | [BNM's dashboard](https://data.bnm.gov.my/dashboards/lending-deposit-rates) confirms the 2.17% 12-month rate for October 2026. Holding it constant is a projection assumption. |

## Reproducibility

Run `npm run verify` for offline regression checks. [The cash-flow verifier](../history/verify.py) checks 27,840 unique scenario keys, inception eligibility, contribution totals, PRS and benchmark balances, tax savings, outstanding claims and both EPF comparisons. It independently compounds deposit vintages using the same underlying return and tax inputs. It does not independently price ASB or ASM, validate the source documents online or reconstruct actual investor statements.

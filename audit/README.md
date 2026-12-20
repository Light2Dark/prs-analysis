# Malaysia PRS source audit · December 2026

See the [source review and evidence limits](source-review.md) from 21 December 2026.

Run `npm run audit && npm test && npm run build` from the project root (or `npm run verify` for the full check). The first command regenerates `funds.csv` and `src/generated/funds.ts` from the numeric extracts. The final command embeds the bundled site and CSV in `PRS-calculator.html`.

## Scope

PPA IDs are category-report row numbers for these snapshots. They are not permanent fund identifiers. Blank means unavailable. Figures are nominal percentages. Dates are day/month/year. “One” is a one-year return. The longer periods have cumulative and annualised columns. Each class has equal weight in the median, with blanks excluded. Growth of RM1 over n years is the product of (1 + annual return / 100). Take the nth root and subtract one for the geometric annual return.

| Extract | Evidence |
|---|---|
| decCategory.csv | [December 2025 by category](https://www.ppa.my/wp-content/uploads/2026/01/All-PRS-Funds-by-category.pdf) |
| decProvider.csv | [December 2025 by provider](https://www.ppa.my/wp-content/uploads/2026/01/All-PRS-Funds.pdf) |
| octCategory.csv | [October 2026 by category](https://www.ppa.my/wp-content/uploads/2026/11/ALL-PRS-FUNDS-BY-CATEGORY.pdf) |
| octProvider.csv | [October 2026 by provider](https://www.ppa.my/wp-content/uploads/2026/11/ALL-PRS-FUNDS-BY-PROVIDER.pdf) |
| fees.csv | [January 2026 PPA](https://www.ppa.my/wp-content/uploads/2026/01/Fund-Fees-Table-2.pdf) plus per-row disclosure links |
| calendar.csv | 23 corresponding class factsheets with year-by-year returns and source links |
| EPF in audit.py | [KWSP conventional dividends, 2019–25](https://www.kwsp.gov.my/en/others/resource-centre/dividend) |

The source extracts were transcribed from indexed reports. Some old PPA URLs return error pages. The CSV files preserve the numeric evidence for review. Issuers may replace factsheets in place. No live retrieval or freshness check runs at build time.

## Reconciliation

* Match by name and inception date with two aliases, AHAM Aiman/Aiiman and RHB Islamic Balance/Balanced. Remove the extra empty separator in the December provider extraction for Aiiman Moderate and Growth. The October provider classification resolves i-Allocator as Shariah, consistent with its [mandate](https://www.ppa.my/funds/rhb-retirement-series-i-allocator-fund/).
* 445 December and 449 October populated return fields match between the layouts. The 212 other cells are missing in both. They share Morningstar as a source. A 0.03 percentage point tolerance checks annualisation from rounded cumulative figures.
* For 23 entries the calendar check compares the one-, three- and five-year results at December 2025 with 0.02 percentage point tolerance for rounding. All one- and three-year results pass. Four five-year differences exceed tolerance. IDs 3, 16, 52 and 62 retain PPA figures for consistency. Replacing all four with the independently compounded values preserves the 1.965% median and 3 of 56 above conventional EPF. The other 33 five-year entries have no separate calendar reconstruction. This sample was based on availability and is not random.
* The October and December reports are distinct snapshots. For October, spot comparisons include AmPRS Growth D and Moderate D discrepancies, and Principal RetireEasy 2040 A. RHB Growth and Moderate disclose three-year annualisations of 14.17% and 10.78%, each 0.01 point below PPA despite matching cumulative figures. No cause was assumed. No historical series was adjusted using today's management fee.
* Reviewed sales charges are published figures, often ceilings. Actual distributor charges may be lower. Fee evidence includes 63 provider-hosted records, 11 externally hosted fund factsheets, four indexed Hong Leong excerpts and one PPA-only row (63). RHB Conservative was also checked against the [April factsheet](https://www.kenanga.com.my/wp-content/uploads/kenwealth/RRSC%20FFS.pdf). Different effective dates and product classes limit comparability. Consult the indicated disclosure for specific transaction costs, trustee fees or other charges.
* The website's Research section lists tax, PPA and benchmark evidence. The test suite checks 2026 and 2027 band boundaries, rebate, contribution timing, matching-period projections, fee revisions and the break-even solution. The future extension of 2027 rates is an assumption. No projection predicts investment returns.

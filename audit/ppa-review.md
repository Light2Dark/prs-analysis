# PPA return-source review

Direct requests to the four PPA PDF URLs returned HTTP 404. Search-indexed copies of the PPA tables supplied the source rows for the comparisons below. Both provider layouts cover all 79 classes. Category-layout coverage is partial. Morningstar is the common source for the two PPA layouts.

| PPA snapshot and layout | Class rows compared | Populated return fields matched | Blank return fields matched |
|---|---:|---:|---:|
| [December 2025 by provider](https://www.ppa.my/wp-content/uploads/2026/01/All-PRS-Funds.pdf#page=1) | 79/79 | 445 | 108 |
| [October 2026 by provider](https://www.ppa.my/wp-content/uploads/2026/11/ALL-PRS-FUNDS-BY-PROVIDER.pdf#page=1) | 79/79 | 449 | 104 |
| [December 2025 by category](https://www.ppa.my/wp-content/uploads/2026/01/All-PRS-Funds-by-category.pdf#page=1) | 26/79 | 134 | 48 |
| [October 2026 by category](https://www.ppa.my/wp-content/uploads/2026/11/ALL-PRS-FUNDS-BY-CATEGORY.pdf#page=1) | 25/79 | 117 | 58 |

A script parsed the indexed HTML table excerpts and Markdown table rows separately from the checked-in CSVs. It combined multiple December search excerpts and deduplicated by class. Provider joins used inception date and a normalised name, accounting for Aiman/Aiiman and Islamic Balance/Balanced. Provider classifications matched after normalising punctuation and case. The December Aiiman Moderate and Growth rows had an extra empty separator after the three-year annualised value in the indexed HTML. The script removed that separator. Category rows matched on ID, name and inception date. Numeric comparisons used exact equality after parsing percentages as numbers. Blank source cells and em dashes were compared to empty CSV fields. All seven extracted fields were compared for each covered row. Since-inception returns were outside the scope of the extracts.

The category counts include only structured rows compared by script. The December IDs were 4, 20–26, 42–49 and 70–79. The October IDs were 21–28 and 38–54. Additional flattened search excerpts were visible and excluded from those counts because they omit the positions of blank cells. The corresponding provider rows cover the return data for all omitted category IDs through the repository's existing cross-layout reconciliation. The October provider source classifies RHB i-Allocator as Non-Core Shariah, consistent with the [PPA fund profile](https://www.ppa.my/funds/rhb-retirement-series-i-allocator-fund/).

## December 2025 five-year differences

Indexed issuer factsheets confirm the five calendar-year values in all four disputed rows of `calendar.csv`. Compounding each class's 2021–2025 calendar-year returns gives the values below. Both PPA results and issuer-based calculations use the 31 December 2025 end date. All figures are percentages.

| Class and issuer factsheet | PPA cumulative | PPA annualised | Issuer-derived cumulative | Issuer-derived annualised | Calendar 2021 reported | Calendar 2021 implied by PPA |
|---|---:|---:|---:|---:|---:|---:|
| 3 [AmPRS Growth D](https://www.aminvest.com/docs/aminvestlibraries/funds-docs/offerings/amprs---growth-fund/monthly-fund-factsheet---class-d.pdf?Status=Master#page=1) | −2.99 | −0.60 | −1.18 | −0.24 | −4.22 | −5.98 |
| 16 [AmPRS Moderate D](https://www.aminvest.com/docs/aminvestlibraries/funds-docs/offerings/amprs---moderate-fund/monthly-fund-factsheet---class-d.pdf?Status=Master#page=1) | −0.96 | −0.19 | 0.93 | 0.18 | −4.31 | −6.10 |
| 52 [AmPRS Tactical Bond D](https://www.aminvest.com/docs/aminvestlibraries/funds-docs/offerings/amprs---tactical-bond/monthly-fund-factsheet---class-d.pdf?Status=Master#page=1) | −9.57 | −1.99 | −8.09 | −1.67 | −1.14 | −2.73 |
| 62 [Manulife PRS Asia-Pacific REIT C](https://www.manulifeim.com.my/content/dam/wam/my/en/funds/factsheet/PRFC-factsheet.pdf#page=1) | 1.53 | 0.30 | −8.01 | −1.66 | 4.74 | 15.60 |

The last column holds the issuer's 2022–2025 returns fixed and solves for the 2021 return needed to reproduce the PPA five-year cumulative figure. The implied values quantify the discrepancy under that assumption. The annualised differences range from 0.32 to 1.96 percentage points in absolute value, beyond the 0.02-point rounding tolerance. The available evidence cannot establish which year, NAV convention or other calculation input produced the difference. Issuers can replace the linked monthly factsheets in place. Their current trailing five-year figures can use a different end date. The repository retains the PPA results for these four classes. The other 33 populated December five-year results outside the 23-class calendar sample lack issuer calendar reconstructions in this audit.

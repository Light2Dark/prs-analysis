# PRS fee register · December 2026 review

Open funds.csv for 79 PPA reporting entries and shared.csv for PPA and distributor charges. Each row links to its evidence. IDs match the project’s funds.csv. Blank means unverified. Nil means the disclosure explicitly says no charge. N/A preserves the source wording. Do not infer a waiver or zero from a blank.

Sales figures are published rates or ceilings. The actual quote depends on the channel, class and date. The provider transfer column concerns transfers to another PRS provider. PPA’s separate waiver does not waive a provider charge. Tax penalties are outside this register.

Annual management and trustee rates are percentages of NAV. Trustee minimums and maximums are ringgit amounts for the whole fund. They are not personal deductions. A stated rate is the figure found in the linked material, not a guarantee that all custody or tax costs are included.

TER and MER are the latest observed expense ratios in the local sample. Their dates and definitions differ. They may cover several classes and may omit underlying fund expenses. Do not add them to management fees or deduct them again from reported net returns. See history/expenses.csv and history/rhb_expenses.csv for earlier observations.

The review uses disclosures from different dates, including archived factsheets. Some links roll forward. The source column covers fee terms, while expense_source covers the dated ratio. See audit/fees.csv for the original January sales and management values. Rebuild from the project root with python3 fees/build.py. Add new terms only to the IDs supported by each source. No calculator inputs are overwritten.

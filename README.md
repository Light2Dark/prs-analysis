<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.png">
    <img src="assets/logo-light.png" alt="PRS Analysis" width="360">
  </picture>
</p>

<p align="center">Compare Malaysian Private Retirement Scheme (PRS) against EPF, fixed deposits and ETFs, with a fund explorer and historical backtests.</p>

<p align="center"><a href="https://light2dark.github.io/prs-analysis/">Try it live</a></p>

<p align="center">
  <a href="https://github.com/Light2Dark/prs-analysis/actions/workflows/verify.yml"><img src="https://github.com/Light2Dark/prs-analysis/actions/workflows/verify.yml/badge.svg" alt="Verify"></a>
  <img src="https://img.shields.io/badge/node-24%2B-14202e" alt="Node 24+">
  <img src="https://img.shields.io/badge/python-3-14202e" alt="Python 3">
</p>

![Calculator preview](assets/screenshot.png)

## Run

Requires Node.js 24+ and Python 3.

```bash
npm install
npm run build
```

Open `PRS-calculator.html`. Scripts, styles, fonts, provider marks and `funds.csv` are inlined, so local copies make no network requests. Pushes to `main` verify and deploy the built file to [GitHub Pages](https://light2dark.github.io/prs-analysis/) via `.github/workflows/deploy.yml`.

The deployed HTTPS site can send anonymous, cookieless [GoatCounter](https://www.goatcounter.com/) analytics when `GOATCOUNTER_COUNT_URL` in `src/analytics.ts` is set. It records section views plus `calculate`, `fund-selected-*` and `benchmark-selected-*` events, with no cookies or personal data.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run verify` | Format check, lint, typecheck, tests and generated-file check (runs in CI) |
| `npm run check` | Format check, lint, typecheck and tests |
| `npm run test` | Data, tax, cash-flow, fee and break-even checks |
| `npm run build` | Regenerate fee data and `PRS-calculator.html` |
| `npm run audit` | Rebuild `funds.csv` and `src/generated/funds.ts` from `audit/` |
| `npm run fees` | Rebuild the fee register at `fees/funds.csv` |
| `npm run history` | Re-run historical backtests into `results/` |

Other scripts are listed in `package.json`. Live history acquisition needs `requests`, `beautifulsoup4` and `PyMuPDF`; see [history/README.md](history/README.md).

## Data

- `audit.py` reconciles the PPA extracts in `audit/`.
- `fees/build.py` combines reviewed charges with dated disclosures in `fees/`.
- `build.py` checks the fee register against `funds.csv`, generates `src/generated/fee-data.ts`, and bundles the app into `PRS-calculator.html`.
- `src/columns.ts` is the column schema for `funds.csv` and `src/generated/funds.ts`.

Blank means unverified. Never treat a blank as zero. Do not hand-edit generated files (`funds.csv`, `src/generated/*.ts`, `PRS-calculator.html`).

Methodology: [audit](audit/README.md), [fees](fees/README.md), [history](history/README.md).

## License

[MIT](LICENSE). Provider marks in `assets/providers/` belong to their respective owners, and bundled fonts are under the OFL.

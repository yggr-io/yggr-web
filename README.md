# yggr-web

The public website for [YGGR](https://yggr.io): the landing page now, a blog later.

Plain static files, no build step. GitHub Pages serves `src/` on every push to `main`.

| Path | What |
|---|---|
| `src/` | The site: `index.html`, `dashboard.html`, `styles.css`, `script.js`, `uploads/` |
| `ci/check-landing.mjs` | CI gate: dead in-page anchors and the CTAs that must exist |
| `.github/workflows/deploy.yml` | Deploys `src/` to GitHub Pages, then posts to Zulip `#dev > deploys` |
| `scripts/zulip-notify-deploy.sh` | The Zulip deploy notice (reads the `ZULIP_*` repo secrets) |

## Working on it

1. Branch from `main`, change files under `src/`.
2. Check locally: open `src/index.html` in a browser, then run
   `node --check src/script.js && node ci/check-landing.mjs`.
3. Open a pull request. CI must be green and someone from `core` approves before merge.

The landing links into the customer portal at `app.yggr.io`; `ci/check-landing.mjs` fails
if those CTAs disappear, so update it together with any change to them.

History: moved out of `yggr-compute/landing` on 2026-11-30 with its commit history.

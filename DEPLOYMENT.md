# Deployment Guide

The [production terminal](https://egg-terminal.vercel.app/dashboard) is built by Vercel from `shivansh2310/Egg_Terminal` on `main`, with `frontend/` as its project root. The [API](https://necc-egg-price-api.onrender.com/health) is deployed separately by Render from `shivansh2310/NECC-EGG_Price-RESTAPI`. Keep the existing Git integrations when releasing updates.

The terminal consists of three independently deployed services plus a CI/CD pipeline:

| Service | Host | Purpose |
|---|---|---|
| NECC Egg Price API | Render (free) | Data scraping, storage, analytics API |
| Streamlit Terminal | Streamlit Community Cloud (free) | Python-based analytics UI |
| React Terminal | Vercel (free) | Next.js-based analytics UI |
| Daily Data Refresh | GitHub Actions (free) | Automated scraping cron at 08:30 IST |

All four components are free to run.

---

## 1. Publish a paired release

1. Run `make verify` from the terminal root. Review the changes in both repositories, including the validated CSV. Keep secrets outside Git.
2. Commit the API changes. Check for automatic CSV updates on the remote before publishing. Preserve any newer observations if the daily job ran during development.
3. Publish the verified API commit to its main branch. Wait for **API checks** and the matching Render deployment. Check the serving version, last observation date and coverage.

```bash
egg_api/.venv/bin/python egg_api/monitor.py --url https://necc-egg-price-api.onrender.com
git -C egg_api rev-parse HEAD > api-revision.txt
```

4. Include the updated API revision in the terminal release. GitHub Actions clones that revision, checks both Python suites and the analytics mirror, builds the UI, and runs browser and local concurrency tests. Publish the verified terminal commit to its main branch.
5. Check the matching Vercel deployment. Confirm the production dashboard loads its API data, the price date and coverage match the live API, and search and navigation work on mobile. Tag both verified revisions with the same release number.

### Rollback

Record the GitHub deployment IDs and source commits before each rollout. Restore the previous Vercel deployment first. Check it against the current API before reverting the API. The V2 API keeps the legacy unfiltered snapshot compatible. If the API also needs rollback, use the previous successful Render deployment and preserve any newer CSV observations. Verify the public dashboard and health route again. Reconcile the fix with Git before the next automated deployment.

The baselines before V2 were terminal commit `45b2929` (Vercel deployment record `5437074659`) and API commit `5421042` (Render deployment record `8754123721`). For a fresh hosting account, the sections below describe the original setup.

---

## 2. Deploy the API on Render

1. Sign in at <https://dashboard.render.com> using GitHub.
2. Choose **New > Blueprint** and select the `NECC-EGG_Price-RESTAPI` repository.
3. Render detects `render.yaml` at the repository root. Approve the free web service.
4. Wait for `/health` to report `status: ok`.
5. Copy the service URL, e.g. `https://necc-egg-price-api.onrender.com`.

**Notes:**
- The free Render service sleeps after inactivity. First request after sleep takes ~1 minute.
- The CSV committed to Git is the durable deployment snapshot.
- The API includes a built-in scheduler (09:00 IST daily) that runs while the instance is awake.
- For persistent daily updates, use the GitHub Actions workflow (see Section 5).

---

## 3. Deploy the Streamlit Terminal

1. Sign in at <https://share.streamlit.io> using GitHub.
2. Choose **Create app** and select the terminal repository and branch.
3. Set the entrypoint to `app.py`.
4. Open **Advanced settings** and use Python 3.12.
5. In **Secrets**, add the Render API URL:

```toml
EGG_API_URL = "https://necc-egg-price-api.onrender.com"
```

6. Deploy. The application receives a shareable `streamlit.app` URL.

---

## 4. Deploy the React Terminal on Vercel

1. Sign in at <https://vercel.com> using GitHub.
2. Click **Add New > Project** and import the terminal repository.
3. Vercel auto-detects Next.js. Configure the root directory as `frontend`:
   - **Framework Preset:** Next.js
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `.next`
4. In **Environment Variables**, add:

| Key | Value |
|---|---|
| `NEXT_PUBLIC_API_URL` | `https://necc-egg-price-api.onrender.com` |

5. Click **Deploy**. Vercel assigns a `.vercel.app` URL.

**Notes:**
- Vercel's free tier includes 100 GB bandwidth/month and serverless function invocations.
- The React frontend is a static site that calls the Render API at runtime.
- No Python runtime is needed on Vercel — all analytics run server-side on Render.

---

## 5. Daily Data Refresh (GitHub Actions)

The API repository includes a GitHub Actions workflow that runs automatically:

- **Schedule:** Daily at 08:30 IST (03:00 UTC)
- **Manual trigger:** Available via the Actions tab ("Run workflow")
- **What it does:**
  1. Checks out the `egg_api` repository
  2. Installs Python dependencies
  3. Runs `scraper.py` to fetch latest NECC data
  4. Commits the updated `necc_egg_prices_daily.csv`
  5. Pushes to GitHub, triggering a Render auto-deploy

The API repository runs **Price freshness** twice daily using `monitor.py`. The public Actions variable `EGG_API_URL` enables deployed API checks. A stale CSV, failed backend refresh or inconsistent dashboard fails the check. Enable GitHub Actions failure notifications for the maintainers who need to receive alerts. A skipped or delayed run is visible in the Actions history.

**Verify:** Go to the Actions tab in the `egg_api` repository to see workflow runs.

---

## 6. Updating Data Manually

If you need to refresh data outside the daily schedule:

### Option A: Local scrape + commit

```bash
cd egg_api
.venv/bin/python scraper.py --output necc_egg_prices_daily.csv
git add necc_egg_prices_daily.csv
git commit -m "Refresh NECC price data"
git push
```

After redeployment, use the reload button in Next.js to request the new snapshot. Streamlit caches each response for 15 minutes.

### Option B: Trigger the admin endpoint

Set `REFRESH_TOKEN` as a private API environment variable to enable manual refresh. Set the same token and the service URL in your shell. Keep the token off the frontend.

```bash
curl -X POST -H "Authorization: Bearer ${REFRESH_TOKEN}" "${EGG_API_URL}/admin/refresh"
```

The API refreshes the last published month, its predecessor and newer reports. A failed scrape keeps the previous snapshot. The refresh lock applies to one process. Use Option A for a durable update, since a restart can discard local files on Render.

---

## Environment Variables Summary

| Service | Variable | Value |
|---|---|---|
| Streamlit | `EGG_API_URL` | Render API URL |
| React (Vercel) | `NEXT_PUBLIC_API_URL` | Render API URL |
| API (Render) | `REFRESH_TOKEN` | Optional private bearer token for manual refresh |
| API (Render) | `REFRESH_TIME` | `09:00` IST (set to an empty string to disable) |

---

## Architecture Overview

```
GitHub Actions (daily 08:30 IST)
    │
    ▼ runs scraper, commits CSV
    │
egg_api/ (GitHub) ──auto-deploy──► Render (FastAPI)
    │                                   │
    │                                   │ /prices, /analytics/*
    │                                   │
    ├──► Streamlit Cloud ◄──────────────┘
    │
    └──► Vercel (Next.js) ◄─────────────┘
```

All data flows through the API. Neither frontend reads CSV files directly.

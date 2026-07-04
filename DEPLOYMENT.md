# Free deployment guide

The terminal has two independently deployed services:

1. The FastAPI price service runs on Render.
2. The Streamlit terminal runs on Streamlit Community Cloud.

This arrangement keeps the application's API-only data boundary intact.

## 1. Prepare GitHub

The API already has its own Git repository and remote. Commit its deployment
files and data snapshot from `egg_api/`:

```bash
cd egg_api
git add .gitignore api.py render.yaml necc_egg_prices_daily.csv
git status
git commit -m "Prepare NECC API for Render"
git push
```

The file `necc_egg_prices_daily.csv` must appear in `git status` on the
commit. It is approximately 14 MB, below GitHub's normal single-file
limit. Never commit `.streamlit/secrets.toml` or `.env` files.

Create a second GitHub repository for the terminal. From the project root, add
the frontend files (the root `.gitignore` excludes the nested API repository):

```bash
git init
git add README.md DEPLOYMENT.md requirements.txt pytest.ini app.py \
  analytics services pages tests .streamlit .gitignore
git commit -m "Build Indian Egg Market Terminal"
git branch -M main
git remote add origin https://github.com/YOUR_USER/egg-terminal.git
git push -u origin main
```

## 2. Deploy the API on Render

1. Sign in at <https://dashboard.render.com> using GitHub.
2. Choose **New > Blueprint** and select `NECC-EGG_Price-RESTAPI`.
3. Render detects `render.yaml` at that repository's root. Approve the free web service.
4. Wait for `/health` to report `status: ok`.
5. Copy the service URL, such as
   `https://necc-egg-price-api.onrender.com`.

The free Render service sleeps after inactivity. Its first request after sleep
can take about one minute. The CSV included in the Git repository is the durable
deployment snapshot; scraper changes made on a free instance will not persist.

## 3. Deploy the terminal on Streamlit Community Cloud

1. Sign in at <https://share.streamlit.io> using GitHub.
2. Choose **Create app** and select the new terminal repository and branch.
3. Set the entrypoint to `app.py`.
4. Open **Advanced settings** and use Python 3.12.
5. In **Secrets**, add the Render URL:

```toml
EGG_API_URL = "https://necc-egg-price-api.onrender.com"
```

6. Deploy. The application receives a shareable `streamlit.app` URL.

## Updating data

Run the scraper locally, verify the API, and commit only the consolidated CSV:

```bash
cd egg_api
.venv/bin/python scraper.py --output necc_egg_prices_daily.csv
git add necc_egg_prices_daily.csv
git commit -m "Refresh NECC price data"
git push
```

Render redeploys the API automatically. The terminal's 15-minute cache will
then refresh without a separate deployment.

## Why not Vercel for the terminal?

Vercel can run FastAPI, but Streamlit is a stateful Python application that uses
long-lived sessions and is best deployed on Streamlit Community Cloud. If you
later replace the Streamlit interface with Next.js, Vercel becomes a natural
frontend host.

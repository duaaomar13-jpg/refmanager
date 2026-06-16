# Deploy to Railway — Step by Step

## 1. Create a GitHub repository

1. Go to github.com → New repository → name it `refmanager` → Create
2. Open a terminal in this folder and run:

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/refmanager.git
git push -u origin main
```

## 2. Deploy on Railway

1. Go to **railway.app** → Sign up/login (free with GitHub)
2. Click **New Project** → **Deploy from GitHub repo** → select `refmanager`
3. Railway will detect it and start building

## 3. Add PostgreSQL database

1. In your Railway project, click **+ New** → **Database** → **Add PostgreSQL**
2. Click on the Postgres service → **Variables** tab → copy `DATABASE_URL`
3. Click on your **web service** → **Variables** tab → add:
   - `DATABASE_URL` = (paste the value you copied)
   - `NODE_ENV` = `production`

## 4. Get your URL

- Click your web service → **Settings** → **Networking** → **Generate Domain**
- Your app will be live at something like `refmanager-production.up.railway.app`

## 5. Access from any device

Open that URL in any browser on any device — laptop, iPad, phone. All your data lives in the Railway PostgreSQL database permanently.

## Notes

- Railway free tier gives $5/month of credit — enough for a small personal app
- PDFs are stored in the PostgreSQL database (up to 1 GB on free tier)
- The database persists forever — you won't lose data between deploys

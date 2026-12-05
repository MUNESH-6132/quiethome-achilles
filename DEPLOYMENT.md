# Deployment

Release 1 (BetaAchilles). Local preparation is complete; the steps below are run by you.

## 1. Commit and push to GitHub

The branch is already named `main`. From the repository root:

```bash
git add .
git commit -m "feat: Release 1 (BetaAchilles) - Production Ready"
git remote add origin https://github.com/<your-github-user>/<your-repo>.git
git push -u origin main
```

If `origin` already exists, replace the `git remote add` line with:

```bash
git remote set-url origin https://github.com/<your-github-user>/<your-repo>.git
```

Never commit `.env` files. Only `.env.example` belongs in the repository.

## 2. Deploy on Vercel

1. Sign in to Vercel and choose **Add New > Project**.
2. Import the GitHub repository you just pushed.
3. Keep the detected framework preset **Vite**. Confirm:
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. Add these Environment Variables for Production (and Preview):
   - `VITE_SUPABASE_URL` = `https://<your-project-ref>.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = `<your-supabase-anon-key>`
5. Deploy. Copy the production URL, for example `https://<your-project>.vercel.app`.

`vercel.json` rewrites every route to `/index.html`, so refreshing `/books`, `/movies`,
`/journal`, or `/todo` serves the SPA instead of returning a 404.

## 3. Update Supabase Authentication URLs

1. Open the Supabase dashboard for the production project.
2. Go to **Authentication > URL Configuration**.
3. Set **Site URL** to the Vercel production URL:
   `https://<your-project>.vercel.app`
4. Add these **Redirect URLs**:
   - `https://<your-project>.vercel.app/**`
   - `http://localhost:5173/**`
5. Save the configuration.

## 4. Post-deploy checks

- Open the production URL and refresh `/books` directly.
- Sign in with email and with Google.
- Confirm `/manifest.webmanifest` loads and the service worker registers.
- Optional: add the custom Achilles domain in the Vercel project settings.

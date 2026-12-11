# Deploying the web app

Firebase Hosting on the free Spark plan (no Blaze needed: the app is a static site with no server). GitHub Actions builds and deploys it.

## One-off setup (about 10 minutes)

1. **Firebase project:** the existing `plantkeeper-67879` (set in `.firebaserc` and `.github/workflows/deploy.yml`). Spark plan.
2. **Turn on Hosting.** In the project: Build → Hosting → Get started. You can skip the CLI steps it shows.
3. **Make a deploy key.** Project settings → Service accounts → Generate new private key. A JSON file downloads. It is a secret: don't commit it or paste it into chat.
4. **Give it to GitHub.** github.com/Zepira/plantkeeper-au → Settings → Secrets and variables → Actions → New repository secret. Name: `FIREBASE_SERVICE_ACCOUNT`; value: the whole contents of the JSON file. Then delete the downloaded file.
5. **Deploy.** Actions → Deploy → Run workflow (or push to `main`). The site goes live at `https://plantkeeper-67879.web.app` (and `.firebaseapp.com`). For a nicer address, add a custom domain or a second site (Hosting → Add another site) and set `site` in `firebase.json`.

After that, every push to `main` deploys, and every pull request gets its own preview link.

## Deploying by hand instead

```
npm run build:web
npx firebase-tools login
npx firebase-tools deploy --only hosting
```

## Custom domain (later)

Hosting → Add custom domain, e.g. `plantkeeper.zepiralabs.com`; add the DNS records it shows at your DNS host.

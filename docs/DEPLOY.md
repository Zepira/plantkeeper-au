# Deploying the web app

Firebase Hosting on the free Spark plan (no Blaze needed: the app is a static site with no server). GitHub Actions builds and deploys it.

## One-off setup (about 10 minutes)

1. **Create the Firebase project.** console.firebase.google.com → Add project → name it `plantkeeper-au`. If that ID is taken, use the one Firebase offers and change it in `.firebaserc` and `.github/workflows/deploy.yml`. Google Analytics: off (studio rule: no analytics).
2. **Turn on Hosting.** In the project: Build → Hosting → Get started. You can skip the CLI steps it shows.
3. **Make a deploy key.** Project settings → Service accounts → Generate new private key. A JSON file downloads. It is a secret: don't commit it or paste it into chat.
4. **Give it to GitHub.** github.com/Zepira/plantkeeper-au → Settings → Secrets and variables → Actions → New repository secret. Name: `FIREBASE_SERVICE_ACCOUNT`; value: the whole contents of the JSON file. Then delete the downloaded file.
5. **Deploy.** Actions → Deploy → Run workflow (or push to `main`). The site goes live at `https://plantkeeper-au.web.app`.

After that, every push to `main` deploys, and every pull request gets its own preview link.

## Deploying by hand instead

```
npm run build:web
npx firebase-tools login
npx firebase-tools deploy --only hosting
```

## Custom domain (later)

Hosting → Add custom domain, e.g. `plantkeeper.zepiralabs.com`; add the DNS records it shows at your DNS host.

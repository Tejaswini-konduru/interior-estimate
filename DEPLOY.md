# Publishing the app and installing it on iPhone

The iPhone needs an **https link** to install the app to the Home Screen and to use it offline. The built app is just static files, so any free static host works. Pick one.

First build the files (skip if you were given the ready-made `dist` folder):

```
npm install
npm run build
```

## Option A: Netlify (quickest, but no automatic updates)

1. Go to https://app.netlify.com/drop and sign in (free).
2. Drag the **dist** folder onto the page.
3. Netlify gives you a link such as `https://something.netlify.app`. Rename it under Site settings > Change site name.
4. To update later: Deploys > drag the new `dist` folder again.

## Option B: Cloudflare Pages

1. Cloudflare dashboard > Workers & Pages > Create > Pages > Upload assets.
2. Upload the **dist** folder, deploy, and note the `https://....pages.dev` link.

## Option C: GitHub Pages (recommended setup; updates publish themselves)

The project already contains the publishing workflow (`.github/workflows/deploy.yml`). Once set up, every time you upload a change to GitHub the app is tested, built and published automatically.

**One-time setup**

1. Create a free account at https://github.com if you do not have one.
2. Click **New repository**. Name it `janvi-estimate`. Choose **Public** (GitHub Pages on a free account needs a public repository; the repository holds only the app code, never your customers' estimates, which stay on your device). Do not add a README. Click Create.
3. On your Mac, unzip `janvi-estimate-final.zip` and open Terminal in the `janvi-estimate` folder. Run these lines, replacing `YOUR-USERNAME`:

```
git init -b main
git add .
git commit -m "Janvi estimate app"
git remote add origin https://github.com/YOUR-USERNAME/janvi-estimate.git
git push -u origin main
```

   (GitHub asks you to sign in the first time. If it asks for a password, use a Personal Access Token from GitHub > Settings > Developer settings, or install GitHub Desktop and publish the folder from there.)
4. In the repository on GitHub: **Settings > Pages > Build and deployment > Source: GitHub Actions**.
5. Open the **Actions** tab. The "Deploy to GitHub Pages" run takes about 2 minutes. If it did not start, click it and choose Re-run, or push again.
6. Your app is at `https://YOUR-USERNAME.github.io/janvi-estimate/`. Open it, and follow "Install on iPhone" below.

**Updating later:** change the files, then `git add . && git commit -m "update" && git push`. The app republishes itself, and installed copies update the next time they are opened with internet.

## Install on iPhone

1. Open the link in **Safari** (not Chrome or another browser).
2. Tap the Share button, then **Add to Home Screen**, then Add.
3. Open it from the Home Screen icon. Open it once with internet so it can store itself, then it also works offline.

## Install on Android or laptop (Chrome / Edge)

Open the link and tap **Install app** on the Home screen, or use the install icon in the address bar.

## Updating

When you upload a new `dist`, the installed app updates itself the next time it is opened with internet. Saved estimates are not touched.

## Backups

Estimates are stored on each device only. On the Summary screen use **Export .janvi file**, and keep the files in iCloud Drive, Google Drive or WhatsApp. **Open existing > Files and iCloud** imports them again, on the same or another device.

# linkpage

Russ's start page: a WeatherStar weather desk, live radar and SPC outlook, NWS alerts, and the sites I use most. Built with [Astro](https://astro.build) and deployed to Hostrocket over FTP by GitHub Actions.

## Editing links

All links live in **`src/data/links.json`**. The easiest way to change them:

1. Click **✎ Edit links** at the bottom of the page (or open the file on github.com and click the pencil).
2. Make the change and click **Commit changes**.
3. About a minute later the live page updates on its own.

Each section looks like this:

```json
{
  "title": "Weather Command",
  "links": [
    { "name": "Wunderground - LNK", "url": "https://www.wunderground.com/forecast/KLNK" }
  ]
}
```

Before every deploy, the build checks this file. If there's a typo (a missing comma, a broken URL), the deploy stops with a plain-English message in the **Actions** tab, and the live page stays as it was.

## Other settings

`src/config.ts` holds your name, location, time zone, and radar station.

## One-time setup: connecting GitHub to Hostrocket

In the repo, go to **Settings > Secrets and variables > Actions**.

**Secrets** tab (these stay hidden):

| Name | What to put |
| --- | --- |
| `FTP_SERVER` | Your FTP host, e.g. `ftp.yourdomain.com` or the server name Hostrocket gives you |
| `FTP_USERNAME` | FTP user name |
| `FTP_PASSWORD` | FTP password |

**Variables** tab (optional):

| Name | When you need it |
| --- | --- |
| `FTP_SERVER_DIR` | The folder to upload into, ending in `/`, e.g. `public_html/links/`. Without it, files go to the FTP account's starting folder. |
| `BASE_PATH` | If the page lives in a subfolder of the site, e.g. `/links/`. Leave unset if it's at the site root. |
| `FTP_PROTOCOL` | Defaults to `ftps` (encrypted). Set to `ftp` only if the upload fails with a certificate error. |
| `FTP_PORT` | Defaults to `21`. |
| `SITE_URL` | The page's full address, e.g. `https://yourdomain.com/links/`. Turns on the after-deploy check. |

Tip: in DirectAdmin, make a separate FTP account that can only reach this page's folder, and use that here.

Then open the **Actions** tab, pick **Deploy to Hostrocket**, and click **Run workflow**.

## Testing a deploy

1. **Dry run:** Actions → Deploy to Hostrocket → Run workflow → tick **Dry run** → Run. It builds the site, signs in to Hostrocket, and lists every file it *would* upload, without changing anything.
2. **Test folder:** point `FTP_SERVER_DIR` (and `BASE_PATH`, if needed) at a throwaway folder such as `public_html/linkpage-test/`, run the workflow for real, and open that folder's address in a browser. When it looks right, change the variables to the real folder and run it again.
3. **Automatic check:** add a `SITE_URL` variable with the page's full address. After each upload, the workflow loads the live page, confirms it's the new one, counts the links, and checks for all six security headers.

## Working on it locally

```sh
npm install
npm run dev      # preview at http://localhost:4321
npm run build    # output goes to dist/
```

## Security headers

`public/.htaccess` sets HSTS, a strict Content-Security-Policy, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, and Permissions-Policy. All scripts and styles are separate files (nothing inline), so the policy can stay strict. If you add a new outside service (an image, an embed, an API), add its address to the matching part of the Content-Security-Policy line.

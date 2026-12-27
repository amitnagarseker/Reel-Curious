# Reel Curious

A documentary portal for teens (13 to 16). Double-click `Start portal.cmd`, then use http://localhost:8080/.
Keep its window open while the portal is in use.

| To change | Edit |
| --- | --- |
| Hand-picked documentaries | `config/picks.json` |
| Trusted channels and their subject | `config/channels.json` (`only` keeps just the titles that match it) |
| Blocked words, or one blocked video | `config/filter.json` (put the video id in `blockedVideos`) |
| Trending topics | the `topics` lists at the top of `public/app.js` |

After an edit to `config`, run `refresh.ps1`. The portal also refreshes itself every 6 hours while it runs.

## Put it online with GitHub Pages (free)

1. In `public/privacy.html`, replace `ADD YOUR CONTACT` with an address where people can report a video. Everyone can
   see it, so use one made for this site. Publishing stops with an error until this is done.
2. Sign in at github.com and create a **public** repository, for example `reel-curious`. Leave "Add a README" off.
3. On the new repository's page choose **uploading an existing file** and drag in everything inside this folder,
   including the `.github` folder. Commit to `main`. The first automatic run may fail; that is
   expected until step 4 is done.
4. Open **Settings > Pages** and set **Source** to **GitHub Actions**.
5. Open **Actions > Refresh and publish** and choose **Run workflow**. When it turns green, the site is at
   `https://YOUR-NAME.github.io/reel-curious/`.

From then on GitHub refreshes the videos every 6 hours. To remove a video, add its id to `blockedVideos` in
`config/filter.json` on github.com and commit; the site updates itself within a few minutes.

To take the site down, open **Settings > Pages** and choose **Unpublish site**, then disable the workflow under **Actions**.
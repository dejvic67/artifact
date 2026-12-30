# Artifact

Website of Artifact, small apps for Windows: https://dejvic67.github.io/artifact/

- `index.html`: home page with the products
- `control-panel.html`: Artifact Control Panel
- `download.html`: the only download, the installer of Artifact software (loader for both apps)
- `tweaks.html`: Artifact Tweaks
- `loader-versions.json`, `versions.json`, `tweaks-versions.json`: lists of changes on the download page, newest first
- `privacy.html`: what the apps store
- `loader-update.json`, `control-panel-update.json`, `tweaks-update.json`: signed files that the loader and the apps read to find a new version. The loader also gets both apps by them, so the builds have to stay here although no page links them. Publish the build first, unchanged, and its file a few minutes later, once the build downloads from the site.
- `vouches.html`, `account.html`: vouches and the login, the same account as in the apps
- `service/vouches.js`: Cloudflare Worker that stores the vouches (D1 database bound as `DB`)

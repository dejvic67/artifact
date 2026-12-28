# Artifact

Website of Artifact, small apps for Windows: https://dejvic67.github.io/artifact/

- `index.html`: home page with the products
- `control-panel.html` and `download.html`: Artifact Control Panel
- `tweaks.html`: Artifact Tweaks
- `versions.json`, `tweaks-versions.json`: lists of changes on the download page, newest first
- `privacy.html`: what the apps store
- `control-panel-update.json`, `tweaks-update.json`: signed files the installed apps read to find a new version. Publish each one in the same commit as its build, unchanged.
- `vouches.html`, `account.html`: vouches and the login, the same account as in the apps
- `service/vouches.js`: Cloudflare Worker that stores the vouches (D1 database bound as `DB`)

# Pocket Arcade

Three browser games sharing one Express + MongoDB API.

## Structure

```text
apps/
  rescue-money/   搶救荷包大作戰
  turn-chess/     象棋記憶大賽
  hit-monsters/   怪獸終結者
services/         Shared Express + Mongoose API
site/             Landing page source for GitHub Pages
```

## Games

- `/rescue-money/` — 搶救荷包大作戰
- `/turn-chess/` — 象棋記憶大賽
- `/hit-monsters/` — 怪獸終結者

The GitHub Pages site is served at:

```text
https://laura-chou.github.io/pocket-arcade/
```

## Development

Each app keeps its own dependencies and scripts.

```bash
npm --prefix apps/rescue-money install
npm --prefix apps/turn-chess install
npm --prefix services install
npm test
npm run lint
```

The frontend uses the API at `https://game-api.up.railway.app`. To point a
game at another API, set the override before its modules load:

```html
<script>window.TURN_CHESS_API = "http://localhost:3000";</script>
<script>window.RESCUE_MONEY_API = "http://localhost:3000";</script>
```

## Deployment

GitHub Actions assembles `apps/*` into `public/` and deploys it to GitHub Pages.
Set the repository Pages source to **GitHub Actions** once under
`Settings → Pages`.

The API is deployed separately from `services` on Railway. Its CORS
whitelist uses hostnames, so `laura-chou.github.io` covers all three game
subpaths without changing the backend.

# Pocket Arcade

Three browser games sharing one Express + MongoDB API.

## Structure

```text
apps/
  rescue-money/   搶救荷包大作戰
  turn-chess/     象棋記憶大賽
  hit-monsters/   怪獸終結者
services/
  game-api/       Shared Express + Mongoose API
docs/
  apidocs/        OpenAPI documentation
site/             Landing page source for GitHub Pages
```

## Games

- `/rescue-money/` — 搶救荷包大作戰
- `/turn-chess/` — 象棋記憶大賽
- `/hit-monsters/` — 怪獸終結者

## Development

Each app keeps its own dependencies and scripts.

```bash
npm --prefix apps/rescue-money install
npm --prefix services/game-api install
npm test
npm run lint
```

The frontend uses the API at `https://game-api.up.railway.app`.

## Deployment

GitHub Actions assembles `apps/*` into `public/` and deploys it to GitHub Pages.
The API is deployed separately from `services/game-api` on Railway.

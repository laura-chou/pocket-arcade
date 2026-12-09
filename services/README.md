# Game API

Shared Express + Mongoose API for the Pocket Arcade games.

## Scripts

```bash
npm install
npm run start   # nodemon on src/app.ts
npm run build   # tsc
npm test        # jest
npm run lint
```

## Environment

| Variable | Purpose |
| --- | --- |
| `DBURL` | MongoDB connection string. |
| `PORT` | HTTP port, defaults to `3000`. |
| `WHITELIST` | Comma-separated hostnames allowed by CORS, e.g. `laura-chou.github.io`. |
| `MAINTENANCE` | `true` or `1` answers `503` on every route, including `/`. |
| `COLLECTION_*` | Collection names for each game and the jackpot. |

## API documentation

`openapi.yaml` is the source of truth for the HTTP contract. It is published to
[laura-chou/apidocs](https://github.com/laura-chou/apidocs) as `yaml/game.yaml`,
which `game-api.html` renders with RapiDoc. Copy the file over after changing an
endpoint:

```bash
cp services/openapi.yaml ../apidocs/yaml/game.yaml
```

Check it with `npx @redocly/cli lint services/openapi.yaml`.

## Maintenance mode

`MAINTENANCE` is evaluated per request, so it can be flipped on Railway without
shipping a new build. While it is on, every endpoint answers:

```json
{ "status": 503, "message": "Service unavailable" }
```

with a `Retry-After: 60` header. The gate runs after CORS so browsers can read
the response and show the maintenance screen.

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

The HTTP contract is documented at
[laura-chou.github.io/apidocs](https://laura-chou.github.io/apidocs/). That site
is the only place the API reference lives; this repository keeps no copy of it.
When a route or payload changes, update the reference there.

## Maintenance mode

`MAINTENANCE` is evaluated per request, so it can be flipped on Railway without
shipping a new build. While it is on, every endpoint answers:

```json
{ "status": 503, "message": "Service unavailable" }
```

with a `Retry-After: 60` header. The gate runs after CORS so browsers can read
the response and show the maintenance screen.

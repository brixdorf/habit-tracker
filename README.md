# Habit Tracker

A single-user habit tracker web app. Track daily habits across months in a grid view, set monthly goals, archive habits you no longer track, and keep month-scoped notes.

![The month table on a laptop](e2e/screens/laptop-month-light.png)

<img src="e2e/screens/phone-today-light.png" width="260" alt="Today on a phone"> <img src="e2e/screens/phone-month-dark.png" width="260" alt="The month on a phone in the dark theme">

## Features

- On a phone, the app opens on today, with one large button per habit
- Month table with a row per habit and a column per day, where days done in a row join into one bar
- Per-habit monthly goals, with a live count that shows if the habit is on track for the goal
- A check shows only after the server saved it, and future days are locked
- Full Month habits, which only count a month as achieved when done every day the habit was active (from its creation day, through its archive day)
- Archiving habits (one-way, keeps historical data, prorates the goal for the archive month)
- Drag-and-drop reordering for habits and notes
- Month-scoped notes with pinning and manual ordering
- Full JSON export/import for backup and restore
- Light and dark mode that follow the device setting live, with an optional fixed choice
- All date logic runs in IST regardless of server or browser timezone

## Tech stack

- **Backend**: Node.js, Express 5, SQLite via better-sqlite3, express-session with a custom SQLite session store
- **Frontend**: React 19, Tailwind CSS v4, dnd-kit for drag-and-drop
- **Tools**: [Vite+](https://viteplus.dev) for build, format, lint, and tests, pnpm, Playwright
- **Auth**: Single fixed user, credentials from environment variables, password hashed with bcryptjs, a login that lasts until 30 days without a visit

## Local setup

Requires the Node.js version in `.node-version` and pnpm. Vite+ (`vp`) supplies both.

```bash
git clone https://github.com/brixdorf/habit-tracker.git
cd habit-tracker
pnpm install
```

Set up your environment file:

```bash
cp .env.example .env
```

Generate a password hash for your chosen password:

```bash
node server/scripts/hash-password.js "your-password"
```

Paste the output into `AUTH_PASSWORD_HASH` in `.env`, set `AUTH_USERNAME` to whatever username you want, and set `SESSION_SECRET` to a long random string.

Run the app in development. This needs two terminals:

```bash
pnpm dev:server   # starts the API on the port set in .env (defaults to 3000)
pnpm dev          # starts the Vite dev server on port 5173, proxying API calls to the server
```

Open `http://localhost:5173`.

## Checks

```bash
pnpm check   # format and lint
pnpm test    # server tests on an in-memory database
pnpm e2e     # browser tests on the production build (needs `pnpm exec playwright install chromium`)
```

The screenshots in `e2e/screens` come from Ubuntu 24.04. After a planned change of the design, run `pnpm e2e --update-snapshots`.

To update the packages, run `pnpm update --latest`, `pnpm audit`, and the checks.

## Production build

```bash
pnpm build                 # builds the client into client/dist
node server/index.js       # serves the built client and the API from one process
```

By default the server listens on port 3000, or whatever `PORT` is set to.

## Deployment

The app is built to run as a single Node process with no reverse proxy or process manager baked in. There is no Dockerfile and no PM2 config on purpose. It's meant to be deployed on a platform that builds and runs Node apps directly from a Git push, such as Dokploy, which handles the install (`pnpm install`), the build (`pnpm build`), the start command (`node server/index.js`), routing, and TLS.

Required environment variables in production:

- `AUTH_USERNAME`
- `AUTH_PASSWORD_HASH`
- `SESSION_SECRET`
- `NODE_ENV=production`
- `PORT` (optional, defaults to 3000)

The server refuses to start in production if `SESSION_SECRET` is missing, rather than falling back to an insecure default.

The server also logs the resolved database path on startup (`Using SQLite database at ...`). Check your platform's runtime logs to confirm the exact path before configuring a volume mount, rather than guessing.

### Persistent storage

Data is stored in a SQLite database at `server/data/habit-tracker.sqlite`. The database runs in WAL mode, which means there are also `-wal` and `-shm` sidecar files alongside it holding not-yet-checkpointed writes.

If you're self-hosting this, mount `server/data` as a persistent volume, not just the `.sqlite` file on its own, or you risk losing recent writes on a container restart. The exact container path depends on how your platform structures the build. On a Railpack/Nixpacks-style builder (what Dokploy uses without a Dockerfile), the app root resolves to `/app`, so the path to mount is `/app/server/data`.

Back up the volume each night with the backup feature of the platform. Stop the app during the backup, because a copy of a database in use can be damaged. The JSON export is a second copy that works without the platform.

## Credits

- Font: [Hanken Grotesk](https://github.com/marcologous/hanken-grotesk), SIL Open Font License, in `client/src/fonts`
- Icons: adapted from [Lucide](https://lucide.dev), ISC License

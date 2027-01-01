# Habit Tracker

A self-hosted habit tracker for one person. Tap today's habits on your phone, and see the whole month on your laptop.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/laptop-dark.png">
  <img src="docs/laptop-light.png" alt="A month of habits on a laptop, one row per habit and one column per day">
</picture>

<p align="center">
  <img src="docs/phone-light.png" width="300" alt="Today's habits on a phone in the light theme">
  <img src="docs/phone-dark.png" width="300" alt="Today's habits on a phone in the dark theme">
</p>

My own copy runs at [habits.romitraj.dev](https://habits.romitraj.dev). It has one private login, so visitors see only the sign-in page.

## Features

- A goal for each habit and month, with a live count that shows if you are on track
- Full Month habits, which count only if you do them every day
- A check shows only after the server saved it, and future days are locked
- Notes for each month, which you can pin and put in order
- Archive for old habits, which keeps their history
- Export and import of all data as one JSON file
- Light and dark themes that follow your device
- All dates use Indian Standard Time

## Run it

You need [Node.js](https://nodejs.org) 26 and [pnpm](https://pnpm.io).

```bash
git clone https://github.com/brixdorf/habit-tracker.git
cd habit-tracker
pnpm install
cp .env.example .env
node server/scripts/hash-password.js "your-password"
```

In `.env`, put the printed hash in `AUTH_PASSWORD_HASH`, choose an `AUTH_USERNAME`, and set `SESSION_SECRET` to a long random string. Then build and start the app:

```bash
pnpm build
pnpm start
```

Open http://localhost:3000.

## Develop

Run `pnpm dev:server` and `pnpm dev` in two terminals, then open http://localhost:5173.

```bash
pnpm check   # format and lint
pnpm test    # server tests
pnpm e2e     # browser tests, after `pnpm exec playwright install chromium`
```

The reference screenshots of the browser tests come from Ubuntu 24.04. After a planned design change, run `pnpm e2e --update-snapshots`.

## Deploy

The app is one Node.js process that serves the website and the API. It runs on any host that builds from Git, such as Dokploy. Put it behind HTTPS and set the variables from `.env.example`, plus `NODE_ENV=production`.

The data is in a SQLite database in `server/data`. Mount that whole folder as a persistent volume (`/app/server/data` on Dokploy with Railpack), and stop the app while you copy it for a backup.

## Built with

React, Tailwind CSS, dnd-kit, Express, SQLite, [Vite+](https://viteplus.dev), and Playwright.

The font is [Hanken Grotesk](https://github.com/marcologous/hanken-grotesk) (SIL Open Font License). The icons are adapted from [Lucide](https://lucide.dev) (ISC License).

## License

[MIT](LICENSE)

# Setup guide

First follow [Run it](../README.md#run-it) in the README.

## Put it online

The app is one Node.js process that serves the website and the API. It runs on any host that builds from Git, such as Dokploy.

1. Put the app behind HTTPS.
2. Set the variables from `.env.example`, and add `NODE_ENV=production`.
3. Mount the whole folder `server/data` as a persistent volume. On Dokploy with Railpack, its path is `/app/server/data`.

All dates use Indian Standard Time, wherever the server is.

## Back it up

The data is in a SQLite database in `server/data`. Stop the app while you copy the folder, because a copy of a database in use can be damaged.

**Export** in the menu saves everything to one JSON file. **Import** replaces all data with the contents of that file.

## Update it

```bash
git pull
pnpm install
pnpm build
```

Then start the app again.

## Change the code

Run these in two terminals, then open http://localhost:5173:

```bash
pnpm dev:server
pnpm dev
```

Before a commit, run the checks:

```bash
pnpm check
pnpm test
pnpm e2e
```

The browser tests need `pnpm exec playwright install chromium` one time. Their reference screenshots come from Ubuntu 24.04. After a planned design change, run `pnpm e2e --update-snapshots`.

To update the packages, run `pnpm update --latest` and `pnpm audit`, then the checks.

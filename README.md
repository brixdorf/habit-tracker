<h1 align="center">Habit Tracker</h1>

<p align="center">
  <img src="docs/cover.webp" alt="Habit Tracker: tap today on your phone, see the month on your laptop. A laptop shows a month of habits, and a phone shows today's habits.">
</p>

<p align="center">
  A self-hosted habit tracker for one person, for your phone and your laptop.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/github/license/brixdorf/habit-tracker?style=for-the-badge&labelColor=133b2e&color=1b6b50" alt="License: MIT"></a>
  <a href="docs/setup.md"><img src="https://img.shields.io/badge/Node.js-26-1b6b50?style=for-the-badge&labelColor=133b2e&logo=nodedotjs&logoColor=f5b83d" alt="Runs on Node.js 26"></a>
  <a href="docs/setup.md"><img src="https://img.shields.io/badge/data-SQLite-1b6b50?style=for-the-badge&labelColor=133b2e&logo=sqlite&logoColor=f5b83d" alt="Keeps its data in SQLite"></a>
</p>

<p align="center">
  <a href="https://habits.romitraj.dev">My own copy</a> &nbsp;·&nbsp;
  <a href="#run-it">Run it</a> &nbsp;·&nbsp;
  <a href="docs/setup.md">Setup guide</a>
</p>

## How it works

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/icon-today.svg" width="48" alt=""><br>
      <b>Tap what you did today</b><br>
      The phone opens on today, with one big button for each habit.
    </td>
    <td width="50%" valign="top">
      <img src="docs/icon-month.svg" width="48" alt=""><br>
      <b>See the whole month</b><br>
      The laptop shows one row for each habit and one box for each day.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/icon-goal.svg" width="48" alt=""><br>
      <b>Know if you are on track</b><br>
      Set a goal for each month. Full Month habits count only if you do them every day.
    </td>
    <td width="50%" valign="top">
      <img src="docs/icon-saved.svg" width="48" alt=""><br>
      <b>Trust every check</b><br>
      A check shows only after the server saved it.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/icon-note.svg" width="48" alt=""><br>
      <b>Keep notes</b><br>
      Each month has its own notes, and you can pin the important ones.
    </td>
    <td width="50%" valign="top">
      <img src="docs/icon-export.svg" width="48" alt=""><br>
      <b>Take your data with you</b><br>
      Export everything to one file, and import it again when you need it.
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/taps.webp" width="300" alt="Three taps on the phone mark three habits as done, and the count goes from 0 of 7 to 3 of 7.">
</p>

## On your laptop

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/month-dark.webp">
  <img src="docs/month-light.webp" alt="The month on a laptop, with seven habits, their goals, and the notes of the month below.">
</picture>

## On your phone

<p align="center">
  <img src="docs/phone.webp" alt="Four phone screens: today and the month in the light theme, then today and the month in the dark theme.">
</p>

## Run it

You need [Node.js](https://nodejs.org) 26 and [pnpm](https://pnpm.io).

```bash
git clone https://github.com/brixdorf/habit-tracker.git
cd habit-tracker
pnpm install
cp .env.example .env
node server/scripts/hash-password.js "your-password"
```

In `.env`, put the printed hash in `AUTH_PASSWORD_HASH`, choose an `AUTH_USERNAME`, and set `SESSION_SECRET` to a long random string. Then:

```bash
pnpm build
pnpm start
```

Open http://localhost:3000 and sign in. The [setup guide](docs/setup.md) tells you how to put it online, back it up, update it, and change the code.

## Your habits stay yours

Everything is in one database on your own server. There are no ads, no tracking, and no requests to other sites.

My own copy has one private login, so you will see only its sign-in page.

## Help

Found a bug or have an idea? [Tell me here](https://github.com/brixdorf/habit-tracker/issues/new/choose).

## License

Copyright 2026 Romit Raj Sahu. Free and open source under the [MIT License](LICENSE).

Built with React, Tailwind CSS, dnd-kit, Express, SQLite, and [Vite+](https://viteplus.dev). The font is [Hanken Grotesk](https://github.com/marcologous/hanken-grotesk) ([SIL Open Font License](client/src/fonts/OFL.txt)), and the icons are adapted from [Lucide](https://lucide.dev) (ISC License).
